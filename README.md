CampusCare — Campus IT Helpdesk
A campus IT support platform developed for the IIT Bombay Application Software Centre Software Developer Intern assignment.
CampusCare allows students and staff to report software, hardware, network and account-access issues. Support staff can review tickets, investigate reported problems, update ticket statuses and record resolution notes with a persistent activity history.
> **Important:** CampusCare supports two operating modes:
> - `demo` mode uses local in-memory sample tickets for preview and testing.
> - `frappe` mode connects the application to a real Frappe Helpdesk instance through the Python API.
>
> Demo mode is for preview only. Use `frappe` mode to verify actual ticket persistence.
---
1. Project Features
React Frontend
Modern, responsive campus helpdesk dashboard.
Ticket overview and statistics.
Ticket queue with search and filters.
Category-wise ticket distribution.
Recent activity feed.
Create-ticket form.
Ticket details and history view.
Keyboard-accessible interactions and dialog handling.
Python Backend
FastAPI-based REST API.
Required-field and email validation.
Category-to-ticket-type mapping.
Ticket status transition validation.
Resolution-note validation.
API response formatting.
Interactive Swagger documentation.
Frappe Helpdesk Integration
Frappe Helpdesk is the system of record.
Custom `In Progress` ticket status.
Custom `Campus Ticket Event` DocType for audit history.
Additional campus category and resolution-note fields on `HD Ticket`.
Authenticated server-to-server API communication.
Reliable Ticket History
The Frappe extension updates the ticket status and records the corresponding history event within the same request transaction. This helps prevent the ticket status and audit history from becoming inconsistent if a write fails.
Testing and Sample Data
Demo sample tickets.
API-based sample-data loader for Frappe.
Backend workflow tests.
Manual verification of ticket creation and status transitions.
---
2. System Architecture
```text
┌─────────────────────────────────────┐
│          React Frontend             │
│                                     │
│ Dashboard · Tickets · Search        │
│ Create Ticket · Ticket History      │
└──────────────────┬──────────────────┘
                   │
                   │ /api/v1/*
                   ▼
┌─────────────────────────────────────┐
│          Python FastAPI             │
│                                     │
│ Validation · Category Mapping       │
│ Status Rules · API Responses         │
│ Swagger Documentation               │
└──────────────────┬──────────────────┘
                   │
                   │ Authenticated API
                   ▼
┌─────────────────────────────────────┐
│          Frappe Helpdesk            │
│                                     │
│ HD Ticket                           │
│ HD Ticket Status                    │
│ Campus Ticket Event                 │
└─────────────────────────────────────┘
```
The React application communicates only with the Python API. It never receives Frappe API credentials and never calls Frappe directly.
In live mode, FastAPI communicates with the private methods exposed by `campus_helpdesk_ext`.
---
3. Technology Stack
Layer	Technology
Frontend	React 18, JavaScript, Vite
UI icons	Lucide React
Styling	CSS
Backend	Python, FastAPI
Data validation	Pydantic
HTTP communication	HTTPX
System of record	Frappe Framework
Ticket management	Frappe Helpdesk
Audit history	Custom Frappe DocType
Testing	pytest
Development tools	VS Code, npm, Git
---
4. Ticket Workflow
CampusCare implements the following ticket lifecycle:
Current Status	Allowed Next Status	Rule
Open	In Progress	Support team starts investigation
In Progress	Resolved	A non-blank resolution note is mandatory
Resolved	None	Resolved tickets are final in this workflow
Both FastAPI and the Frappe extension validate status transitions.
Invalid transitions are rejected without updating the ticket or adding a history event.
Category-to-Ticket-Type Mapping
CampusCare Category	Frappe Helpdesk Ticket Type
Software	Bug

