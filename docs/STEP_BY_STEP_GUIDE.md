# CampusCare â€” Step-by-step build, setup and verification guide

This guide is written for a Windows laptop. It uses Ubuntu in WSL 2 for Frappe because Frappe's supported development environment is Linux/macOS; Windows users are directed to Ubuntu in WSL. Run the sections in order and do not move to live integration until the local preview works.

## The final system and its ports

```text
Browser (React + Vite)  http://localhost:5173
          |
          | /api/v1/* â€” only the Python API
          v
FastAPI                  http://127.0.0.1:8001
          |
          | authenticated server-to-server requests
          v
Frappe Helpdesk          http://helpdesk.test:8000
          |
          +-- HD Ticket
          +-- HD Ticket Status
          +-- Campus Ticket Event (CampusCare audit history)
```

**Important port rule:** Frappe Bench normally uses port `8000`. CampusCare's FastAPI service uses `8001`, and Vite proxies to `8001`. Do not change FastAPI back to `8000` while the Frappe Bench server is running.

## Step 1 â€” Download and extract the project

1. Download `CampusCare_Project.zip`.
2. Extract it. The project folder should be named `campuscare-helpdesk`.
3. Confirm that the folder contains `backend`, `frontend`, `frappe_extension`, `scripts`, `docs`, `README.md`, and `AI_USAGE.md`.
4. Do not put passwords, API keys, or API secrets in any source file.

For WSL, copy the extracted project from your Windows Downloads folder into the Linux home directory. Replace `<WINDOWS_USERNAME>` with your Windows user-folder name:

```bash
mkdir -p ~/projects
cp -r /mnt/c/Users/<WINDOWS_USERNAME>/Downloads/campuscare-helpdesk ~/projects/
cd ~/projects/campuscare-helpdesk
```

If the project is in another Windows folder, update the `/mnt/c/...` path accordingly. Keeping the working project under `~/projects` avoids many slow file operations on the Windows-mounted drive.

## Step 2 â€” Install and run the local preview first

Do this before installing Frappe. It proves that the React app and Python API work independently.

### Terminal A â€” Python API

Open Ubuntu/WSL and run:

```bash
cd ~/projects/campuscare-helpdesk/backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

Open `backend/.env` and keep:

```dotenv
FRAPPE_MODE=demo
```

Start the API:

```bash
uvicorn app.main:app --reload --port 8001
```

Keep this terminal open. Verify these URLs in your browser:

- API health: `http://localhost:8001/api/v1/health`
- Swagger API page: `http://localhost:8001/docs`

The health response should show `mode: demo` and `status: preview`. In demo mode the tickets are in memory; restarting FastAPI resets the preview data. This is not proof of Frappe persistence.

### Terminal B â€” React frontend

Open a second Ubuntu/WSL terminal:

```bash
cd ~/projects/campuscare-helpdesk/frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome. You should see the CampusCare dashboard and a **Preview mode** indicator.

### Local preview checklist

- [ ] Dashboard cards and sample tickets load.
- [ ] Search for a word such as `Wi-Fi`.
- [ ] Open **All tickets** and filter by status.
- [ ] Filter by category.
- [ ] Open a ticket and inspect its history.
- [ ] Create a ticket with title, description, category and valid email.
- [ ] Move an Open ticket to In Progress.
- [ ] Resolve it with a meaningful note.
- [ ] Try to resolve an Open ticket directly; it must be rejected.
- [ ] Try to resolve an In Progress ticket with only spaces as the note; it must be rejected.

If the UI cannot reach the API, check that Terminal A is still running on `8001`, and that `frontend/vite.config.js` has the proxy target `http://127.0.0.1:8001`.

## Step 3 â€” Prepare Ubuntu/WSL for Frappe Helpdesk

Frappe's official installation guide supports Debian/Ubuntu and macOS. On Windows it recommends Ubuntu under WSL. The current guide lists Ubuntu 24.04+ or Debian 13+ and provides version-specific Python/Node prerequisites. This project walkthrough uses the Frappe 15 / Helpdesk 15 pair for a stable, reproducible development setup.

### 3.1 Install WSL 2 (Windows PowerShell as Administrator)

```powershell
wsl --install -d Ubuntu-24.04
wsl --update
wsl --list --verbose
```

