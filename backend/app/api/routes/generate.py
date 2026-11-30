"""AI task decomposition endpoint."""

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import get_current_user
from app.db import Board, Project, User, get_db
from app.schemas import GenerateRequest, GeneratedPlan

router = APIRouter(prefix="/generate", tags=["generate"])


def build_prompt(payload: GenerateRequest) -> str:
    return (
        "Act as a senior software architect. Decompose the feature into 4–7 concrete "
        "technical subtasks for developers. Respect the project context and include "
        "edge cases and testing in definition_of_done.\n"
        'Return exactly this JSON shape: {"epic_title":str,"tasks":[{"title":str,"description":str,'
        '"category":"Backend|Frontend|Database|Testing|DevOps","estimated_hours":number,'
        '"definition_of_done":[{"id":str,"text":str,"completed":false}]}]}. '
        "Generate a 4–5 word epic_title, 4–7 tasks and 3–4 DoD items each. Return only JSON.\n\n"
        f"Project context: {payload.project_context}\n"
        f"Feature: {payload.feature_description}"
    )


def validate_plan(plan: GeneratedPlan) -> GeneratedPlan:
    for task in plan.tasks:
        if task.estimated_hours <= 0:
            raise HTTPException(status_code=502, detail="AI returned an invalid estimated_hours value")
        task.estimated_hours = round(task.estimated_hours, 2)
    return plan


def generate_with_groq(payload: GenerateRequest) -> GeneratedPlan:
    if not settings.groq_api_key:
        raise RuntimeError("GROQ_API_KEY is not configured")

    from groq import Groq

    client = Groq(api_key=settings.groq_api_key, timeout=8.0)
    response = client.chat.completions.create(
        model=settings.groq_model,
        messages=[
            {"role": "system", "content": "Return only valid JSON matching the required schema."},
            {"role": "user", "content": build_prompt(payload)},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
        max_completion_tokens=3000,
    )
    content = response.choices[0].message.content
    if not content:
        raise RuntimeError("Groq returned an empty response")
    data = json.loads(content)
    if "epic_title" not in data:
        data["epic_title"] = payload.feature_description.strip().split(".")[0][:80] or "Нова фіча"
    if "tasks" not in data:
        if "subtasks" in data:
            data["tasks"] = data.pop("subtasks")
        elif "plan" in data:
            data["tasks"] = data.pop("plan")
    return GeneratedPlan.model_validate(data)


@router.post("", response_model=GeneratedPlan)
async def generate_tasks(payload: GenerateRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    board = db.get(Board, payload.board_id)
    if board is None:
        raise HTTPException(status_code=404, detail="Board not found")
    project = db.get(Project, board.project_id)
    if project is None or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Board not found")
    payload.project_context = project.tech_context or payload.project_context

    if not settings.groq_api_key:
        raise HTTPException(
            status_code=503,
            detail="GROQ_API_KEY is not configured in backend/.env.",
        )

    try:
        return validate_plan(generate_with_groq(payload))
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Groq generation failed: {exc}") from exc