Hardware	Incident
Network	Incident
Account & Access	Question
Other	Question
Frappe Helpdesk provides the ticket types used in this mapping by default. The mapping can be changed in the backend configuration if required by another Helpdesk site.
---
5. Development Environment and Verified Versions
The project uses Windows for the React frontend and Python API development, with Ubuntu/WSL for the Frappe Bench installation.
Verified Software Versions
Component	Tested Version / Commit
Frappe Framework	16.69.1, `version-16`, commit `2ac00f5`
Frappe Helpdesk	16.4.0, `version-16`, commit `251c77e`
CampusCare Extension	1.0.0, locally installed, unversioned
Telephony	0.0.1, `develop`, commit `ce3eed5`
Python — Windows API environment	3.12.10
Python — Ubuntu/WSL Bench environment	3.14.11
Node.js — Ubuntu/WSL environment	24.24.0
npm — Ubuntu/WSL environment	11.21.3
frappe-bench CLI	5.32.0
Note: Python versions are listed separately because the Windows API environment and Ubuntu/WSL Frappe Bench environment use different Python installations. Verify the Windows Node.js version separately if the frontend is built using Windows Node.js.
The CampusCare extension is locally installed and does not currently have a recorded Git commit ID. No commit ID has been invented for it.
Frappe Bench Information
The configured bench directory is:
```text
~/frappe/campuscare-bench
```
The configured site is:
```text
campuscare.localhost
```
The installed applications include:
```text
frappe
telephony
helpdesk
campus_helpdesk_ext
```
To inspect versions again:
```bash
cd ~/frappe/campuscare-bench
bench version
bench --site campuscare.localhost list-apps
```
---
6. Local Development Ports
The configured local services use these ports:
Service	Port
Frappe Bench	8000
CampusCare FastAPI	8002
React Vite development server	5173 by default
Vite may automatically select another available port if 5173 is occupied. In the development environment used during testing, the frontend started on port 5175.
Important frontend configuration: The FastAPI service in the current Windows setup runs on port `8002`. The `/api` proxy in `frontend/vite.config.js` must therefore target:
```javascript
target: 'http://127.0.0.1:8002'
```
If the API is instead started on port 8001, the proxy target must be 8001. Keep these two port settings consistent and restart Vite after changing the proxy.
---
7. Run the Local Preview
Prerequisites
Python 3.11 or newer.
Node.js 20 or newer.
npm.
Git.
VS Code or another code editor.
A. Start the Python API
Open a PowerShell terminal from the project folder:
```powershell
cd backend
```
Create the virtual environment:
```powershell
python -m venv .venv
```
Activate it:
```powershell
.\.venv\Scripts\Activate.ps1
```
Install the backend dependencies:
```powershell
python -m pip install -r requirements.txt
```
Create the local environment file only if it does not already exist:
```powershell
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
}
```
For an isolated local preview, set `FRAPPE_MODE=demo` in `backend/.env`. Demo mode uses in-memory sample tickets and does not persist tickets to Frappe.
For the assignment demonstration and real ticket persistence, configure `FRAPPE_MODE=frappe` and provide the Frappe site URL, site name, API key and API secret in `backend/.env`. Keep these credentials private.
Start the FastAPI server:
```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8002
```
The API should be available at:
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
B. Start the React Frontend
Open a second PowerShell terminal:
```powershell
cd frontend
```
Install frontend dependencies:
```powershell
npm install
```
Start the Vite development server:
```powershell
npm run dev
```
Open the URL printed in the terminal. The default is:
```text
http://localhost:5173
```
If that port is occupied, use the alternative URL printed by Vite.
The Vite proxy must point to the same FastAPI port used above.
C. Create a Production Build
From the frontend folder:
```powershell
npm run build
```
To preview the production build:
```powershell
npm run preview
```
---
8. Connect to a Real Frappe Helpdesk Site
For real ticket persistence, configure the backend to use the Frappe site.
A. Install the CampusCare Extension
The configured development environment already has `campus_helpdesk_ext` installed on `campuscare.localhost`.
For a fresh environment, the Frappe Framework and Frappe Helpdesk must be installed on the target bench first.
From Ubuntu/WSL, create a temporary working copy of the extension:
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
Replace `/path/to/campuscare-helpdesk` with the actual Linux/WSL project location.
The local `file://` flow registers the app with Bench before installation. Do not copy the app directly into the Bench `apps/` directory without registering it.
B. What the Extension Creates
The CampusCare extension adds:
In Progress status: Added to `HD Ticket Status` with category `Open`, so investigation time continues to count as open work for SLA purposes.
Campus category field: Adds `campus_category` to `HD Ticket`.
Resolution note field: Adds `campus_resolution_note` to `HD Ticket` at permission level 8.
Audit history DocType: Creates `Campus Ticket Event` for ticket creation and status-change history.
The setup hook checks whether the required fields and status already exist before creating them.
C. Create a Dedicated Frappe API User
Create a dedicated integration user in Frappe.
Assign the Agent role.
Ensure the user has an active `HD Agent` record.
Open the user's API Access section.
Generate an API Key and API Secret.
Keep both credentials private.
The extension restricts its private methods to an Administrator or an active Helpdesk agent.
Do not expose these methods as guest endpoints.
Frappe token authentication uses:
```text
Authorization: token api_key:api_secret
```
For remote deployments, use HTTPS.
D. Configure the FastAPI Environment
Open:
```text
backend/.env
```
Configure the following variables using your own private credentials:
```dotenv
FRAPPE_MODE=frappe
FRAPPE_BASE_URL=http://127.0.0.1:8000
FRAPPE_SITE_NAME=campuscare.localhost
FRAPPE_API_KEY=your_api_key
FRAPPE_API_SECRET=your_api_secret
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:5175,http://127.0.0.1:5175
CATEGORY_TO_TICKET_TYPE={"Software":"Bug","Hardware":"Incident","Network":"Incident","Account & Access":"Question","Other":"Question"}
```
These are example configuration values for the local setup. Never put actual API credentials in the README, frontend code, screenshots or GitHub repository.
Restart FastAPI after changing environment variables.
When the authenticated health check succeeds, the React dashboard should display:
```text
Frappe connected
```
---
9. Load Sample Tickets into Frappe
Make sure FastAPI is running with:
```dotenv
FRAPPE_MODE=frappe
```
From the project root, execute:
```powershell
python scripts/load_sample_data.py --api-url http://127.0.0.1:8002
```
The sample loader creates fictional tickets through the FastAPI endpoint instead of writing directly to Frappe.
It skips a sample title that is already present in the ticket list, allowing the sample loader to be run again without duplicating the same sample set.
---
10. Testing and Verification
A. Backend Automated Tests
The backend test suite uses demo mode for isolated workflow testing.
From PowerShell:
```powershell
cd backend
$env:FRAPPE_MODE = "demo"
python -m pytest -q
Remove-Item Env:FRAPPE_MODE
```
The environment variable override is temporary and does not replace the Frappe configuration saved in `.env`.
The test suite completed with:
```text
9 passed
```
B. Frontend Production Build
From the frontend folder:
```powershell
npm run build
```
The production build completed successfully.
C. Manual Verification Checklist
Use this checklist when running the application in real Frappe mode:
[ ] Start Frappe Helpdesk, FastAPI and the React application.
[ ] Confirm that the dashboard displays `Frappe connected`.
[ ] Create a ticket with title, description, category and valid requester email.
[ ] Confirm that the API returns status `Open`.
[ ] Open the ticket in Frappe Desk and verify its subject, requester, ticket type, campus category and status.
[ ] Browse the queue in newest-first order.
[ ] Filter tickets by status.
[ ] Filter tickets by category.
[ ] Open a ticket and inspect its details and history.
[ ] Move an Open ticket to In Progress.
[ ] Verify that one corresponding `Campus Ticket Event` record was added.
[ ] Resolve an In Progress ticket with a meaningful resolution note.
[ ] Verify that the resolution note is saved.
[ ] Confirm that ticket history displays creation and status-change events.
[ ] Attempt an invalid Open → Resolved transition and confirm that it is rejected.
[ ] Attempt to resolve an In Progress ticket using a blank resolution note and confirm that it is rejected.
[ ] Verify that rejected transitions do not change the ticket status or create history events.
D. Negative API Tests
Interactive API documentation:
```text
http://127.0.0.1:8002/docs
```
Replace `<ticket-id>` with an existing ticket ID.
Invalid transition: Open → Resolved
```bash
curl -i -X POST "http://127.0.0.1:8002/api/v1/tickets/<ticket-id>/transition" \
  -H "Content-Type: application/json" \
  -d '{"target_status":"Resolved","resolution_note":"This must not be accepted."}'
```
Blank resolution note:
The ticket must currently be In Progress.
```bash
curl -i -X POST "http://127.0.0.1:8002/api/v1/tickets/<ticket-id>/transition" \
  -H "Content-Type: application/json" \
  -d '{"target_status":"Resolved","resolution_note":"   "}'
```
Both requests should return:
```text
422 Unprocessable Entity
```
After each rejected request, verify that neither the ticket status nor the event history has changed.
E. Integration Checks Performed During Development
The following integration checks were successfully performed against the configured Frappe instance:
FastAPI health check returned a connected Frappe status.
A new ticket was created through CampusCare and retrieved from Frappe Helpdesk.
Open → In Progress transition succeeded.
An attempt to resolve with a blank resolution note was rejected with HTTP 422.
The ticket remained In Progress after the rejected request.
A valid resolution note allowed the ticket to move to Resolved.
The ticket history showed the corresponding recorded events.
The automated backend test suite also passed with 9 tests in demo test mode.
---
11. How Ticket Status and History Stay Consistent
The browser communicates only with FastAPI.
For a status transition:
FastAPI validates the requested transition.
FastAPI calls `campus_helpdesk_ext.api.transition_ticket`.
The Frappe method reloads the current `HD Ticket`.
The Frappe method validates the allowed transition again.
The ticket status is updated.
A matching `Campus Ticket Event` is inserted in the same request transaction.
Frappe commits the transaction when the request succeeds.
If a write raises an exception, the request transaction is rolled back.
This avoids a two-request approach in which the ticket status could be updated successfully while its separate history write fails.
---
12. Security and Project Scope
Security
Frappe API credentials are stored only in the Python backend environment.
The React frontend never receives Frappe credentials.
CORS is restricted to configured frontend origins.
Required fields and email addresses are validated in the backend.
Status transitions and resolution notes are validated.
Frappe extension methods are authenticated and not guest-accessible.
The local `backend/.env` file must not be committed to GitHub.
Out of Scope
The following items were not implemented because they were outside the assignment scope:
User login and authentication for students.
Email notifications.
SLA configuration.
Public cloud deployment.
A separate PostgreSQL database.
Frappe Helpdesk remains the system of record for ticket data and history.
---
13. AI Usage
AI was used as a supporting tool for selected programming suggestions, troubleshooting guidance, technical explanations and documentation improvements.
The implementation decisions, development environment configuration, Frappe integration, testing and verification were reviewed and carried out as part of the project work.
A detailed record of the two AI-assisted tasks, representative prompts, accepted suggestions, changed or rejected approaches and verification is available in:
```text
AI_USAGE.md
```
---
14. Demo Outline
The demonstration covers:
Project architecture and technology stack.
Dashboard and ticket creation.
Ticket status transitions and resolution notes.
Frappe persistence and history verification.
Python API and backend validation.
AI usage and implementation decisions.
Questions and discussion.
See `docs/DEMO_SCRIPT.md` for the timed demonstration plan and speaking notes.
---
15. Repository Structure
```text
campuscare-helpdesk/
│
├── backend/
│   ├── app/
│   ├── tests/
│   ├── requirements.txt
│   ├── .env.example
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vite.config.js
│   └── ...
│
├── frappe_extension/
│   └── campus_helpdesk_ext/
│
├── docs/
│   ├── STEP_BY_STEP_GUIDE.md
│   └── DEMO_SCRIPT.md
│
├── scripts/
│   └── load_sample_data.py
│
├── AI_USAGE.md
├── README.md
└── .gitignore
```
---
16. Publish the Project on GitHub
Before pushing the project, verify that private credentials are not staged.
From the project root in PowerShell:
```powershell
git status --short
```
Check that the local backend environment file is ignored:
```powershell
git check-ignore -v backend/.env
```
Review the files before staging:
```powershell
git add .
git status --short
```
Make sure `backend/.env` and any other private credential files are not staged.
Then create a commit:
```powershell
git commit -m "Build CampusCare campus helpdesk assignment"
```
Set the branch name:
```powershell
git branch -M main
```
Add your GitHub repository as the remote if one is not already configured:
```powershell
git remote add origin https://github.com/<your-username>/campuscare-helpdesk.git
```
If `origin` already exists, update its URL instead:
```powershell
git remote set-url origin https://github.com/<your-username>/campuscare-helpdesk.git
```
Push the project:
```powershell
git push -u origin main
```
Submit the single GitHub repository URL requested by the assignment. If the repository is private, grant the reviewers access.
Security reminder: Never publish API keys or secrets. Rotate credentials that have previously been exposed before submitting the repository.
---
17. Conclusion
CampusCare demonstrates a full-stack campus IT helpdesk application using React, Python FastAPI and Frappe Helpdesk.
The project covers ticket creation, backend validation, category mapping, controlled status transitions, resolution notes and persistent ticket history. It also demonstrates integration between a modern frontend, a Python API and an established helpdesk platform.
The development process provided practical experience in application architecture, API integration, Frappe customization, environment configuration, debugging and software testing.