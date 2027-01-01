# CampusCare — 20-minute reviewer demo

## Before the call

- Start the Frappe bench and confirm Helpdesk is installed.
- Start FastAPI with `FRAPPE_MODE=frappe` and the private API credentials in `backend/.env`.
- Start the React app at `http://localhost:5173`.
- Load the fictional sample tickets.
- Open Frappe Desk in a second browser tab at `HD Ticket` and `Campus Ticket Event`.
- Keep `http://localhost:8001/docs` ready for a negative API test.
- Record the exact Framework / Helpdesk versions and commit IDs in the README.

## Run of show

| Time | Topic | What to show |
|---|---|---|
| 0:00–3:00 | Product and setup | CampusCare dashboard, React app, FastAPI health check, Frappe Helpdesk running, `In Progress` status and custom event DocType |
| 3:00–9:00 | Functional workflow | Create a ticket, filter by category and status, open details, move Open → In Progress, resolve with a note, inspect history |
| 9:00–13:00 | Architecture and code | Trace a React request to FastAPI validation, Frappe API call, HD Ticket save and event insert; show Frappe credentials are server-side only |
| 13:00–15:00 | AI use and judgment | Explain both AI_USAGE.md examples, especially why separate ticket/history writes were rejected in favor of one transactional method |
| 15:00–20:00 | Q&A and negative checks | Demonstrate invalid Open → Resolved and blank resolution note rejections; answer questions about validation, state consistency and reproducibility |

## Suggested narration

**Opening:** “CampusCare is a campus IT helpdesk. React is the user interface, FastAPI is the only API the browser talks to, and Frappe Helpdesk remains the system of record.”

**Create:** “I capture the required title, description, category and requester email. The Python API validates the fields and maps the campus category to a Frappe ticket type. The ticket is created in Frappe as Open.”

**Filter and inspect:** “The list is newest-first. These filters are applied by the API. Opening a ticket fetches its detail and persistent event history.”

**Transition:** “The only allowed path is Open to In Progress to Resolved. I will move this ticket into In Progress, then resolve it with a meaningful note. The status and event are written together by one Frappe method.”

**Architecture:** “The browser never sees the Frappe token. FastAPI performs request validation and calls the private Frappe extension. The extension re-checks the current state, saves the HD Ticket and inserts the event within one Frappe request transaction.”

**Negative tests:** “An Open ticket cannot jump directly to Resolved. A ticket cannot be resolved with a blank note. Both requests return 422 and neither status nor history changes.”

**AI use:** “AI helped propose the integration shape and documentation. I did not accept the first sequential-write suggestion: it could leave status and history inconsistent. I changed the implementation to a transactional Frappe method and documented how to verify the behavior.”

## Questions to prepare for

1. Why does React call FastAPI instead of Frappe directly?
2. Where are the Frappe credentials stored, and why?
3. Why does the category map to a Frappe ticket type?
4. How do you prevent an invalid transition when someone bypasses the UI?
5. What happens if the ticket save succeeds but the history insert fails?
6. How would you add authentication or notifications if the scope expanded?
7. Which exact Frappe and Helpdesk commits did you test?

For Q5, explain that both writes happen in one Frappe request transaction; an exception rolls the transaction back. Do not claim a live integration test unless you have actually completed it on your configured site.