Complete the Ubuntu first-run prompts. Ensure Ubuntu shows version `2` in the `wsl --list --verbose` output.

### 3.2 Install Linux dependencies (Ubuntu terminal)

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl build-essential pkg-config \
  redis-server mariadb-server mariadb-client libmariadb-dev \
  python3.12 python3.12-dev python3.12-venv python3-pip
```

Start MariaDB and Redis:

```bash
sudo service mariadb start
sudo service redis-server start
```

Complete MariaDB's secure setup when required:

```bash
sudo mariadb-secure-installation
```

Remember the MariaDB root password because `bench new-site` may ask for it. If your MariaDB setup uses socket authentication, follow the prompts and use the matching database-root configuration for your machine.

### 3.3 Install Node.js and Yarn

Frappe 15 supports Node.js 18 or newer. This project uses Node.js 20 for the frontend and Bench tooling:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
npm install -g yarn
node --version
yarn --version
```

### 3.4 Install Bench CLI

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
source "$HOME/.local/bin/env"
uv tool install frappe-bench
bench --version
python3.12 --version
```

If `bench` is not found immediately after installation, close and reopen the Ubuntu terminal, then check `bench --version` again.

## Step 4 â€” Install matching Frappe Framework and Helpdesk versions

The Helpdesk repository documents this compatibility pairing:

- Frappe Framework `version-15` â†” Helpdesk `version-15`
- Frappe Framework `version-16` â†” Helpdesk `version-16`

The current Helpdesk `version-15` package metadata requires Frappe `>=15.123.1,<16.0.0`, so verify the installed Framework version is within that range. Do not blindly use the Helpdesk `main` branch; its repository documentation says it stopped at release 1.32. Always keep the Framework and Helpdesk major branches matched.

This walkthrough uses version 15:

```bash
cd ~
bench init --frappe-branch version-15 frappe-bench
cd ~/frappe-bench
```

Create the site:

```bash
bench new-site helpdesk.test
```

The command asks for the MariaDB root password and a new Frappe Administrator password. Save the Administrator password securely; do not put it in Git.

Get the required apps and install them:

```bash
bench get-app --branch develop https://github.com/frappe/telephony
bench get-app --branch version-15 https://github.com/frappe/helpdesk
bench --site helpdesk.test install-app telephony
bench --site helpdesk.test install-app helpdesk
bench build --app helpdesk
bench --site helpdesk.test add-to-hosts
```

Start the Frappe development server:

```bash
cd ~/frappe-bench
bench start
```

Keep this terminal open. Frappe Bench normally serves the site on port `8000`. Open:

`http://helpdesk.test:8000/helpdesk`

If the Windows browser cannot resolve `helpdesk.test`, either add `127.0.0.1 helpdesk.test` to the Windows hosts file (open Notepad as Administrator and edit `C:\Windows\System32\drivers\etc\hosts`) or set the site as the Bench default with `bench use helpdesk.test` and use `http://localhost:8000/helpdesk`.

Sign in as `Administrator` using the password you just created. Confirm that the Helpdesk agent interface loads and you can open the `HD Ticket`, `HD Ticket Status`, `HD Ticket Type`, `User` and `HD Agent` DocTypes using Desk search.

## Step 5 â€” Install the CampusCare Frappe extension

The extension is in:

`campuscare-helpdesk/frappe_extension/campus_helpdesk_ext`

Bench expects an app to be added to the bench before it can be installed on a site. The safe local-path method below makes a temporary Git copy outside your main project folder, then asks Bench to add that app.

In Ubuntu/WSL, update the source path if your project is elsewhere:

```bash
cp -r ~/projects/campuscare-helpdesk/frappe_extension/campus_helpdesk_ext /tmp/campus_helpdesk_ext
cd /tmp/campus_helpdesk_ext
git init
git config user.name "CampusCare Developer"
git config user.email "campuscare@example.local"
git add .
git commit -m "Prepare CampusCare Frappe extension"
```

Add it to the bench using the local file URL:

```bash
cd ~/frappe-bench
bench get-app file:///tmp/campus_helpdesk_ext
```

Install it on the Helpdesk site and run migrations:

