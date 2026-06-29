from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import (
    Conversation,
    ConversationParticipant,
    ConversationType,
    ParticipantRole,
    User,
)
from ..schemas import (
    ConversationResponse,
    DirectConversationRequest,
    GroupCreateRequest,
    GroupMemberRequest,
)
from ..services import (
    conversation_to_response,
    create_direct_conversation,
    get_direct_conversation,
)

router = APIRouter(prefix="/conversations", tags=["conversations"])


def _get_user_conversation(
    db: Session, conversation_id: int, user_id: int
) -> Conversation:
    conv = (
        db.query(Conversation)
        .options(
            joinedload(Conversation.participants).joinedload(ConversationParticipant.user)
        )
        .filter(Conversation.id == conversation_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if not any(p.user_id == user_id for p in conv.participants):
        raise HTTPException(status_code=403, detail="Not a participant")
    return conv


@router.get("", response_model=list[ConversationResponse])
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    participations = (
        db.query(ConversationParticipant)
        .filter(ConversationParticipant.user_id == current_user.id)
        .all()
    )
    conv_ids = [p.conversation_id for p in participations]
    conversations = (
        db.query(Conversation)
        .options(
            joinedload(Conversation.participants).joinedload(ConversationParticipant.user)
        )
        .filter(Conversation.id.in_(conv_ids))
        .order_by(Conversation.updated_at.desc())
        .all()
    )
    return [conversation_to_response(db, c, current_user.id) for c in conversations]


@router.get("/{conversation_id}", response_model=ConversationResponse)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = _get_user_conversation(db, conversation_id, current_user.id)
    return conversation_to_response(db, conv, current_user.id)


@router.post("/direct", response_model=ConversationResponse, status_code=201)
def create_direct(
    data: DirectConversationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    other = db.query(User).filter(User.id == data.user_id).first()
    if not other:
        raise HTTPException(status_code=404, detail="User not found")
    if other.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot chat with yourself")

    conv = create_direct_conversation(db, current_user.id, other.id)
    conv = _get_user_conversation(db, conv.id, current_user.id)
    return conversation_to_response(db, conv, current_user.id)


@router.post("/group", response_model=ConversationResponse, status_code=201)
def create_group(
    data: GroupCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member_ids = set(data.member_ids)
    member_ids.add(current_user.id)

    users = db.query(User).filter(User.id.in_(member_ids)).all()
    if len(users) != len(member_ids):
        raise HTTPException(status_code=404, detail="One or more users not found")

    conv = Conversation(
        type=ConversationType.GROUP,
        name=data.name,
        avatar_url=f"https://api.dicebear.com/7.x/identicon/svg?seed={data.name}",
    )
    db.add(conv)
    db.flush()

    for uid in member_ids:
        role = ParticipantRole.ADMIN if uid == current_user.id else ParticipantRole.MEMBER
        db.add(
            ConversationParticipant(
                conversation_id=conv.id,
                user_id=uid,
                role=role,
            )
        )
    db.commit()
    conv = _get_user_conversation(db, conv.id, current_user.id)
    return conversation_to_response(db, conv, current_user.id)


@router.post("/{conversation_id}/members", response_model=ConversationResponse)
def add_member(
    conversation_id: int,
    data: GroupMemberRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = _get_user_conversation(db, conversation_id, current_user.id)
    if conv.type != ConversationType.GROUP:
        raise HTTPException(status_code=400, detail="Not a group conversation")

    admin = next(
        (p for p in conv.participants if p.user_id == current_user.id and p.role == ParticipantRole.ADMIN),
        None,
    )
    if not admin:
        raise HTTPException(status_code=403, detail="Admin access required")

    if any(p.user_id == data.user_id for p in conv.participants):
        raise HTTPException(status_code=400, detail="User already in group")

    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.add(
        ConversationParticipant(
            conversation_id=conv.id,
            user_id=data.user_id,
            role=ParticipantRole.MEMBER,
        )
    )
    db.commit()
    conv = _get_user_conversation(db, conv.id, current_user.id)
    return conversation_to_response(db, conv, current_user.id)


@router.delete("/{conversation_id}/members/{user_id}", response_model=ConversationResponse)
def remove_member(
    conversation_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = _get_user_conversation(db, conversation_id, current_user.id)
    if conv.type != ConversationType.GROUP:
        raise HTTPException(status_code=400, detail="Not a group conversation")

    is_admin = any(
        p.user_id == current_user.id and p.role == ParticipantRole.ADMIN
        for p in conv.participants
    )
    if not is_admin and user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Admin access required")

    participant = next((p for p in conv.participants if p.user_id == user_id), None)
    if not participant:
        raise HTTPException(status_code=404, detail="Member not found")

    db.delete(participant)
    db.commit()
    conv = _get_user_conversation(db, conv.id, current_user.id)
    return conversation_to_response(db, conv, current_user.id)
