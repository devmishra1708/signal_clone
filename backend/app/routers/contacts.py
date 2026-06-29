from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import Contact, User
from ..schemas import ContactCreateRequest, ContactResponse
from ..services import find_user_by_identifier, user_to_response

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactResponse])
def list_contacts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contacts = (
        db.query(Contact)
        .options(joinedload(Contact.contact_user))
        .filter(Contact.user_id == current_user.id)
        .all()
    )
    return [
        ContactResponse(
            id=c.id,
            contact_user=user_to_response(c.contact_user),
            nickname=c.nickname,
            created_at=c.created_at,
        )
        for c in contacts
    ]


@router.post("", response_model=ContactResponse, status_code=201)
def add_contact(
    data: ContactCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contact_user = find_user_by_identifier(db, data.identifier)
    if not contact_user:
        raise HTTPException(status_code=404, detail="User not found")
    if contact_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot add yourself")

    existing = (
        db.query(Contact)
        .filter(
            Contact.user_id == current_user.id,
            Contact.contact_user_id == contact_user.id,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Contact already exists")

    contact = Contact(
        user_id=current_user.id,
        contact_user_id=contact_user.id,
        nickname=data.nickname,
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return ContactResponse(
        id=contact.id,
        contact_user=user_to_response(contact_user),
        nickname=contact.nickname,
        created_at=contact.created_at,
    )


@router.delete("/{contact_id}")
def remove_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contact = (
        db.query(Contact)
        .filter(Contact.id == contact_id, Contact.user_id == current_user.id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(contact)
    db.commit()
    return {"message": "Contact removed"}
