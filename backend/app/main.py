from __future__ import annotations

from collections import Counter
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .demo_store import DemoStore
from .frappe_gateway import FrappeError, FrappeGateway
from .schemas import (
    DashboardSummary,
    HealthResponse,
    Ticket,
    TicketCategory,
    TicketCreate,
    TicketListResponse,
    TicketStatus,
    TransitionRequest,
)

settings = get_settings()
demo_store = DemoStore()
frappe_gateway: FrappeGateway | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize the configured ticket store when the API starts."""
    global frappe_gateway

    if settings.frappe_mode == "frappe":
        try:
            frappe_gateway = FrappeGateway(
                base_url=settings.frappe_base_url,
                api_key=settings.frappe_api_key,
                api_secret=settings.frappe_api_secret,
                timeout=settings.frappe_timeout_seconds,
                site_name=settings.frappe_site_name,
            )
        except ValueError as exc:
            raise RuntimeError(str(exc)) from exc

    yield


app = FastAPI(
    title="CampusCare API",
    description=(
        "A secure intermediary between the CampusCare React client "
        "and Frappe Helpdesk."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def _normalise_frappe_ticket(raw: dict) -> Ticket:
    from .schemas import TicketEvent

    def parse_dt(value: str | None):
        if not value:
            return datetime.now(timezone.utc)
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            return datetime.now(timezone.utc)

    history = [
        TicketEvent(
            id=str(event.get("name") or event.get("id") or "event"),
            event_type=event.get("event_type") or "Activity",
            from_status=event.get("from_status"),
            to_status=event.get("to_status"),
            note=event.get("note"),
            actor=event.get("actor") or "Support team",
            occurred_at=parse_dt(event.get("occurred_at")),
        )
        for event in raw.get("history", [])
    ]

    # Preserve native Helpdesk statuses (for example, Closed or Replied).
    # CampusCare only offers transitions for its configured three-state workflow.
    status = raw.get("status") or "Open"

    return Ticket(
        id=str(raw.get("name")),
        title=raw.get("subject") or "Untitled ticket",
        description=raw.get("description") or "",
        category=raw.get("campus_category") or "Other",
        requester_email=(
            raw.get("raised_by")
            or raw.get("contact_email")
            or "Not provided"
        ),
        status=status,
        created_at=parse_dt(raw.get("creation")),
        updated_at=parse_dt(raw.get("modified") or raw.get("creation")),
        resolution_note=(raw.get("resolution_note") or ""),
        history=history,
    )


def _map_frappe_error(exc: FrappeError) -> HTTPException:
    message = str(exc)
    status_code = 502
    lower = message.lower()

    if (
        "invalid transition" in lower
        or "resolution note" in lower
        or "required" in lower
    ):
        status_code = 422
    elif "does not exist" in lower or "not found" in lower:
        status_code = 404

    return HTTPException(status_code=status_code, detail=message)


@app.get("/api/v1/health", response_model=HealthResponse)
async def health():
    configured = bool(
        settings.frappe_base_url
        and settings.frappe_api_key
        and settings.frappe_api_secret
    )

    if settings.frappe_mode == "frappe":
        try:
            if frappe_gateway is None:
                raise FrappeError("Frappe gateway was not initialized.")
            await frappe_gateway.ping()
            return HealthResponse(
                status="connected",
                mode="frappe",
                service="CampusCare API",
                frappe_configured=True,
            )
        except FrappeError:
            return HealthResponse(
                status="degraded",
                mode="frappe",
                service="CampusCare API",
                frappe_configured=configured,
            )

    return HealthResponse(
        status="preview",
        mode="demo",
        service="CampusCare API",
        frappe_configured=configured,
    )


@app.get("/api/v1/tickets", response_model=TicketListResponse)
async def list_tickets(
    status: Annotated[str | None, Query()] = None,
    category: Annotated[str | None, Query()] = None,
    search: Annotated[str | None, Query(max_length=120)] = None,
):
    if settings.frappe_mode == "demo":
        items = demo_store.list_tickets(
            status=status,
            category=category,
            search=search,
        )
    else:
        try:
            if frappe_gateway is None:
                raise FrappeError("Frappe gateway was not initialized.")
            raw_items = await frappe_gateway.list_tickets(
                {"status": status, "category": category, "search": search}
            )
            items = [_normalise_frappe_ticket(item) for item in raw_items]
        except (FrappeError, ValueError) as exc:
            if isinstance(exc, FrappeError):
                raise _map_frappe_error(exc) from exc
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    return TicketListResponse(items=items, total=len(items))


@app.get("/api/v1/tickets/{ticket_id}", response_model=Ticket)
async def get_ticket(ticket_id: str):
    if settings.frappe_mode == "demo":
        ticket = demo_store.get_ticket(ticket_id)
        if not ticket:
            raise HTTPException(status_code=404, detail="Ticket not found.")
        return ticket

    try:
        if frappe_gateway is None:
            raise FrappeError("Frappe gateway was not initialized.")
        raw = await frappe_gateway.get_ticket(ticket_id)
        return _normalise_frappe_ticket(raw)
    except FrappeError as exc:
        raise _map_frappe_error(exc) from exc
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/api/v1/tickets", response_model=Ticket, status_code=201)
async def create_ticket(payload: TicketCreate):
    if settings.frappe_mode == "demo":
        return demo_store.create_ticket(payload)

    try:
        if frappe_gateway is None:
            raise FrappeError("Frappe gateway was not initialized.")
        ticket_type = settings.category_map[payload.category.value]
        raw = await frappe_gateway.create_ticket(
            {
                "title": payload.title,
                "description": payload.description,
                "category": payload.category.value,
                "requester_email": str(payload.requester_email),
                "ticket_type": ticket_type,
            }
        )
        return _normalise_frappe_ticket(raw)
    except (FrappeError, KeyError, ValueError) as exc:
        if isinstance(exc, FrappeError):
            raise _map_frappe_error(exc) from exc
        raise HTTPException(
            status_code=500,
            detail=f"Ticket category mapping is incomplete: {exc}",
        ) from exc


@app.post("/api/v1/tickets/{ticket_id}/transition", response_model=Ticket)
async def transition_ticket(ticket_id: str, payload: TransitionRequest):
    if settings.frappe_mode == "demo":
        try:
            return demo_store.transition_ticket(ticket_id, payload)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail="Ticket not found.") from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    try:
        if frappe_gateway is None:
            raise FrappeError("Frappe gateway was not initialized.")
        raw = await frappe_gateway.transition_ticket(
            ticket_id,
            payload.target_status.value,
            payload.resolution_note,
        )
        return _normalise_frappe_ticket(raw)
    except FrappeError as exc:
        raise _map_frappe_error(exc) from exc
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.get("/api/v1/analytics/summary", response_model=DashboardSummary)
async def dashboard_summary():
    if settings.frappe_mode == "demo":
        items = demo_store.list_tickets()
    else:
        try:
            if frappe_gateway is None:
                raise FrappeError("Frappe gateway was not initialized.")
            raw_items = await frappe_gateway.list_tickets({})
            items = [_normalise_frappe_ticket(item) for item in raw_items]
        except (FrappeError, ValueError) as exc:
            if isinstance(exc, FrappeError):
                raise _map_frappe_error(exc) from exc
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    counts = Counter(
        ticket.status.value
        if isinstance(ticket.status, TicketStatus)
        else str(ticket.status)
        for ticket in items
    )
    categories = dict(Counter(ticket.category for ticket in items))

    if settings.frappe_mode == "frappe":
        try:
            if frappe_gateway is None:
                raise FrappeError("Frappe gateway was not initialized.")
            raw_events = await frappe_gateway.recent_activity(6)
            from .schemas import TicketEvent

            events = [
                TicketEvent(
                    id=str(event.get("name") or "event"),
                    event_type=event.get("event_type") or "Activity",
                    from_status=event.get("from_status"),
                    to_status=event.get("to_status"),
                    note=event.get("note"),
                    actor=event.get("actor") or "Support team",
                    occurred_at=(
                        lambda value: value
                        if value.tzinfo
                        else value.replace(tzinfo=timezone.utc)
                    )(
                        datetime.fromisoformat(
                            str(event.get("occurred_at")).replace("Z", "+00:00")
                        )
                    ),
                )
                for event in raw_events
                if event.get("occurred_at")
            ]
        except (FrappeError, ValueError) as exc:
            if isinstance(exc, FrappeError):
                raise _map_frappe_error(exc) from exc
            events = []
    else:
        events = sorted(
            [event for ticket in items for event in ticket.history],
            key=lambda event: event.occurred_at,
            reverse=True,
        )[:6]

    total = len(items)
    resolved = counts[TicketStatus.RESOLVED.value]

    return DashboardSummary(
        total=total,
        open=counts[TicketStatus.OPEN.value],
        in_progress=counts[TicketStatus.IN_PROGRESS.value],
        resolved=resolved,
        resolution_rate=round((resolved / total) * 100, 1) if total else 0,
        categories=categories,
        recent_activity=events,
    )
