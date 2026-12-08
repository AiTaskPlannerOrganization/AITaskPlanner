"""Task CRUD and bulk creation endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import Board, Epic, Project, Task, User, get_db

from app.schemas import BulkTaskCreate, TaskCreate, TaskResponse, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])

EPIC_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#f43f5e", "#06b6d4", "#8b5cf6"]


def task_to_dict(task: Task) -> dict:
    epic = None
    if task.epic:
        epic = {"id": task.epic.id, "title": task.epic.title, "color": task.epic.color}
    return {
        "id": task.id,
        "board_id": task.board_id,
        "title": task.title,
        "description": task.description,
        "category": task.category,
        "estimated_hours": task.estimated_hours,
        "status": task.status,
        "definition_of_done": task.definition_of_done or [],
        "created_at": task.created_at,
        "epic": epic,
    }


def owned_board(db: Session, board_id: int, user: User) -> Board:
    board = db.get(Board, board_id)
    if board is None:
        raise HTTPException(status_code=404, detail="Board not found")
    project = db.get(Project, board.project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@router.get("", response_model=list[TaskResponse])
async def list_tasks(board_id: int, epic_id: int | None = None, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    owned_board(db, board_id, user)
    query = db.query(Task).filter(Task.board_id == board_id)
    if epic_id is not None:
        if epic_id == -1:
            query = query.filter(Task.epic_id.is_(None))
        else:
            query = query.filter(Task.epic_id == epic_id)
    tasks = query.order_by(Task.created_at.desc()).all()
    return [task_to_dict(task) for task in tasks]


@router.post("", response_model=TaskResponse, status_code=201)
async def create_task(payload: TaskCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    owned_board(db, payload.board_id, user)
    task = Task(
        title=payload.title,
        description=payload.description,
        category=payload.category,
        estimated_hours=payload.estimated_hours,
        status=payload.status,
        board_id=payload.board_id,
        definition_of_done=[item.model_dump() for item in payload.definition_of_done],
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task_to_dict(task)


@router.post("/bulk", response_model=list[TaskResponse], status_code=201)
async def bulk_create_tasks(payload: BulkTaskCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    owned_board(db, payload.board_id, user)
    epic_count = db.query(Epic).filter(Epic.board_id == payload.board_id).count()
    epic = Epic(board_id=payload.board_id, title=payload.epic_title.strip(), description="", color=EPIC_COLORS[epic_count % len(EPIC_COLORS)])
    db.add(epic)
    db.flush()

    tasks = [
        Task(
            title=item.title,
            description=item.description,
            category=item.category,
            estimated_hours=item.estimated_hours,
            status="TODO",
            board_id=payload.board_id,
            epic_id=epic.id,
            definition_of_done=[dod.model_dump() for dod in item.definition_of_done],
        )
        for item in payload.tasks
    ]
    db.add_all(tasks)
    db.commit()
    for task in tasks:
        db.refresh(task)
    return [task_to_dict(task) for task in tasks]


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    owned_board(db, task.board_id, user)

    updates = payload.model_dump(exclude_unset=True)
    if "definition_of_done" in updates:
        updates["definition_of_done"] = [
            item.model_dump() if hasattr(item, "model_dump") else item
            for item in updates["definition_of_done"]
        ]
    for field, value in updates.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task_to_dict(task)


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    owned_board(db, task.board_id, user)
    db.delete(task)
    db.commit()