```bash
bench --site helpdesk.test install-app campus_helpdesk_ext
bench --site helpdesk.test migrate
bench --site helpdesk.test clear-cache
```

The extension should create:

- `In Progress` in `HD Ticket Status` (category `Open`, meaning the SLA timer continues to run).
- `campus_category` and `campus_resolution_note` fields on `HD Ticket`.
- The `Campus Ticket Event` DocType for persistent creation and status-change history.
- Private authenticated API methods used by FastAPI.

Verify the setup in Desk search. Do not proceed until `In Progress` and `Campus Ticket Event` exist. Frappe's Helpdesk status configuration determines how statuses are classified for SLA behavior; the extension intentionally sets this assignment's In Progress state to category `Open`.

**When editing the extension later:** edit the source under your main `campuscare-helpdesk` project, then copy the changed extension into `/tmp/campus_helpdesk_ext` and rerun the local `bench get-app` flow only when you are updating the app package itself. For routine code updates, update the installed copy under `~/frappe-bench/apps/campus_helpdesk_ext`, then run `bench --site helpdesk.test migrate` if DocTypes/hooks changed.

## Step 6 â€” Create a dedicated Frappe API user

Do not use the Administrator token for the final demonstration.

1. In Frappe Desk, open **User** and create a dedicated integration user, for example `campuscare-api@example.test` (use an email format valid for your environment).
2. Assign the Helpdesk **Agent** role.
3. Open Helpdesk's **HD Agent** records and ensure this user has an active agent record.
4. Open the user's **API Access** section and generate an API Key and API Secret.
5. Copy the key and secret temporarily into a secure password manager or a private note. Never place them in React files, screenshots, README, GitHub issues or `AI_USAGE.md`.

The CampusCare extension rejects requests that do not come from an Administrator or an eligible Helpdesk agent. Use a dedicated active agent for the demo.

## Step 7 â€” Connect FastAPI to real Frappe Helpdesk

Open a new Ubuntu/WSL terminal (leave `bench start` running in its own terminal):

```bash
cd ~/projects/campuscare-helpdesk/backend
source .venv/bin/activate
```

Edit `backend/.env` and set the real connection details:

```dotenv
APP_ENV=development
FRAPPE_MODE=frappe
FRAPPE_BASE_URL=http://helpdesk.test:8000
FRAPPE_API_KEY=replace_with_api_key
FRAPPE_API_SECRET=replace_with_api_secret
FRAPPE_TIMEOUT_SECONDS=15
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
CATEGORY_TO_TICKET_TYPE={"Software":"Bug","Hardware":"Incident","Network":"Incident","Account & Access":"Question","Other":"Question"}
```

Before saving, confirm that `FRAPPE_BASE_URL` points to the Frappe server on port `8000`; do not set it to FastAPI's port `8001`. Confirm in Frappe Desk that the ticket types `Bug`, `Incident` and `Question` exist. Change `CATEGORY_TO_TICKET_TYPE` if your site uses different ticket types.

Restart FastAPI so it reloads `.env`:

```bash
uvicorn app.main:app --reload --port 8001
```

Open `http://localhost:8001/api/v1/health`. The expected response is `mode: frappe` and `status: connected`. If the response is `degraded`, check the API URL, active agent, API key/secret, and FastAPI terminal error before continuing.

Now refresh the React page at `http://localhost:5173`. The top-right indicator must say **Frappe connected**. If it still says Preview mode, check that `backend/.env` says `FRAPPE_MODE=frappe` and restart FastAPI.

## Step 8 â€” Load realistic sample tickets

Keep FastAPI running in Frappe mode. From the project root:

```bash
cd ~/projects/campuscare-helpdesk
python3 scripts/load_sample_data.py --api-url http://127.0.0.1:8001
```

The sample data uses fictional campus requests. It passes through FastAPI; it does not write to Frappe directly. Refresh the CampusCare UI and confirm the sample tickets appear. Open Frappe Desk and verify that the same tickets exist as `HD Ticket` records.

## Step 9 â€” Test all required workflows against Frappe

Use a new ticket for each test so the results are easy to explain.

### Test A â€” Create and browse

