from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from sqlalchemy import Boolean, Column, Date, Float, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint, func, text
from sqlalchemy.orm import relationship
from database import Base

# ==============================================================================
# SQLAlchemy ORM Models (MySQL Database Entities)
# ==============================================================================

class User(Base):
    __tablename__ = "Users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    profile_picture = Column(String(255), nullable=True)
    is_admin = Column(Boolean, nullable=False, default=False, server_default=text("0"))

    # Relationships
    chats = relationship("ChatHistory", back_populates="user", cascade="all, delete-orphan")
    recitations = relationship("RecitationHistory", back_populates="user", cascade="all, delete-orphan")
    activities = relationship("UserActivity", back_populates="user", cascade="all, delete-orphan")
    dua_favorites = relationship("UserDuaFavorite", cascade="all, delete-orphan")
    memorized_ayahs = relationship("UserMemorizedAyah", cascade="all, delete-orphan")


class QuranReference(Base):
    __tablename__ = "Quran_References"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    surah_no = Column(Integer, nullable=False, index=True)
    ayat_no = Column(Integer, nullable=False)
    arabic_text = Column(Text, nullable=False)
    translation = Column(Text, nullable=False)
    tafsir = Column(Text, nullable=True)


class ChatHistory(Base):
    __tablename__ = "Chat_History"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True)
    user_prompt = Column(Text, nullable=False)
    ai_response = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationships
    user = relationship("User", back_populates="chats")


class RecitationHistory(Base):
    __tablename__ = "Recitation_History"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True)
    surah_number = Column(Integer, nullable=False)
    surah_name = Column(String(100), nullable=False)
    ayah_range = Column(String(100), nullable=False)
    accuracy_score = Column(Float, nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False, index=True)

    user = relationship("User", back_populates="recitations")


class UserActivity(Base):
    __tablename__ = "User_Activity"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True)
    activity_type = Column(String(30), nullable=False, index=True)
    query = Column(Text, nullable=True)
    result = Column(String(40), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    user = relationship("User", back_populates="activities")


class UserDuaFavorite(Base):
    __tablename__ = "User_Dua_Favorites"
    __table_args__ = (UniqueConstraint("user_id", "dua_id", name="uq_user_dua_favorite"),)

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True)
    dua_id = Column(String(120), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class UserMemorizedAyah(Base):
    __tablename__ = "User_Memorized_Ayahs"
    __table_args__ = (UniqueConstraint("user_id", "surah_number", "ayah_number", name="uq_user_memorized_ayah"),)

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("Users.id", ondelete="CASCADE"), nullable=False, index=True)
    surah_number = Column(Integer, nullable=False)
    ayah_number = Column(Integer, nullable=False)
    review_count = Column(Integer, nullable=False, default=1, server_default=text("1"))
    date_memorized = Column(Date, nullable=False, default=date.today)


# ==============================================================================
# Pydantic Schemas (Request / Response Data Validation)
# ==============================================================================

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100, description="User full name")
    email: EmailStr = Field(..., description="Unique email address")
    password: str = Field(..., min_length=6, description="Password (at least 6 characters)")


class UserLogin(BaseModel):
    email: EmailStr = Field(..., description="Registered email address")
    password: str = Field(..., description="User password")


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    profile_picture: Optional[str] = None  # Yeh line zaroor honi chahiye!
    created_at: datetime
    is_admin: bool = False


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class QuranReferenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    surah_no: int
    ayat_no: int
    arabic_text: str
    translation: str
    tafsir: Optional[str] = None


class ChatRequest(BaseModel):
    user_id: Optional[int] = Field(
        None,
        description="Legacy field; saved conversations use the authenticated user's ID.",
    )
    prompt: str = Field(..., min_length=1, description="The user's query or situation")
    language: Optional[str] = Field(
        "roman",
        description="Optional response language: en, ur, or roman.",
    )


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    user_id: Optional[int] = None
    user_prompt: str
    ai_response: str
    relevant_references: List[QuranReferenceResponse] = []
    timestamp: datetime


class ChatHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    user_prompt: str
    ai_response: str
    timestamp: datetime
