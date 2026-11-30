"""Projects and boards endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db import Board, Project, User, get_db
from app.schemas import BoardCreate, BoardUpdate, ProjectCreate, ProjectUpdate

router = APIRouter(tags=["projects"])


def owned_project(db: Session, project_id: int, user: User) -> Project:
    project = db.get(Project, project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def owned_board(db: Session, board_id: int, user: User) -> Board:
    board = db.get(Board, board_id)
    if board is None:
        raise HTTPException(status_code=404, detail="Board not found")
    project = db.get(Project, board.project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@router.get("/projects")
async def list_projects(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    projects = db.query(Project).filter(Project.user_id == user.id).order_by(Project.created_at.desc()).all()
    return [{"id": p.id, "name": p.name, "description": p.description, "tech_context": p.tech_context,
             "created_at": p.created_at,
             "boards": [{"id": b.id, "name": b.name, "created_at": b.created_at} for b in p.boards]}
            for p in projects]


@router.post("/projects", status_code=201)
async def create_project(payload: ProjectCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = Project(user_id=user.id, name=payload.name.strip(), description=payload.description.strip(), tech_context=payload.tech_context.strip())
    db.add(project)
    db.flush()
    board = Board(project_id=project.id, name="Основная доска")
    db.add(board)
    db.commit()
    db.refresh(project)
    return {"id": project.id, "name": project.name, "description": project.description,
            "tech_context": project.tech_context, "created_at": project.created_at,
            "boards": [{"id": b.id, "name": b.name, "created_at": b.created_at} for b in project.boards]}


@router.patch("/projects/{project_id}")
async def update_project(project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = owned_project(db, project_id, user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(project, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(project)
    return {"id": project.id, "name": project.name, "description": project.description,
            "tech_context": project.tech_context, "created_at": project.created_at,
            "boards": [{"id": b.id, "name": b.name, "created_at": b.created_at} for b in project.boards]}


@router.delete("/projects/{project_id}", status_code=204)
async def delete_project(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = owned_project(db, project_id, user)
    db.delete(project)
    db.commit()


@router.post("/projects/{project_id}/boards", status_code=201)
async def create_board(project_id: int, payload: BoardCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = owned_project(db, project_id, user)
    board = Board(project_id=project.id, name=payload.name.strip())
    db.add(board)
    db.commit()
    db.refresh(board)
    return {"id": board.id, "name": board.name, "created_at": board.created_at}


@router.patch("/boards/{board_id}")
async def update_board(board_id: int, payload: BoardUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    board = owned_board(db, board_id, user)
    board.name = payload.name.strip()
    db.commit()
    db.refresh(board)
    return {"id": board.id, "name": board.name, "created_at": board.created_at}


@router.delete("/boards/{board_id}", status_code=204)
async def delete_board(board_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    board = owned_board(db, board_id, user)
    db.delete(board)
    db.commit()
