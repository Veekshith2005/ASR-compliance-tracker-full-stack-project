from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/gates", tags=["gates"])


def _log(db: Session, gate_id: str, action: str, detail: str, actor_id: str):
    entry = models.AuditLog(gate_id=gate_id, action=action, detail=detail, actor_id=actor_id)
    db.add(entry)


def _with_overdue_flag(gate: models.Gate) -> models.Gate:
    gate.is_overdue = bool(
        gate.due_date
        and gate.due_date < datetime.utcnow()
        and gate.status != models.StatusEnum.approved
    )
    return gate


@router.get("", response_model=List[schemas.GateOut])
def list_gates(
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    q = db.query(models.Gate)
    if category:
        q = q.filter(models.Gate.category == category)
    if status_filter:
        q = q.filter(models.Gate.status == status_filter)
    gates = q.order_by(models.Gate.category, models.Gate.due_date).all()
    return [_with_overdue_flag(g) for g in gates]


@router.post("", response_model=schemas.GateOut)
def create_gate(
    payload: schemas.GateCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    gate = models.Gate(**payload.model_dump())
    db.add(gate)
    db.commit()
    db.refresh(gate)
    _log(db, gate.id, "created", f"Gate '{gate.title}' created", current_user.id)
    db.commit()
    return _with_overdue_flag(gate)


@router.get("/{gate_id}", response_model=schemas.GateOut)
def get_gate(
    gate_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    gate = db.query(models.Gate).filter(models.Gate.id == gate_id).first()
    if not gate:
        raise HTTPException(status_code=404, detail="Gate not found")
    return _with_overdue_flag(gate)


@router.patch("/{gate_id}", response_model=schemas.GateOut)
def update_gate(
    gate_id: str,
    payload: schemas.GateUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    gate = db.query(models.Gate).filter(models.Gate.id == gate_id).first()
    if not gate:
        raise HTTPException(status_code=404, detail="Gate not found")

    data = payload.model_dump(exclude_unset=True)

    # Status changes go through the audit log with an explicit before/after.
    if "status" in data and data["status"] != gate.status:
        # Members cannot set a gate directly to Approved — that's the lead's job.
        if data["status"] == models.StatusEnum.approved and current_user.role != models.RoleEnum.lead:
            raise HTTPException(
                status_code=403,
                detail="Only the ASR lead can approve a gate. Move it to 'Under Review' instead.",
            )
        _log(db, gate.id, "status_changed", f"{gate.status.value} -> {models.StatusEnum(data['status']).value}", current_user.id)

    for field, value in data.items():
        setattr(gate, field, value)

    db.commit()
    db.refresh(gate)
    return _with_overdue_flag(gate)


@router.post("/{gate_id}/approve", response_model=schemas.GateOut)
def approve_gate(
    gate_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_lead),
):
    gate = db.query(models.Gate).filter(models.Gate.id == gate_id).first()
    if not gate:
        raise HTTPException(status_code=404, detail="Gate not found")

    prev_status = gate.status
    gate.status = models.StatusEnum.approved
    gate.approved_by = current_user.id
    gate.approved_at = datetime.utcnow()

    _log(db, gate.id, "approved", f"{prev_status.value} -> Approved", current_user.id)

    db.commit()
    db.refresh(gate)
    return _with_overdue_flag(gate)


@router.delete("/{gate_id}")
def delete_gate(
    gate_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_lead),
):
    gate = db.query(models.Gate).filter(models.Gate.id == gate_id).first()
    if not gate:
        raise HTTPException(status_code=404, detail="Gate not found")
    db.delete(gate)
    db.commit()
    return {"ok": True}
