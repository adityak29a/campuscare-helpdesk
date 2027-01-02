# CampusCare — Campus IT Helpdesk

CampusCare is a campus IT support application developed for the IIT Bombay Application Software Centre Software Developer Intern assignment. It provides a central interface for submitting campus IT support requests and for support staff to review, investigate, update, and resolve tickets.

The application has two operating modes:

- **`demo`** — uses local in-memory sample tickets for preview and isolated testing. Tickets created in this mode are not persisted to Frappe.
- **`frappe`** — connects the FastAPI backend to a Frappe Helpdesk site. Frappe is the system of record for tickets and their history.

For a real persistence demonstration, use `frappe` mode and verify the records in Frappe Helpdesk.

## 1. Project Features

### React frontend

- Dashboard with ticket statistics and recent activity.
- Ticket queue with search and filters.
- Category-wise ticket distribution.
- Create-ticket form.
- Ticket details and activity history.
- Responsive interface and keyboard-accessible interactions.

### Python backend

- FastAPI REST API.
- Required-field and requester-email validation.
- Campus category-to-Frappe ticket-type mapping.
- Ticket status-transition validation.
- Non-blank resolution-note validation.
- Interactive Swagger API documentation.

### Frappe Helpdesk integration

- Frappe Helpdesk stores the tickets and history.
- Custom `In Progress` ticket status.
- Custom `Campus Ticket Event` DocType for audit history.
- Additional campus-category and resolution-note fields on `HD Ticket`.
- Authenticated server-to-server API communication. Frappe API credentials remain in the backend environment and are not sent to the React frontend.

### Ticket history consistency

The Frappe extension updates a ticket and inserts the corresponding history event in the same request transaction. If the request fails, Frappe rolls back the transaction so the ticket update and its event do not become inconsistent.

## 2. Application Screenshots

The `docs/screenshots/` folder contains the full set of application screenshots, including ticket creation, ticket states, validation, Frappe persistence, and API documentation.

### Dashboard

![CampusCare dashboard](docs/screenshots/dashboard.png)

### Create a ticket

![Create ticket form](docs/screenshots/create-ticket-form.png)

### Ticket queue

![Ticket queue](docs/screenshots/ticket-queue-current.png)

### Resolution workflow

![Ticket resolution workflow](docs/screenshots/resolution-workflow.png)

### Frappe Helpdesk persistence

![Frappe Helpdesk ticket list](docs/screenshots/frappe-ticket-list.png)

### API documentation

![FastAPI API documentation](docs/screenshots/api-reference-full.png)

> Before making screenshots public, confirm that they contain only fictional/test requester details and do not expose API keys, API secrets, passwords, or other private information.

## 3. System Architecture

```text
┌─────────────────────────────────────┐
│            React Frontend           │
│  Dashboard · Tickets · Search       │
│  Create Ticket · Ticket History     │
└──────────────────┬──────────────────┘
                   │ /api/v1/*
                   ▼
┌─────────────────────────────────────┐
│            Python FastAPI           │
│  Validation · Category Mapping      │
│  Status Rules · API Responses       │
│  Swagger Documentation              │
└──────────────────┬──────────────────┘
                   │ Authenticated API
                   ▼
┌─────────────────────────────────────┐
│             Frappe Helpdesk         │
│  HD Ticket · HD Ticket Status       │
│  Campus Ticket Event                │
└─────────────────────────────────────┘
```

The React application communicates with FastAPI only. It does not call Frappe directly and does not receive Frappe API credentials. In `frappe` mode, FastAPI calls the private methods exposed by `campus_helpdesk_ext`.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, JavaScript, Vite |
| UI icons | Lucide React |
| Styling | CSS |
| Backend | Python, FastAPI |
| Data validation | Pydantic |
| HTTP communication | HTTPX |
| System of record | Frappe Framework |
| Ticket management | Frappe Helpdesk |
| Audit history | Custom Frappe DocType |
| Testing | pytest |
| Development tools | VS Code, npm, Git |

