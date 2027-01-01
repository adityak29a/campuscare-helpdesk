from app.demo_store import DemoStore
from app.schemas import TicketCreate, TicketCategory, TicketStatus, TransitionRequest


def new_ticket():
    return TicketCreate(
        title="Cannot access campus portal",
        description="The campus portal returns an error after I sign in.",
        category=TicketCategory.ACCOUNT,
        requester_email="student@campus.edu",
    )


def test_new_ticket_starts_open_and_has_creation_event():
    store = DemoStore()
    ticket = store.create_ticket(new_ticket())
    assert ticket.status == TicketStatus.OPEN
    assert ticket.history[0].event_type == "Ticket created"
    assert ticket.history[0].to_status == "Open"


def test_valid_status_flow_and_resolution_note_are_recorded():
    store = DemoStore()
    ticket = store.create_ticket(new_ticket())
    ticket = store.transition_ticket(ticket.id, TransitionRequest(target_status=TicketStatus.IN_PROGRESS))
    ticket = store.transition_ticket(ticket.id, TransitionRequest(
        target_status=TicketStatus.RESOLVED, resolution_note="Access restored and verified with requester."
    ))
    assert ticket.status == TicketStatus.RESOLVED
    assert ticket.resolution_note == "Access restored and verified with requester."
    assert [event.to_status for event in ticket.history[-2:]] == ["In Progress", "Resolved"]


def test_invalid_transition_is_rejected_without_mutating_ticket():
    store = DemoStore()
    ticket = store.create_ticket(new_ticket())
    try:
        store.transition_ticket(ticket.id, TransitionRequest(target_status=TicketStatus.RESOLVED, resolution_note="Done"))
        assert False, "Expected invalid transition to be rejected"
    except ValueError as exc:
        assert "Invalid transition" in str(exc)
    unchanged = store.get_ticket(ticket.id)
    assert unchanged.status == TicketStatus.OPEN
    assert len(unchanged.history) == 1


def test_blank_resolution_note_is_rejected_without_mutating_ticket():
    store = DemoStore()
    ticket = store.create_ticket(new_ticket())
    store.transition_ticket(ticket.id, TransitionRequest(target_status=TicketStatus.IN_PROGRESS))
    try:
        store.transition_ticket(ticket.id, TransitionRequest(target_status=TicketStatus.RESOLVED, resolution_note="   "))
        assert False, "Expected blank resolution note to be rejected"
    except ValueError as exc:
        assert "resolution note is required" in str(exc).lower()
    unchanged = store.get_ticket(ticket.id)
    assert unchanged.status == TicketStatus.IN_PROGRESS
    assert len(unchanged.history) == 2