- Create a ticket with title, description, category and valid requester email.
- Confirm the new ticket appears as `Open` in CampusCare.
- Open Frappe Desk â†’ `HD Ticket` and find the same record.
- Confirm `subject`, `description`, `raised_by`, `ticket_type`, `campus_category` and `status` match.
- Confirm the queue sorts newest-first.
- Search for a ticket and test both status and category filters.

### Test B â€” Valid status workflow and history

- Open an `Open` ticket and click **Move to In Progress**.
- Confirm the status changes in CampusCare.
- In Frappe Desk, reload `HD Ticket` and confirm its status is `In Progress`.
- Open `Campus Ticket Event` and confirm a new event records the previous status, new status, actor, timestamp and note.
- Resolve an `In Progress` ticket using a meaningful resolution note.
- Confirm the note is visible in ticket detail/history and persisted in Frappe's `campus_resolution_note` and event record.

### Test C â€” Invalid transition must not mutate data

An `Open` ticket must not jump directly to `Resolved`. In Swagger (`http://localhost:8001/docs`), call:

`POST /api/v1/tickets/{ticket_id}/transition`

with:

```json
{
  "target_status": "Resolved",
  "resolution_note": "This action should be rejected."
}
```

Expected result: HTTP `422`. Reload the same ticket in CampusCare and Frappe. It must still be `Open`, and no new `Campus Ticket Event` should have appeared.

### Test D â€” Blank resolution note must not mutate data

First move another `Open` ticket to `In Progress`. Then call the same endpoint with:

```json
{
  "target_status": "Resolved",
  "resolution_note": "   "
}
```

Expected result: HTTP `422`. The ticket must remain `In Progress`, and there must be no extra history event.

### Test E â€” Automated backend tests

In a terminal:

```bash
cd ~/projects/campuscare-helpdesk/backend
source .venv/bin/activate
pytest -q
```

The local backend suite should report **9 passed**. These tests cover the preview workflow and API validation, including preserving native Helpdesk statuses such as `Closed`. They do not replace the live Frappe checks above; do not describe them as Frappe integration tests.

## Step 10 â€” Make the interface polished and genuinely usable

The existing CampusCare UI already has a dashboard, queue, search, category/status filters, create form, details drawer, and history timeline. Improve usability without adding features that the assignment excludes.

### Visual quality checklist

- Keep the dark navy sidebar, white content panels, teal primary action and restrained purple accent; use one consistent spacing scale.
- Raise ordinary body and table text to at least 12â€“14 px. Some original secondary labels are deliberately tiny; readability is more important than fitting every label on one line.
- Make form labels, placeholders and validation errors easy to read. Keep visible required-field markers.
- Add clear `:focus-visible` styles so keyboard users can see which button, input, tab or filter is selected.
- Give buttons a consistent height and ensure disabled/loading states cannot be mistaken for a completed action.
- Preserve responsive behavior at laptop, tablet and mobile widths. Check that tables can scroll horizontally on narrow screens and modals/drawers fit the viewport.
- Keep status colors consistent: Open = teal, In Progress = purple/blue, Resolved = green/amber. Always show the status text as well as color.
- Do not label preview data as live or persisted. Only show **Frappe connected** after the authenticated health check succeeds.

### Interaction quality checklist

- Test all visible buttons. Remove decorative controls that do not perform a real action; for example, do not imply a notification center exists unless it is backed by data.
- The search box must search by ticket ID, title, requester email and description.
- Ensure category and status filters work together rather than replacing one another.
- Keep the UI updated after create/transition and show useful success/error feedback.
- Prevent duplicate form submissions while a request is pending.
- Verify the dialog keyboard behavior already included in the starter: Escape closes, focus starts inside the dialog, Tab stays within it, and focus returns to the opener. Test this with both the create modal and ticket details drawer.
- Do not display a keyboard shortcut badge unless the shortcut is implemented.
- Give clickable ticket rows a keyboard-accessible way to open details.

### Safe advanced enhancements (after all required tests pass)

Prioritize enhancements that make the required flow clearer:

1. Add pagination if the ticket list grows beyond the backend's current 250-record fetch limit.
2. Add explicit sorting controls (newest/oldest) while retaining newest-first as the default.
3. Add a small activity filter or event type label in the ticket history drawer.
4. Show a confirmation step before resolving a ticket and keep the resolution note mandatory.
5. Add frontend component tests and browser-based end-to-end tests for create, filtering, transitions and failure states.

