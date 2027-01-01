from datetime import datetime
from enum import Enum
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class TicketStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"


class TicketCategory(str, Enum):
    SOFTWARE = "Software"
    HARDWARE = "Hardware"
    NETWORK = "Network"
    ACCOUNT = "Account & Access"
    OTHER = "Other"


class TicketCreate(BaseModel):
    title: str = Field(min_length=5, max_length=140)
    description: str = Field(min_length=15, max_length=5000)
    category: TicketCategory
    requester_email: EmailStr

    @field_validator("title", "description")
    @classmethod
    def trim_text(cls, value: str) -> str:
        return value.strip()


class TransitionRequest(BaseModel):
    target_status: TicketStatus
    resolution_note: str | None = Field(default=None, max_length=2000)

    @field_validator("resolution_note")
    @classmethod
    def trim_note(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None


class TicketEvent(BaseModel):
    id: str
    event_type: str
    from_status: str | None = None
    to_status: str | None = None
    note: str | None = None
    actor: str
    occurred_at: datetime


class Ticket(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str
    category: str
    requester_email: str
    status: str
    created_at: datetime
    updated_at: datetime
    resolution_note: str | None = None
    history: list[TicketEvent] = Field(default_factory=list)


class TicketListResponse(BaseModel):
    items: list[Ticket]
    total: int


class DashboardSummary(BaseModel):
    total: int
    open: int
    in_progress: int
    resolved: int
    resolution_rate: float
    categories: dict[str, int]
    recent_activity: list[TicketEvent]


class HealthResponse(BaseModel):
    status: str
    mode: str
    service: str
    frappe_configured: bool
