"""Private, transactional API methods consumed only by the CampusCare FastAPI service."""
from __future__ import annotations

import frappe
from frappe import _
from frappe.utils import now_datetime

ALLOWED_TRANSITIONS = {
    "Open": {"In Progress"},
    "In Progress": {"Resolved"},
    "Resolved": set(),
}


def _require_agent():
    """Keep ticket details and internal resolution notes behind an agent identity."""
    user = frappe.session.user
    if user == "Administrator":
        return
    roles = set(frappe.get_roles(user))
    has_agent_record = frappe.db.exists("HD Agent", user)
    if has_agent_record:
        is_active = frappe.db.get_value("HD Agent", user, "is_active")
        if is_active:
            return
        frappe.throw(_("CampusCare API access requires an active Helpdesk agent."), frappe.PermissionError)
    if roles.intersection({"Agent", "Agent Manager"}):
        return
    frappe.throw(_("CampusCare API methods are restricted to Helpdesk agents."), frappe.PermissionError)


def _text(value, field, max_length=None):
    result = str(value or "").strip()
    if not result:
        frappe.throw(_("{0} is required.").format(field))
    if max_length and len(result) > max_length:
        frappe.throw(_("{0} must be {1} characters or fewer.").format(field, max_length))
    return result


def _event(ticket_name, event_type, from_status, to_status, note, actor):
    frappe.get_doc({
        "doctype": "Campus Ticket Event",
        "ticket": ticket_name,
        "event_type": event_type,
        "from_status": from_status or "",
        "to_status": to_status,
        "note": note or "",
        "actor": actor,
        "occurred_at": now_datetime(),
    }).insert(ignore_permissions=True)


def _serialise_event(event):
    return {
        "name": event.get("name"),
        "event_type": event.get("event_type"),
        "from_status": event.get("from_status"),
        "to_status": event.get("to_status"),
        "note": event.get("note"),
        "actor": event.get("actor"),
        "occurred_at": str(event.get("occurred_at")) if event.get("occurred_at") else None,
    }


def _serialise_ticket(doc):
    events = frappe.get_all(
        "Campus Ticket Event",
        filters={"ticket": doc.name},
        fields=["name", "event_type", "from_status", "to_status", "note", "actor", "occurred_at"],
        order_by="occurred_at asc",
    )
    return {
        "name": doc.name,
        "subject": doc.subject,
        "description": doc.description,
        "status": doc.status,
        "ticket_type": doc.ticket_type,
        "campus_category": doc.get("campus_category") or "Other",
        "raised_by": doc.get("raised_by") or "",
        "creation": str(doc.creation) if doc.creation else None,
        "modified": str(doc.modified) if doc.modified else None,
        "resolution_note": doc.get("campus_resolution_note") or "",
        "history": [_serialise_event(event) for event in events],
    }


@frappe.whitelist()
def list_tickets(filters=None):
    _require_agent()
    filters = frappe.parse_json(filters) if isinstance(filters, str) else (filters or {})
    query_filters = {}
    status = filters.get("status")
    category = filters.get("category")
    if status and status != "All":
        query_filters["status"] = status
    if category and category != "All":
        query_filters["campus_category"] = category

    rows = frappe.get_all(
        "HD Ticket",
        filters=query_filters,
        fields=["name", "subject", "description", "status", "ticket_type", "campus_category", "raised_by", "creation", "modified", "campus_resolution_note"],
        order_by="creation desc",
        limit_page_length=250,
    )
    search = str(filters.get("search") or "").strip().casefold()
    if search:
        rows = [row for row in rows if search in " ".join([
            str(row.get("name") or ""), str(row.get("subject") or ""),
            str(row.get("raised_by") or ""), str(row.get("description") or ""),
        ]).casefold()]
    return rows


@frappe.whitelist()
def get_ticket(ticket_name):
    _require_agent()
    ticket_name = _text(ticket_name, "Ticket ID", 140)
    if not frappe.db.exists("HD Ticket", ticket_name):
        frappe.throw(_("Ticket {0} does not exist.").format(ticket_name), frappe.DoesNotExistError)
    doc = frappe.get_doc("HD Ticket", ticket_name)
    return _serialise_ticket(doc)


@frappe.whitelist()
def create_ticket(payload=None):
    _require_agent()
    payload = frappe.parse_json(payload) if isinstance(payload, str) else (payload or {})
    subject = _text(payload.get("title"), "Title", 140)
    description = _text(payload.get("description"), "Description", 5000)
    category = _text(payload.get("category"), "Category", 80)
    requester_email = _text(payload.get("requester_email"), "Requester email", 254)
    ticket_type = _text(payload.get("ticket_type"), "Ticket type", 80)

    # Create the HD Ticket and its first event inside the same Frappe request transaction.
    # Frappe commits on successful request completion and rolls back on exceptions.
    ticket = frappe.get_doc({
        "doctype": "HD Ticket",
        "subject": subject,
        "description": description,
        "ticket_type": ticket_type,
        "status": "Open",
        "raised_by": requester_email,
        "campus_category": category,
    })
    ticket.insert(ignore_permissions=True)
    _event(
        ticket.name, "Ticket created", "", "Open",
        "Ticket submitted through CampusCare.", requester_email,
    )
    return _serialise_ticket(ticket)


@frappe.whitelist()
def transition_ticket(ticket_name, target_status, resolution_note=""):
    _require_agent()
    ticket_name = _text(ticket_name, "Ticket ID", 140)
    target_status = _text(target_status, "Target status", 40)
    resolution_note = str(resolution_note or "").strip()

    if target_status not in {"In Progress", "Resolved"}:
        frappe.throw(_("Unsupported target status."))
    if not frappe.db.exists("HD Ticket", ticket_name):
        frappe.throw(_("Ticket {0} does not exist.").format(ticket_name), frappe.DoesNotExistError)

    ticket = frappe.get_doc("HD Ticket", ticket_name)
    current_status = ticket.status
    if target_status not in ALLOWED_TRANSITIONS.get(current_status, set()):
        frappe.throw(_("Invalid transition: {0} → {1}.").format(current_status, target_status))
    if target_status == "Resolved" and not resolution_note:
        frappe.throw(_("A non-blank resolution note is required before resolving a ticket."))

    # Updating the ticket and inserting its audit event are atomic in this request.
    ticket.flags.ignore_customer_edit_guard = True
    ticket.status = target_status
    if target_status == "Resolved":
        ticket.campus_resolution_note = resolution_note
    ticket.save(ignore_permissions=True)
    _event(
        ticket.name, "Status updated", current_status, target_status,
        resolution_note or "Moved to investigation.", frappe.session.user,
    )
    return _serialise_ticket(ticket)


@frappe.whitelist()
def get_recent_activity(limit=6):
    _require_agent()
    try:
        limit = max(1, min(int(limit), 25))
    except (TypeError, ValueError):
        limit = 6
    rows = frappe.get_all(
        "Campus Ticket Event",
        fields=["name", "event_type", "from_status", "to_status", "note", "actor", "occurred_at"],
        order_by="occurred_at desc",
        limit_page_length=limit,
    )
    return [_serialise_event(row) for row in rows]
