# Assignment alignment matrix

This matrix maps the uploaded Software Developer Internship assignment to the implementation and the reviewer demonstration.

| Assignment requirement | Implementation | Where a reviewer can verify it |
|---|---|---|
| React → Python API → Frappe Helpdesk | React calls only FastAPI; FastAPI calls the private Frappe extension | Browser Network panel, `frontend/src/lib/api.js`, `backend/app/frappe_gateway.py` |
| Create ticket with title, description, category and requester email | React form + Pydantic validation; creates `HD Ticket` with `Open` status | `frontend/src/App.jsx`, `backend/app/schemas.py`, `frappe_extension/.../api.py` |
| Validate required fields and email in Python | Minimum lengths, field limits, `EmailStr` | `backend/app/schemas.py` |
| List newest-first and filter by status/category | Frappe query ordered by `creation desc`; API query filters | Ticket queue UI, `frappe_extension/.../api.py:list_tickets` |
| Map category to Frappe ticket type | Configurable category map plus persisted `campus_category` custom field | `backend/app/config.py`, `backend/.env.example`, Frappe `HD Ticket` |
| Open → In Progress → Resolved | FastAPI transition validation and Frappe-side state validation | Ticket details drawer; `backend/app/demo_store.py`; Frappe `api.py` |
| Configure In Progress in Frappe | Installation hook creates `HD Ticket Status` with category `Open` | `frappe_extension/.../install.py`, Frappe `HD Ticket Status` |
| Require non-blank resolution note | API request validation and Frappe server validation; note saved to level-8 field | Resolve action, `campus_resolution_note`, `Campus Ticket Event` |
| Show history, timestamps and resolution note | `Campus Ticket Event` rows, chronologically serialized by the Frappe extension | Ticket details drawer and Frappe DocType list |
| Keep status/history consistent | Ticket save and event insert occur in one Frappe request transaction | `frappe_extension/.../api.py:transition_ticket` |
| AI used for one programming and one other task | Both examples include prompt, accepted/changed/rejected decisions and verification | `AI_USAGE.md` |
| Manual verification checklist | Create, filter, complete workflow, persisted history and both rejection cases | `README.md` section 4 |
| Version details and reproducible instructions | Exact version-capture commands; candidate fills actual bench versions | `README.md` section 2D, `scripts/capture_frappe_versions.sh` |
| Example environment file and private Frappe access | Placeholder-only backend env file; token stays server-side | `backend/.env.example`, README section 2B–2C |

## Important live-demo caveat

The repository can be previewed locally in `FRAPPE_MODE=demo`. That mode uses in-memory sample data and is clearly labeled in the UI. To demonstrate the assignment's system-of-record requirement, install the Frappe extension, configure the API user and start FastAPI with `FRAPPE_MODE=frappe`. Do not describe a preview-mode test as proof of Frappe persistence.