## 5. Ticket Workflow

CampusCare implements this ticket lifecycle:

| Current status | Allowed next status | Rule |
|---|---|---|
| Open | In Progress | Support staff begin investigating the issue. |
| In Progress | Resolved | A non-blank resolution note is required. |
| Resolved | None | Resolved tickets are final in this workflow. |

FastAPI and the Frappe extension both validate status transitions. Invalid transitions are rejected without changing the ticket or adding a history event.

### Campus category mapping

| CampusCare category | Frappe Helpdesk ticket type |
|---|---|
| Software | Bug |
| Hardware | Incident |
| Network | Incident |
| Account & Access | Question |
| Other | Question |

The mapping is configurable through `CATEGORY_TO_TICKET_TYPE` in the backend environment.

## 6. Development Environment and Verified Versions

The development setup uses Windows for the React frontend and FastAPI backend, and Ubuntu/WSL for Frappe Bench.

| Component | Version recorded during development |
|---|---|
| Frappe Framework | 16.69.1 (`version-16`, commit `2ac00f5`) |
| Frappe Helpdesk | 16.4.0 (`version-16`, commit `251c77e`) |
| CampusCare extension | 1.0.0, locally installed; no Git commit recorded |
| Telephony | 0.0.1 (`develop`, commit `ce3eed5`) |
| Python — Windows API environment | 3.12.10 |
| Python — Ubuntu/WSL Bench environment | 3.14.11 |
| Node.js — Ubuntu/WSL environment | 24.24.0 |
| npm — Ubuntu/WSL environment | 11.21.3 |
| frappe-bench CLI | 5.32.0 |

These are the versions recorded in the development environment, not a claim that they are the latest available versions. The Windows API and Ubuntu/WSL Bench use separate Python installations.

### Frappe Bench details

- Bench directory: `~/frappe/campuscare-bench`
- Site name: `campuscare.localhost`
- Installed apps: `frappe`, `telephony`, `helpdesk`, and `campus_helpdesk_ext`

To inspect the installed versions again, run these commands in Ubuntu/WSL:

```bash
cd ~/frappe/campuscare-bench
bench version
bench --site campuscare.localhost list-apps
```

## 7. Local Development Ports

| Service | Port / URL |
|---|---|
| Frappe Bench | Port `8000`; site URL `http://campuscare.localhost:8000` |
| CampusCare FastAPI | Port `8002`; API URL `http://127.0.0.1:8002` |
| React Vite development server | Port `5173` by default; use the URL printed by Vite if it selects another port. |

**Important Frappe URL distinction:** Open the Frappe site in a browser using `http://campuscare.localhost:8000`. In this local Windows/WSL setup, FastAPI can connect to `http://127.0.0.1:8000` because the backend also sends `FRAPPE_SITE_NAME` as the HTTP `Host` header. Opening the IP address directly in the browser can show a Frappe “Not Found” page because Frappe selects the site by hostname.

The Vite proxy in `frontend/vite.config.js` should target the FastAPI port:

```javascript
target: 'http://127.0.0.1:8002'
```

Keep the proxy target consistent with the port used to start FastAPI.

## 8. Run the Application Locally

### Prerequisites

- Windows 10/11 with Ubuntu/WSL configured for the Frappe Bench environment.
- Python 3.11 or newer for the FastAPI backend (the recorded Windows environment used Python 3.12.10).
- Node.js 20 or newer and npm.
- Git.
- Frappe Framework and Frappe Helpdesk installed in the WSL Bench if using `frappe` mode.

You can run the frontend and API in `demo` mode without starting Frappe. For real ticket persistence, start Frappe and configure the backend for `frappe` mode.

### A. Start Frappe Helpdesk (Ubuntu/WSL — required for `frappe` mode)

Open Ubuntu from the Windows Start menu, or open PowerShell and run `wsl`. Then run these commands in the Ubuntu terminal:

