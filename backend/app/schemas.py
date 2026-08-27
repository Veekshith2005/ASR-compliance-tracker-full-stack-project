from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr

from .models import RoleEnum, StatusEnum, CategoryEnum


# ---------- Auth / Users ----------

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: RoleEnum = RoleEnum.member
    subsystem: Optional[str] = None


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: RoleEnum
    subsystem: Optional[str] = None

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Gates ----------

class GateCreate(BaseModel):
    title: str
    category: CategoryEnum
    description: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[datetime] = None


class GateUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[StatusEnum] = None
    assigned_to: Optional[str] = None
    due_date: Optional[datetime] = None


class EvidenceOut(BaseModel):
    id: str
    file_url: str
    original_filename: str
    uploaded_by: str
    uploaded_at: datetime

    class Config:
        from_attributes = True


class GateOut(BaseModel):
    id: str
    title: str
    category: CategoryEnum
    description: Optional[str]
    status: StatusEnum
    assigned_to: Optional[str]
    due_date: Optional[datetime]
    approved_by: Optional[str]
    approved_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    evidence: List[EvidenceOut] = []
    is_overdue: bool = False

    class Config:
        from_attributes = True


# ---------- Audit Log ----------

class AuditLogOut(BaseModel):
    id: str
    gate_id: str
    action: str
    detail: Optional[str]
    actor_id: str
    timestamp: datetime

    class Config:
        from_attributes = True


# ---------- Dashboard ----------

class CategorySummary(BaseModel):
    category: str
    total: int
    approved: int
    readiness_pct: float


class DashboardSummary(BaseModel):
    overall_readiness_pct: float
    total_gates: int
    approved_gates: int
    by_category: List[CategorySummary]
    overdue_count: int
