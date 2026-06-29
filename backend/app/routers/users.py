from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User
from ..schemas import UserResponse, UserUpdateRequest
from ..services import user_to_response

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/search", response_model=list[UserResponse])
def search_users(q: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from sqlalchemy import func, or_

    if len(q.strip()) < 1:
        return []
    pattern = f"%{q.lower()}%"
    users = (
        db.query(User)
        .filter(
            User.id != current_user.id,
            or_(
                func.lower(User.display_name).like(pattern),
                func.lower(User.username).like(pattern),
                User.phone.like(pattern),
            ),
        )
        .limit(20)
        .all()
    )
    return [user_to_response(u) for u in users]


@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user_to_response(user)


@router.patch("/me", response_model=UserResponse)
def update_profile(
    data: UserUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if data.display_name is not None:
        current_user.display_name = data.display_name
    if data.avatar_url is not None:
        current_user.avatar_url = data.avatar_url
    if data.bio is not None:
        current_user.bio = data.bio
    db.commit()
    db.refresh(current_user)
    return user_to_response(current_user)