```bash
cd ~/frappe/campuscare-bench
bench start
```

Keep this terminal open while using the application. The Frappe site should be available at:

```text
http://campuscare.localhost:8000
```

### B. Start the FastAPI backend (Windows PowerShell)

Open a PowerShell terminal in the project root and run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `backend/.env` from the example only if it does not already exist:

```powershell
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
}
```

For an isolated preview, set `FRAPPE_MODE=demo` in `backend/.env`. For real Frappe persistence, use the configuration described in Section 9 below.

Start the API:

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8002
```

API base URL:

```text
http://127.0.0.1:8002
```

Interactive API documentation:

```text
http://127.0.0.1:8002/docs
```

Health endpoint:

```text
http://127.0.0.1:8002/api/v1/health
```

Keep this PowerShell terminal open.

### C. Start the React frontend (a second PowerShell terminal)

From the project root in a second PowerShell terminal, run:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite. It is usually `http://localhost:5173`. If that port is already in use, Vite may select another port; use the URL shown in the terminal.

### D. Create a production build

From the `frontend` folder:

```powershell
npm run build
```

To serve the production build locally:

```powershell
npm run preview
```

## 9. Connect to a Real Frappe Helpdesk Site

The configured development environment already has `campus_helpdesk_ext` installed on `campuscare.localhost`. For a fresh environment, install Frappe Framework and Frappe Helpdesk on the target Bench before installing the CampusCare extension.

### A. Install the CampusCare extension in a fresh Bench

From Ubuntu/WSL, copy the extension folder from the project checkout into a temporary location. Replace `/path/to/campuscare-helpdesk` with the actual Linux/WSL path to your project:

```bash
cp -r /path/to/campuscare-helpdesk/frappe_extension/campus_helpdesk_ext /tmp/campus_helpdesk_ext
cd /tmp/campus_helpdesk_ext
git init
git config user.name "CampusCare Developer"
git config user.email "campuscare@example.local"
git add .
git commit -m "Prepare CampusCare Frappe extension"
```

Register and install the extension:

```bash
cd ~/frappe/campuscare-bench
bench get-app file:///tmp/campus_helpdesk_ext
bench --site campuscare.localhost install-app campus_helpdesk_ext
bench --site campuscare.localhost migrate
bench --site campuscare.localhost clear-cache
```

The local `file://` flow registers the app with Bench before installation. Do not simply copy the extension into the Bench `apps/` directory without registering it.

### B. What the extension adds

The CampusCare extension adds:

1. **In Progress status:** Adds `In Progress` to `HD Ticket Status` with category `Open`, so the SLA clock remains in the Open category while support staff investigate.
2. **Campus category field:** Adds `campus_category` to `HD Ticket`.
3. **Resolution note field:** Adds `campus_resolution_note` to `HD Ticket` at permission level 8.
4. **Audit history DocType:** Creates `Campus Ticket Event` for ticket-creation and status-change history.

The setup hook checks whether the required fields and status already exist before creating them.

### C. Create a dedicated Frappe API user

1. Create a dedicated integration user in Frappe.
2. Assign the Helpdesk Agent role and ensure the user has an active `HD Agent` record.
3. Open the user's API Access section.
4. Generate an API Key and API Secret.
5. Keep both credentials private.

The extension restricts its private methods to the Administrator or a Helpdesk agent identity. Do not expose these methods as guest endpoints.

Frappe token authentication uses this header format:

```text
Authorization: token <api_key>:<api_secret>
```

Use HTTPS for remote deployments.

### D. Configure the FastAPI environment

Edit `backend/.env` and set the following values for the local WSL site. Replace the API key and secret placeholders with your own credentials:

```dotenv
FRAPPE_MODE=frappe
FRAPPE_BASE_URL=http://127.0.0.1:8000
FRAPPE_SITE_NAME=campuscare.localhost
FRAPPE_API_KEY=your_api_key
FRAPPE_API_SECRET=your_api_secret
FRAPPE_TIMEOUT_SECONDS=15
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:5175,http://127.0.0.1:5175
CATEGORY_TO_TICKET_TYPE={"Software":"Bug","Hardware":"Incident","Network":"Incident","Account & Access":"Question","Other":"Question"}
```

`FRAPPE_BASE_URL` is the address FastAPI connects to. `FRAPPE_SITE_NAME` is sent as the HTTP `Host` header so Frappe selects the `campuscare.localhost` site. These values are for the local WSL setup; change them for another Frappe host/site.

Never put real API credentials in the README, frontend code, screenshots, `.env.example`, or GitHub repository. Restart FastAPI after changing environment variables.

When the authenticated health check succeeds, the CampusCare dashboard should show `Frappe connected`.

## 10. Load Sample Tickets into Frappe

Only run the sample loader when FastAPI is configured with `FRAPPE_MODE=frappe` and you intend to create the fictional sample tickets in the Frappe site.

From the project root, run:

```powershell
python scripts/load_sample_data.py --api-url http://127.0.0.1:8002
```

The loader creates fictional tickets through the FastAPI API rather than writing directly to Frappe. It checks for an existing sample title before creating a ticket, so repeated runs skip titles that are already present.

## 11. Testing and Verification

### A. Backend automated tests

The backend test suite uses demo mode for isolated workflow testing. From PowerShell:

```powershell
cd backend
$env:FRAPPE_MODE = "demo"
python -m pytest -q
Remove-Item Env:FRAPPE_MODE -ErrorAction SilentlyContinue
```

The recorded test run during development completed with **9 passed**. The environment-variable override is temporary and does not replace the value saved in `backend/.env`.

### B. Frontend production build

From the `frontend` folder:

```powershell
npm run build
```

The production build completed successfully during development.

### C. Manual integration checklist

Use this checklist when running in real Frappe mode:

- [ ] Start Frappe Helpdesk, FastAPI, and the React frontend.
- [ ] Confirm that the dashboard displays `Frappe connected`.
- [ ] Create a ticket with a title, description, category, and valid requester email.
- [ ] Confirm that the new ticket has status `Open`.
- [ ] Open the ticket in Frappe Helpdesk and verify its subject, requester, ticket type, campus category, and status.
- [ ] Browse the ticket queue and test status/category filters.
- [ ] Open a ticket and inspect its details and history.
- [ ] Move an Open ticket to In Progress.
- [ ] Verify that a corresponding `Campus Ticket Event` record was added.
- [ ] Resolve an In Progress ticket with a meaningful resolution note.
- [ ] Verify that the resolution note is saved and the ticket history shows the change.
- [ ] Attempt an invalid Open → Resolved transition and confirm that it is rejected.
- [ ] Attempt to resolve an In Progress ticket with a blank resolution note and confirm that it is rejected.
- [ ] Verify that rejected transitions do not change the ticket status or create history events.

### D. Negative API tests

Interactive API documentation is available at `http://127.0.0.1:8002/docs`. Replace `<ticket-id>` with the ID of an existing ticket. The following examples use Bash syntax (Ubuntu/WSL or Git Bash); on Windows, the same requests can be sent through the Swagger page's **Try it out** controls.

**Invalid transition: Open → Resolved**

```bash
curl -i -X POST "http://127.0.0.1:8002/api/v1/tickets/<ticket-id>/transition" \
  -H "Content-Type: application/json" \
  -d '{"target_status":"Resolved","resolution_note":"This must not be accepted."}'
```

**Blank resolution note** (the ticket must currently be In Progress):

```bash
curl -i -X POST "http://127.0.0.1:8002/api/v1/tickets/<ticket-id>/transition" \
  -H "Content-Type: application/json" \
  -d '{"target_status":"Resolved","resolution_note":"   "}'
```

Both requests should be rejected with HTTP `422 Unprocessable Entity`. After each request, verify that neither the ticket status nor its event history has changed.

