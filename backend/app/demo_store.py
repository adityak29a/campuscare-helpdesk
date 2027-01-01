"""In-memory demo repository. This is explicitly not a substitute for Frappe persistence."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from threading import RLock
from uuid import uuid4

from .schemas import Ticket, TicketCategory, TicketEvent, TicketStatus, TicketCreate, TransitionRequest


class DemoStore:
    def __init__(self) -> None:
        self._lock = RLock()
        self._tickets: dict[str, Ticket] = {}
        self._seed()

    @staticmethod
    def _now() -> datetime:
        return datetime.now(timezone.utc)

    def _seed(self) -> None:
        now = self._now()
        samples = [
            ("Wi-Fi disconnects in the central library", "The campus Wi-Fi drops every few minutes on the second floor. The issue affects online research and lecture access.", "Network", "ananya.sharma@campus.edu", TicketStatus.OPEN, 18),
            ("MATLAB license activation error", "MATLAB reports that the license server cannot be reached from the engineering lab machines.", "Software", "rohan.mehta@campus.edu", TicketStatus.IN_PROGRESS, 42),
            ("Projector not detecting HDMI input", "The projector in Seminar Hall B shows 'No Signal' even after trying another cable.", "Hardware", "sana.khan@campus.edu", TicketStatus.OPEN, 95),
            ("Unable to reset student portal password", "The password reset link expires immediately after requesting it from the student portal.", "Account & Access", "dev.patel@campus.edu", TicketStatus.RESOLVED, 190),
            ("Python environment missing pandas", "The data science lab image does not include pandas in the default Python environment.", "Software", "isha.verma@campus.edu", TicketStatus.IN_PROGRESS, 260),
            ("Printer queue stuck in Block C", "Print jobs remain in the queue and the printer does not respond to cancellation.", "Hardware", "arjun.rao@campus.edu", TicketStatus.RESOLVED, 420),
            ("VPN access for research server", "Please enable VPN access for the approved research server resources.", "Network", "meera.iyer@campus.edu", TicketStatus.OPEN, 600),
            ("Two-factor code not arriving", "The authentication code is not arriving at the registered email address.", "Account & Access", "kabir.singh@campus.edu", TicketStatus.RESOLVED, 900),
        ]
        for index, (title, description, category, email, status, minutes_ago) in enumerate(samples, start=1):
            created = now - timedelta(minutes=minutes_ago)
            ticket_id = f"CC-{now.year}-{1000 + index}"
            event = TicketEvent(
                id=str(uuid4()), event_type="Ticket created", from_status=None,
                to_status=TicketStatus.OPEN.value, note="Ticket submitted through CampusCare.",
                actor=email, occurred_at=created,
            )
            history = [event]
            if status != TicketStatus.OPEN:
                changed_at = created + timedelta(minutes=max(5, minutes_ago // 3))
                history.append(TicketEvent(
                    id=str(uuid4()), event_type="Status updated", from_status="Open",
                    to_status=status.value,
                    note="The support team is investigating." if status == TicketStatus.IN_PROGRESS else "Issue verified and resolved.",
                    actor="support@campus.edu", occurred_at=changed_at,
                ))
            self._tickets[ticket_id] = Ticket(
                id=ticket_id, title=title, description=description, category=category,
                requester_email=email, status=status, created_at=created,
                updated_at=history[-1].occurred_at,
                resolution_note="Issue verified and resolved." if status == TicketStatus.RESOLVED else None,
                history=history,
            )

    def list_tickets(self, status: str | None = None, category: str | None = None, search: str | None = None) -> list[Ticket]:
        with self._lock:
            items = list(self._tickets.values())
            if status and status != "All":
                items = [t for t in items if t.status == status]
            if category and category != "All":
                items = [t for t in items if t.category == category]
            if search:
                needle = search.casefold()
                items = [t for t in items if needle in " ".join([t.id, t.title, t.requester_email, t.description]).casefold()]
            return sorted(items, key=lambda t: t.created_at, reverse=True)

    def get_ticket(self, ticket_id: str) -> Ticket | None:
        with self._lock:
            return self._tickets.get(ticket_id)

    def create_ticket(self, data: TicketCreate) -> Ticket:
        with self._lock:
            now = self._now()
            ticket_id = f"CC-{now.year}-{1000 + len(self._tickets) + 1}"
            event = TicketEvent(
                id=str(uuid4()), event_type="Ticket created", to_status=TicketStatus.OPEN.value,
                note="Ticket submitted through CampusCare.", actor=str(data.requester_email), occurred_at=now,
            )
            ticket = Ticket(
                id=ticket_id, title=data.title, description=data.description,
                category=data.category.value, requester_email=str(data.requester_email),
                status=TicketStatus.OPEN, created_at=now, updated_at=now, history=[event],
            )
            self._tickets[ticket_id] = ticket
            return ticket

    def transition_ticket(self, ticket_id: str, request: TransitionRequest) -> Ticket:
        with self._lock:
            ticket = self._tickets.get(ticket_id)
            if not ticket:
                raise KeyError(ticket_id)
            allowed = {
                TicketStatus.OPEN: {TicketStatus.IN_PROGRESS},
                TicketStatus.IN_PROGRESS: {TicketStatus.RESOLVED},
                TicketStatus.RESOLVED: set(),
            }
            try:
                current_status = TicketStatus(ticket.status)
            except ValueError as exc:
                raise ValueError(f"Invalid transition from unsupported current status: {ticket.status}") from exc
            if request.target_status not in allowed[current_status]:
                raise ValueError(f"Invalid transition: {current_status.value} → {request.target_status.value}")
            if request.target_status == TicketStatus.RESOLVED and not request.resolution_note:
                raise ValueError("A resolution note is required before resolving a ticket.")
            now = self._now()
            event = TicketEvent(
                id=str(uuid4()), event_type="Status updated", from_status=current_status.value,
                to_status=request.target_status.value, note=request.resolution_note or "Moved to investigation.",
                actor="support@campus.edu", occurred_at=now,
            )
            updated = ticket.model_copy(update={
                "status": request.target_status.value,
                "updated_at": now,
                "resolution_note": request.resolution_note if request.target_status == TicketStatus.RESOLVED else ticket.resolution_note,
                "history": [*ticket.history, event],
            })
            self._tickets[ticket_id] = updated
            return updated
