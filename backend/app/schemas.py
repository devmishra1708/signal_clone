from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class RegisterRequest(BaseModel):
    phone: Optional[str] = None
    username: Optional[str] = None
    password: str = Field(min_length=4)
    display_name: str = Field(min_length=1, max_length=100)
    otp: str = "123456"


class LoginRequest(BaseModel):
    identifier: str
    password: str


class VerifyOtpRequest(BaseModel):
    phone: str
    otp: str = "123456"


class UserResponse(BaseModel):
    id: int
    phone: Optional[str] = None
    username: Optional[str] = None
    display_name: str
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    is_online: bool = False
    last_seen: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserUpdateRequest(BaseModel):
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None


class ContactCreateRequest(BaseModel):
    identifier: str
    nickname: Optional[str] = None


class ContactResponse(BaseModel):
    id: int
    contact_user: UserResponse
    nickname: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ParticipantResponse(BaseModel):
    id: int
    user: UserResponse
    role: str
    joined_at: datetime

    model_config = {"from_attributes": True}


class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    sender: UserResponse
    content: str
    status: str
    reply_to_id: Optional[int] = None
    created_at: datetime
    read_by: list[int] = []

    model_config = {"from_attributes": True}


class ConversationResponse(BaseModel):
    id: int
    type: str
    name: Optional[str] = None
    avatar_url: Optional[str] = None
    participants: list[ParticipantResponse] = []
    last_message: Optional[MessageResponse] = None
    unread_count: int = 0
    updated_at: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class DirectConversationRequest(BaseModel):
    user_id: int


class GroupCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    member_ids: list[int] = Field(min_length=1)


class GroupMemberRequest(BaseModel):
    user_id: int


class MessageCreateRequest(BaseModel):
    content: str = Field(min_length=1)
    reply_to_id: Optional[int] = None


class SearchResponse(BaseModel):
    users: list[UserResponse]
    conversations: list[ConversationResponse]


class WSMessage(BaseModel):
    type: str
    payload: dict
