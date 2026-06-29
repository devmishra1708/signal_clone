import json
from datetime import datetime, timezone
from typing import Dict, Set

from fastapi import WebSocket
from jose import JWTError, jwt
from sqlalchemy.orm import Session, joinedload

from .auth import SECRET_KEY, ALGORITHM
from .database import SessionLocal
from .models import (
    ConversationParticipant,
    Message,
    MessageStatus,
    User,
)
from .services import mark_conversation_read, message_to_response


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, Set[WebSocket]] = {}
        self.typing_users: Dict[int, Set[int]] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)

        db = SessionLocal()
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                user.is_online = True
                user.last_seen = datetime.now(timezone.utc)
                db.commit()
        finally:
            db.close()

        await self.broadcast_presence(user_id, True)

    def disconnect(self, websocket: WebSocket, user_id: int):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
                db = SessionLocal()
                try:
                    user = db.query(User).filter(User.id == user_id).first()
                    if user:
                        user.is_online = False
                        user.last_seen = datetime.now(timezone.utc)
                        db.commit()
                finally:
                    db.close()

    def is_online(self, user_id: int) -> bool:
        return user_id in self.active_connections and len(self.active_connections[user_id]) > 0

    async def send_personal(self, user_id: int, message: dict):
        if user_id in self.active_connections:
            dead = set()
            for ws in self.active_connections[user_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.add(ws)
            for ws in dead:
                self.active_connections[user_id].discard(ws)

    async def broadcast_to_conversation(
        self, conversation_id: int, message: dict, exclude_user: int | None = None
    ):
        db = SessionLocal()
        try:
            participants = (
                db.query(ConversationParticipant)
                .filter(ConversationParticipant.conversation_id == conversation_id)
                .all()
            )
            for p in participants:
                if exclude_user and p.user_id == exclude_user:
                    continue
                await self.send_personal(p.user_id, message)
        finally:
            db.close()

    async def broadcast_presence(self, user_id: int, is_online: bool):
        db = SessionLocal()
        try:
            conv_ids = [
                p.conversation_id
                for p in db.query(ConversationParticipant)
                .filter(ConversationParticipant.user_id == user_id)
                .all()
            ]
            for cid in conv_ids:
                await self.broadcast_to_conversation(
                    cid,
                    {
                        "type": "presence",
                        "payload": {"user_id": user_id, "is_online": is_online},
                    },
                )
        finally:
            db.close()

    async def handle_message(self, user_id: int, data: dict):
        msg_type = data.get("type")
        payload = data.get("payload", {})

        if msg_type == "send_message":
            await self._handle_send_message(user_id, payload)
        elif msg_type == "typing":
            await self._handle_typing(user_id, payload)
        elif msg_type == "read":
            await self._handle_read(user_id, payload)
        elif msg_type == "delivered":
            await self._handle_delivered(user_id, payload)

    async def _handle_send_message(self, user_id: int, payload: dict):
        conversation_id = payload.get("conversation_id")
        content = payload.get("content", "").strip()
        reply_to_id = payload.get("reply_to_id")

        if not conversation_id or not content:
            return

        db = SessionLocal()
        try:
            participant = (
                db.query(ConversationParticipant)
                .filter(
                    ConversationParticipant.conversation_id == conversation_id,
                    ConversationParticipant.user_id == user_id,
                )
                .first()
            )
            if not participant:
                return

            message = Message(
                conversation_id=conversation_id,
                sender_id=user_id,
                content=content,
                status=MessageStatus.SENT,
                reply_to_id=reply_to_id,
            )
            db.add(message)
            from .models import Conversation

            conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
            if conv:
                conv.updated_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(message)
            message = (
                db.query(Message)
                .options(joinedload(Message.sender), joinedload(Message.read_receipts))
                .filter(Message.id == message.id)
                .first()
            )
            msg_response = message_to_response(message, db)

            await self.send_personal(
                user_id,
                {"type": "message_sent", "payload": msg_response.model_dump(mode="json")},
            )
            await self.broadcast_to_conversation(
                conversation_id,
                {"type": "new_message", "payload": msg_response.model_dump(mode="json")},
                exclude_user=user_id,
            )

            for p in (
                db.query(ConversationParticipant)
                .filter(ConversationParticipant.conversation_id == conversation_id)
                .all()
            ):
                if p.user_id != user_id and self.is_online(p.user_id):
                    message.status = MessageStatus.DELIVERED
                    db.commit()
                    await self.send_personal(
                        user_id,
                        {
                            "type": "message_status",
                            "payload": {
                                "message_id": message.id,
                                "status": "delivered",
                            },
                        },
                    )
        finally:
            db.close()

    async def _handle_typing(self, user_id: int, payload: dict):
        conversation_id = payload.get("conversation_id")
        is_typing = payload.get("is_typing", False)
        if not conversation_id:
            return

        if conversation_id not in self.typing_users:
            self.typing_users[conversation_id] = set()

        if is_typing:
            self.typing_users[conversation_id].add(user_id)
        else:
            self.typing_users[conversation_id].discard(user_id)

        await self.broadcast_to_conversation(
            conversation_id,
            {
                "type": "typing",
                "payload": {
                    "conversation_id": conversation_id,
                    "user_id": user_id,
                    "is_typing": is_typing,
                },
            },
            exclude_user=user_id,
        )

    async def _handle_read(self, user_id: int, payload: dict):
        conversation_id = payload.get("conversation_id")
        if not conversation_id:
            return

        db = SessionLocal()
        try:
            mark_conversation_read(db, conversation_id, user_id)
            await self.broadcast_to_conversation(
                conversation_id,
                {
                    "type": "messages_read",
                    "payload": {
                        "conversation_id": conversation_id,
                        "user_id": user_id,
                    },
                },
                exclude_user=user_id,
            )
        finally:
            db.close()

    async def _handle_delivered(self, user_id: int, payload: dict):
        message_id = payload.get("message_id")
        if not message_id:
            return

        db = SessionLocal()
        try:
            message = db.query(Message).filter(Message.id == message_id).first()
            if message and message.sender_id != user_id:
                message.status = MessageStatus.DELIVERED
                db.commit()
                await self.send_personal(
                    message.sender_id,
                    {
                        "type": "message_status",
                        "payload": {"message_id": message_id, "status": "delivered"},
                    },
                )
        finally:
            db.close()


manager = ConnectionManager()


def get_user_from_token(token: str) -> int | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        return int(user_id) if user_id else None
    except JWTError:
        return None
