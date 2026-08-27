import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db
from .gates_router import _log

router = APIRouter(prefix="/gates", tags=["evidence"])

# Local filesystem storage for MVP. Swap this function for an S3 upload
# (boto3 put_object) when you move off local disk — nothing else changes.
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/{gate_id}/evidence", response_model=schemas.EvidenceOut)
def upload_evidence(
    gate_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    gate = db.query(models.Gate).filter(models.Gate.id == gate_id).first()
    if not gate:
        raise HTTPException(status_code=404, detail="Gate not found")

    ext = os.path.splitext(file.filename)[1]
    stored_name = f"{uuid.uuid4()}{ext}"
    stored_path = os.path.join(UPLOAD_DIR, stored_name)

    with open(stored_path, "wb") as f:
        f.write(file.file.read())

    evidence = models.Evidence(
        gate_id=gate_id,
        file_url=f"/uploads/{stored_name}",
        original_filename=file.filename,
        uploaded_by=current_user.id,
    )
    db.add(evidence)
    _log(db, gate_id, "evidence_uploaded", file.filename, current_user.id)
    db.commit()
    db.refresh(evidence)
    return evidence


@router.get("/{gate_id}/evidence", response_model=list[schemas.EvidenceOut])
def list_evidence(
    gate_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    return db.query(models.Evidence).filter(models.Evidence.gate_id == gate_id).all()
