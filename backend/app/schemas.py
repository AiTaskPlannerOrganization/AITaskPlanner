from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class Category(str, Enum):
    Backend = "Backend"
    Frontend = "Frontend"
    Database = "Database"
    Testing = "Testing"
    DevOps = "DevOps"


class Status(str, Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    REVIEW = "REVIEW"
    DONE = "DONE"


class DefinitionOfDoneItem(BaseModel):
    id: str
    text: str
    completed: bool = False


class GeneratedTask(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    category: Category
    estimated_hours: float
    definition_of_done: list[DefinitionOfDoneItem] = Field(min_length=3, max_length=4)


class GeneratedPlan(BaseModel):
    epic_title: str = Field(min_length=1, max_length=80)
    tasks: list[GeneratedTask] = Field(min_length=4, max_length=7)


class GenerateRequest(BaseModel):
    feature_description: str = Field(min_length=1)
    project_context: str = Field(default="")
    board_id: int = Field(gt=0)


class ContextUpdate(BaseModel):
    description: str = Field(min_length=1)


class TaskFields(BaseModel):
    """Task fields without board_id: bulk items take the board from the request itself."""

    title: str = Field(min_length=1, max_length=255)
    description: str = ""
    category: Literal["Backend", "Frontend", "Database", "Testing", "DevOps"]
    estimated_hours: float = Field(gt=0)
    status: Literal["TODO", "IN_PROGRESS", "REVIEW", "DONE"] = "TODO"
    definition_of_done: list[DefinitionOfDoneItem] = Field(default_factory=list)


class TaskCreate(TaskFields):
    board_id: int = Field(gt=0)


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    category: Literal["Backend", "Frontend", "Database", "Testing", "DevOps"] | None = None
    estimated_hours: float | None = Field(default=None, gt=0)
    status: Literal["TODO", "IN_PROGRESS", "REVIEW", "DONE"] | None = None
    definition_of_done: list[DefinitionOfDoneItem] | None = None


class EpicRead(BaseModel):
    id: int
    title: str
    color: str


class EpicSummary(EpicRead):
    task_count: int
    total_hours: float


class TaskResponse(TaskCreate):
    id: int
    created_at: datetime
    epic: EpicRead | None = None


class BulkTaskCreate(BaseModel):
    board_id: int = Field(gt=0)
    epic_title: str = Field(min_length=1, max_length=80)
    tasks: list[TaskFields] = Field(min_length=1, max_length=7)


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    username: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserRead(BaseModel):
    id: int
    email: str
    username: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class BoardRead(BaseModel):
    id: int
    name: str
    created_at: datetime


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str = ""
    tech_context: str = ""


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    tech_context: str | None = None


class ProjectRead(BaseModel):
    id: int
    name: str
    description: str
    tech_context: str
    created_at: datetime
    boards: list[BoardRead] = Field(default_factory=list)


class BoardCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)


class BoardUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
