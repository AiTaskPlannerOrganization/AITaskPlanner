"""Top-level API router mounted under `/api`."""

from fastapi import APIRouter

from app.api.routes.auth import router as auth_router
from app.api.routes.generate import router as generate_router
from app.api.routes.health import router as health_router
from app.api.routes.projects import router as projects_router
from app.api.routes.tasks import router as tasks_router
from app.api.routes.epics import router as epics_router

api_router = APIRouter(prefix="/api")
api_router.include_router(health_router)
api_router.include_router(generate_router)
api_router.include_router(tasks_router)
api_router.include_router(epics_router)
api_router.include_router(auth_router)
api_router.include_router(projects_router, prefix="")
