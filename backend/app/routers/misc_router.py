from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(tags=["dashboard"])


@router.get("/audit-log", response_model=List[schemas.AuditLogOut])
def audit_log(
    gate_id: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    q = db.query(models.AuditLog)
    if gate_id:
        q = q.filter(models.AuditLog.gate_id == gate_id)
    return q.order_by(models.AuditLog.timestamp.desc()).limit(limit).all()


@router.get("/dashboard/summary", response_model=schemas.DashboardSummary)
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    gates = db.query(models.Gate).all()
    total = len(gates)
    approved = len([g for g in gates if g.status == models.StatusEnum.approved])
    overdue = len([
        g for g in gates
        if g.due_date and g.due_date < datetime.utcnow() and g.status != models.StatusEnum.approved
    ])

    by_category = []
    for cat in models.CategoryEnum:
        cat_gates = [g for g in gates if g.category == cat]
        cat_total = len(cat_gates)
        cat_approved = len([g for g in cat_gates if g.status == models.StatusEnum.approved])
        by_category.append(schemas.CategorySummary(
            category=cat.value,
            total=cat_total,
            approved=cat_approved,
            readiness_pct=round((cat_approved / cat_total * 100), 1) if cat_total else 0.0,
        ))

    return schemas.DashboardSummary(
        overall_readiness_pct=round((approved / total * 100), 1) if total else 0.0,
        total_gates=total,
        approved_gates=approved,
        by_category=by_category,
        overdue_count=overdue,
    )
