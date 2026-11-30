"""Project context endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import ProjectContext, get_db
from app.schemas import ContextUpdate

router = APIRouter(prefix="/context", tags=["context"])


@router.get("")
async def get_context(db: Session = Depends(get_db)):
    context = db.query(ProjectContext).filter(ProjectContext.id == 1).first()
    return {"id": context.id, "description": context.description} if context else {"id": 1, "description": ""}


@router.put("")
async def update_context(payload: ContextUpdate, db: Session = Depends(get_db)):
    context = db.query(ProjectContext).filter(ProjectContext.id == 1).first()
    if context is None:
        context = ProjectContext(id=1)
        db.add(context)
    context.description = payload.description
    db.commit()
    db.refresh(context)
    return {"id": context.id, "description": context.description}
