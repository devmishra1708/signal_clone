from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import Conversation, ConversationParticipant, Message, MessageStatus, User
from ..schemas import MessageCreateRequest, MessageResponse
from ..services import mark_conversation_read, mark_messages_delivered, message_to_response

router = APIRouter(tags=["messages"])


def _verify_participant(db: Session, conversation_id: int, user_id: int):
    p = (
        db.query(ConversationParticipant)
        .filter(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
        .first()
    )
    if not p:
        raise HTTPException(status_code=403, detail="Not a participant")
    return p


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageResponse])
def get_messages(
    conversation_id: int,
    limit: int = 50,
    before_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_participant(db, conversation_id, current_user.id)
    mark_messages_delivered(db, conversation_id, current_user.id)

    query = (
        db.query(Message)
        .options(joinedload(Message.sender), joinedload(Message.read_receipts))
        .filter(Message.conversation_id == conversation_id)
    )
    if before_id:
        query = query.filter(Message.id < before_id)
    messages = query.order_by(Message.created_at.desc()).limit(limit).all()
    messages.reverse()
    return [message_to_response(m, db) for m in messages]


@router.post("/conversations/{conversation_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(
    conversation_id: int,
    data: MessageCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_participant(db, conversation_id, current_user.id)

    message = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=data.content,
        status=MessageStatus.SENT,
        reply_to_id=data.reply_to_id,
    )
    db.add(message)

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
    return message_to_response(message, db)


@router.post("/conversations/{conversation_id}/read")
def mark_read(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_participant(db, conversation_id, current_user.id)
    mark_conversation_read(db, conversation_id, current_user.id)
    return {"message": "Marked as read"}
