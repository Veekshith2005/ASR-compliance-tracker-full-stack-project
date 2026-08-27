import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Column, String, DateTime, ForeignKey, Enum, Text, Boolean
)
from sqlalchemy.orm import relationship

from .database import Base


def gen_id():
    return str(uuid.uuid4())


class RoleEnum(str, enum.Enum):
    member = "member"
    lead = "lead"


class StatusEnum(str, enum.Enum):
    not_started = "Not Started"
    in_progress = "In Progress"
    under_review = "Under Review"
    approved = "Approved"


class CategoryEnum(str, enum.Enum):
    braking = "Braking"
    sensors = "Sensors"
    electrical = "Electrical"
    software = "Software"
    mechanical = "Mechanical"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), default=RoleEnum.member, nullable=False)
    subsystem = Column(String, nullable=True)  # e.g. "Braking" - which team they're on
    created_at = Column(DateTime, default=datetime.utcnow)

    gates_assigned = relationship("Gate", back_populates="owner", foreign_keys="Gate.assigned_to")


class Gate(Base):
    __tablename__ = "gates"

    id = Column(String, primary_key=True, default=gen_id)
    title = Column(String, nullable=False)
    category = Column(Enum(CategoryEnum), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum(StatusEnum), default=StatusEnum.not_started, nullable=False)
    assigned_to = Column(String, ForeignKey("users.id"), nullable=True)
    due_date = Column(DateTime, nullable=True)
    approved_by = Column(String, ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner = relationship("User", back_populates="gates_assigned", foreign_keys=[assigned_to])
    evidence = relationship("Evidence", back_populates="gate", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="gate", cascade="all, delete-orphan")


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(String, primary_key=True, default=gen_id)
    gate_id = Column(String, ForeignKey("gates.id"), nullable=False)
    file_url = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    uploaded_by = Column(String, ForeignKey("users.id"), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    gate = relationship("Gate", back_populates="evidence")


class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(String, primary_key=True, default=gen_id)
    gate_id = Column(String, ForeignKey("gates.id"), nullable=False)
    action = Column(String, nullable=False)  # e.g. "status_changed", "approved", "evidence_uploaded"
    detail = Column(String, nullable=True)   # e.g. "Not Started -> In Progress"
    actor_id = Column(String, ForeignKey("users.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    gate = relationship("Gate", back_populates="audit_logs")