Do not spend time on login, mail notifications, SLA setup, public hosting or a separate database: the assignment explicitly places those outside its scope. Do not add extra features until the required Frappe-backed flow is reliable.

## Step 11 â€” Capture exact versions and make a fresh-clone test

From Ubuntu/WSL:

```bash
cd ~/projects/campuscare-helpdesk
bash scripts/capture_frappe_versions.sh ~/frappe-bench helpdesk.test
python3 --version
node --version
```

Copy the actual output into the version table in `README.md`. Do not leave TODOs or guess commit IDs.

Then test the repository from a fresh clone or fresh folder:

1. Clone your GitHub repository into a new directory.
2. Follow the README commands from the beginning.
3. Confirm `npm install` and `npm run build` succeed.
4. Confirm backend tests pass.
5. Confirm a reviewer can see the exact Frappe and Helpdesk branches/commit IDs and reproduce the custom extension setup.

## Step 12 â€” Push one clean GitHub repository

From the project root:

```bash
git init
git add .
git status
```

Before committing, verify that no `.env`, API key, API secret, password, `node_modules`, `.venv` or generated `dist` folder is staged. `.gitignore` already excludes `.env`, `.venv`, `node_modules` and `dist`, but always inspect `git status` yourself.

Then:

```bash
git commit -m "Build CampusCare campus helpdesk"
git branch -M main
git remote add origin https://github.com/<your-username>/campuscare-helpdesk.git
git push -u origin main
```

Open the GitHub repository in a private/incognito browser window and confirm the README, source folders, `AI_USAGE.md`, sample data and demo script are visible. If the repository is private, grant reviewer access before the deadline.

## Step 13 â€” Prepare the 20-minute demonstration

The assignment's timing table says 20 minutes, but its listed blocks (5 + 3 + 3 + 4 + 10) add up to 25 minutes. Keep the live demo to 20 minutes by allocating time explicitly, for example:

| Time | Demonstration |
|---|---|
| 0â€“3 min | Frappe/Helpdesk setup, versions and `In Progress` configuration |
| 3â€“9 min | Create a ticket, filter/search, move it through workflow, show history |
| 9â€“13 min | Trace React â†’ FastAPI â†’ Frappe; explain validation and transactional history |
| 13â€“16 min | Explain both AI_USAGE.md entries and your manual verification |
| 16â€“20 min | Show invalid transition and blank-note rejection, then Q&A |

Have these three browser tabs ready:

1. CampusCare at `http://localhost:5173`.
2. Frappe Helpdesk at `http://helpdesk.test:8000/helpdesk`.
3. FastAPI Swagger at `http://localhost:8001/docs`.

Your opening explanation:

> â€œCampusCare is a campus IT helpdesk. React is the user interface, FastAPI is the only API the browser calls, and Frappe Helpdesk remains the system of record. The API validates the workflow, and the Frappe extension stores each status change with its audit event.â€

Never claim live persistence unless the UI says **Frappe connected** and you have verified the corresponding `HD Ticket` and `Campus Ticket Event` records in Frappe.

## Troubleshooting map

| Symptom | Check |
|---|---|
| `bench` command not found | Reopen Ubuntu terminal; check `uv`/Bench PATH and run `bench --version`. |
| Frappe site not opening | Start MariaDB and Redis, confirm `bench start` is running, check the host mapping and port `8000`. |
| React says API unavailable | Confirm FastAPI is running at `8001`; check Vite proxy target in `frontend/vite.config.js`. |
| `Frappe offline` in CampusCare | Confirm `FRAPPE_MODE=frappe`, base URL uses Frappe `8000`, token is correct, and integration user is an active agent. Restart FastAPI after editing `.env`. |
| Ticket creation fails | Confirm the category-to-ticket-type mapping matches ticket types on the Helpdesk site and that the extension migration completed. |
| `In Progress` missing | Run `bench --site helpdesk.test migrate`, clear cache, restart the development processes and verify `HD Ticket Status`. |
| History missing | Verify `Campus Ticket Event` exists, then inspect the FastAPI and Frappe logs for permission/DocType errors. |
| API works but UI does not update | Refresh the page, check browser developer tools Network tab, and inspect the API response in Swagger. |