### E. Integration checks recorded during development

The following checks were performed against the configured Frappe instance:

- FastAPI health check returned a connected Frappe status.
- A ticket created through CampusCare appeared in Frappe Helpdesk.
- Open → In Progress transition succeeded.
- A blank resolution note was rejected with HTTP 422, and the ticket remained In Progress.
- A valid resolution note allowed the ticket to move to Resolved.
- The ticket history showed the corresponding events.
- The automated backend test suite completed with 9 tests passing in demo mode.

## 12. How Ticket Status and History Stay Consistent

For a status transition:

1. FastAPI validates the requested transition.
2. FastAPI calls `campus_helpdesk_ext.api.transition_ticket`.
3. The Frappe method reloads the current `HD Ticket`.
4. The Frappe method validates the transition again.
5. The ticket status is updated.
6. A matching `Campus Ticket Event` is inserted in the same Frappe request transaction.
7. Frappe commits the transaction when the request succeeds. If a write raises an exception, the request transaction is rolled back.

This avoids separate status and history writes that could leave the ticket updated without its corresponding event.

## 13. Security and Project Scope

### Security

- Frappe API credentials are stored only in the Python backend environment.
- The React frontend never receives Frappe credentials.
- CORS origins are configurable through `CORS_ORIGINS`.
- Required fields, requester email, status transitions, and resolution notes are validated by the backend.
- Frappe extension methods require an authenticated permitted user and are not guest-accessible.
- The local `backend/.env` file must not be committed to GitHub.
- Rotate any API credentials that may have been exposed previously.

### Out of scope

The following items are not implemented in this assignment version:

- Student-facing user login and authentication.
- Email notifications.
- SLA configuration and policy setup.
- Public cloud deployment.
- A separate PostgreSQL database.

Frappe Helpdesk remains the system of record for ticket data and history.

## 14. AI Usage

AI was used as a supporting tool for selected programming suggestions, troubleshooting guidance, technical explanations, and documentation improvements. Implementation decisions and the resulting application were reviewed and tested during development.

See [`AI_USAGE.md`](AI_USAGE.md) for representative prompts, accepted suggestions, changes or rejected approaches, and verification notes.

## 15. Demo Outline

The demonstration covers:

1. Project architecture and technology stack.
2. Dashboard and ticket creation.
3. Ticket status transitions and resolution notes.
4. Frappe persistence and history verification.
5. FastAPI endpoints and backend validation.
6. AI usage and implementation decisions.

See [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) for the demonstration plan and speaking notes.

## 16. Repository Structure

```text
campuscare-helpdesk/
├── backend/
│   ├── app/
│   ├── tests/
│   ├── requirements.txt
│   ├── .env.example
│   └── ...
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vite.config.js
│   └── ...
├── frappe_extension/
│   └── campus_helpdesk_ext/
├── docs/
│   ├── architecture.mmd
│   ├── DEMO_SCRIPT.md
│   ├── STEP_BY_STEP_GUIDE.md
│   └── screenshots/
├── scripts/
│   └── load_sample_data.py
├── AI_USAGE.md
├── README.md
└── .gitignore
```
## 🌐 Live Deployment

**CampusCare – IIT Bombay Campus Helpdesk**

- 🌍 Live Website: https://campuscare-web-wptv.onrender.com
- ⚙️ Backend API: https://campuscare-helpdesk-1.onrender.com
- 📚 API Documentation: https://campuscare-helpdesk-1.onrender.com/docs

Deployment: Render
Frontend: React + Vite
Backend: FastAPI
## Conclusion

CampusCare demonstrates a full-stack campus IT helpdesk application using React, Python FastAPI, and Frappe Helpdesk. It covers ticket creation, backend validation, category mapping, controlled status transitions, resolution notes, and persistent ticket history. The project also demonstrates integration between a modern frontend, a Python API, and an established helpdesk platform.
.
