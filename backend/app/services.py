from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import and_, desc, func, or_
from sqlalchemy.orm import Session, joinedload

from .models import (
    Contact,
    Conversation,
    ConversationParticipant,
    ConversationType,
    Message,
    MessageReadReceipt,
    MessageStatus,
    ParticipantRole,
    User,
)
from .schemas import (
    ContactResponse,
    ConversationResponse,
    MessageResponse,
    ParticipantResponse,
    UserResponse,
)


MOCK_OTP = "123456"


def user_to_response(user: User) -> UserResponse:
    return UserResponse.model_validate(user)


def message_to_response(message: Message, db: Session) -> MessageResponse:
    read_by = [r.user_id for r in message.read_receipts]
    return MessageResponse(
        id=message.id,
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        sender=user_to_response(message.sender),
        content=message.content,
        status=message.status.value,
        reply_to_id=message.reply_to_id,
        created_at=message.created_at,
        read_by=read_by,
    )


def get_unread_count(
    db: Session, conversation_id: int, user_id: int, last_read_at: Optional[datetime]
) -> int:
    query = db.query(Message).filter(
        Message.conversation_id == conversation_id,
        Message.sender_id != user_id,
    )
    if last_read_at:
        query = query.filter(Message.created_at > last_read_at)
    return query.count()


def conversation_to_response(
    db: Session, conversation: Conversation, current_user_id: int
) -> ConversationResponse:
    participant = next(
        (p for p in conversation.participants if p.user_id == current_user_id),
        None,
    )
    last_read = participant.last_read_at if participant else None
    unread = get_unread_count(db, conversation.id, current_user_id, last_read)

    last_msg = (
        db.query(Message)
        .options(joinedload(Message.sender), joinedload(Message.read_receipts))
        .filter(Message.conversation_id == conversation.id)
        .order_by(desc(Message.created_at))
        .first()
    )

    return ConversationResponse(
        id=conversation.id,
        type=conversation.type.value,
        name=conversation.name,
        avatar_url=conversation.avatar_url,
        participants=[
            ParticipantResponse(
                id=p.id,
                user=user_to_response(p.user),
                role=p.role.value,
                joined_at=p.joined_at,
            )
            for p in conversation.participants
        ],
        last_message=message_to_response(last_msg, db) if last_msg else None,
        unread_count=unread,
        updated_at=conversation.updated_at or conversation.created_at,
        created_at=conversation.created_at,
    )


def find_user_by_identifier(db: Session, identifier: str) -> Optional[User]:
    return (
        db.query(User)
        .filter(or_(User.phone == identifier, User.username == identifier))
        .first()
    )


def get_direct_conversation(
    db: Session, user_a: int, user_b: int
) -> Optional[Conversation]:
    subq = (
        db.query(ConversationParticipant.conversation_id)
        .filter(ConversationParticipant.user_id.in_([user_a, user_b]))
        .group_by(ConversationParticipant.conversation_id)
        .having(func.count(ConversationParticipant.id) == 2)
        .subquery()
    )
    return (
        db.query(Conversation)
        .filter(
            Conversation.type == ConversationType.DIRECT,
            Conversation.id.in_(subq),
        )
        .first()
    )


def create_direct_conversation(db: Session, user_a: int, user_b: int) -> Conversation:
    existing = get_direct_conversation(db, user_a, user_b)
    if existing:
        return existing

    conv = Conversation(type=ConversationType.DIRECT)
    db.add(conv)
    db.flush()
    for uid in [user_a, user_b]:
        db.add(
            ConversationParticipant(
                conversation_id=conv.id,
                user_id=uid,
                role=ParticipantRole.MEMBER,
            )
        )
    db.commit()
    db.refresh(conv)
    return conv


def mark_messages_delivered(db: Session, conversation_id: int, user_id: int):
    messages = (
        db.query(Message)
        .filter(
            Message.conversation_id == conversation_id,
            Message.sender_id != user_id,
            Message.status == MessageStatus.SENT,
        )
        .all()
    )
    for msg in messages:
        msg.status = MessageStatus.DELIVERED
    db.commit()


def mark_conversation_read(db: Session, conversation_id: int, user_id: int):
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

    now = datetime.now(timezone.utc)
    participant.last_read_at = now

    unread = (
        db.query(Message)
        .filter(
            Message.conversation_id == conversation_id,
            Message.sender_id != user_id,
        )
        .all()
    )
    for msg in unread:
        existing = (
            db.query(MessageReadReceipt)
            .filter(
                MessageReadReceipt.message_id == msg.id,
                MessageReadReceipt.user_id == user_id,
            )
            .first()
        )
        if not existing:
            db.add(MessageReadReceipt(message_id=msg.id, user_id=user_id, read_at=now))
        if msg.status != MessageStatus.READ:
            msg.status = MessageStatus.READ

    db.commit()


def search_users_and_conversations(
    db: Session, current_user: User, query: str
) -> tuple[list[User], list[Conversation]]:
    q = f"%{query.lower()}%"
    users = (
        db.query(User)
        .filter(
            User.id != current_user.id,
            or_(
                func.lower(User.display_name).like(q),
                func.lower(User.username).like(q),
                User.phone.like(q),
            ),
        )
        .limit(20)
        .all()
    )

    conv_ids = [
        p.conversation_id
        for p in db.query(ConversationParticipant).filter(
            ConversationParticipant.user_id == current_user.id
        )
    ]
    conversations = (
        db.query(Conversation)
        .options(
            joinedload(Conversation.participants).joinedload(ConversationParticipant.user)
        )
        .filter(
            Conversation.id.in_(conv_ids),
            or_(
                func.lower(Conversation.name).like(q),
            ),
        )
        .limit(20)
        .all()
    )
    return users, conversations
