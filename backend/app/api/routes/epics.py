"""Epic listing and deletion endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import Board, Epic, Project, Task, User, get_db

router = APIRouter(prefix="/epics", tags=["epics"])


def owned_board(db: Session, board_id: int, user: User) -> Board:
    board = db.get(Board, board_id)
    if board is None:
        raise HTTPException(status_code=404, detail="Board not found")
    project = db.get(Project, board.project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@router.get("")
async def list_epics(board_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    owned_board(db, board_id, user)
    epics = db.query(Epic).filter(Epic.board_id == board_id).order_by(Epic.created_at.desc()).all()
    result = []
    for epic in epics:
        tasks = db.query(Task).filter(Task.epic_id == epic.id).all()
        result.append({
            "id": epic.id,
            "title": epic.title,
            "color": epic.color,
            "task_count": len(tasks),
            "total_hours": round(sum(task.estimated_hours for task in tasks), 2),
        })
    return result


@router.delete("/{epic_id}", status_code=204)
async def delete_epic(epic_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    epic = db.get(Epic, epic_id)
    if epic is None:
        raise HTTPException(status_code=404, detail="Epic not found")
    owned_board(db, epic.board_id, user)
    db.delete(epic)
    db.commit()
