from fastapi.testclient import TestClient

from app.main import app


def make_ticket(client: TestClient) -> str:
    response = client.post("/api/v1/tickets", json={
        "title": "Student portal sign-in failure",
        "description": "The student portal returns an error after I enter my credentials.",
        "category": "Account & Access",
        "requester_email": "api-test@campus.edu",
    })
    assert response.status_code == 201
    assert response.json()["status"] == "Open"
    return response.json()["id"]


def test_health_reports_preview_mode():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["mode"] == "demo"


def test_create_and_list_ticket_through_api():
    with TestClient(app) as client:
        ticket_id = make_ticket(client)
        response = client.get("/api/v1/tickets", params={"search": "Student portal sign-in failure"})
    assert response.status_code == 200
    assert any(ticket["id"] == ticket_id for ticket in response.json()["items"])


def test_api_rejects_invalid_transition_without_history_event():
    with TestClient(app) as client:
        ticket_id = make_ticket(client)
        failed = client.post(f"/api/v1/tickets/{ticket_id}/transition", json={
            "target_status": "Resolved", "resolution_note": "This jump should fail.",
        })
        current = client.get(f"/api/v1/tickets/{ticket_id}")
    assert failed.status_code == 422
    assert current.json()["status"] == "Open"
    assert len(current.json()["history"]) == 1


def test_api_rejects_blank_resolution_note_without_mutation():
    with TestClient(app) as client:
        ticket_id = make_ticket(client)
        started = client.post(f"/api/v1/tickets/{ticket_id}/transition", json={"target_status": "In Progress"})
        failed = client.post(f"/api/v1/tickets/{ticket_id}/transition", json={
            "target_status": "Resolved", "resolution_note": "   ",
        })
        current = client.get(f"/api/v1/tickets/{ticket_id}")
    assert started.status_code == 200
    assert failed.status_code == 422
    assert current.json()["status"] == "In Progress"
    assert len(current.json()["history"]) == 2


def test_frappe_ticket_normalizer_keeps_native_helpdesk_statuses():
    from app.main import _normalise_frappe_ticket

    ticket = _normalise_frappe_ticket({
        "name": "HD-TICKET-0001",
        "subject": "Imported ticket",
        "status": "Closed",
        "raised_by": "student@campus.edu",
        "creation": "2026-12-31T10:00:00",
        "modified": "2026-12-31T10:05:00",
        "history": [],
    })

    assert ticket.status == "Closed"
    assert ticket.id == "HD-TICKET-0001"
