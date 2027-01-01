# CampusCare Frappe extension

Install this app on the same bench/site as Frappe Helpdesk. For the full Windows/WSL setup and exact local-path installation commands, follow [`../../docs/STEP_BY_STEP_GUIDE.md`](../../docs/STEP_BY_STEP_GUIDE.md).

The extension adds two private fields on `HD Ticket`, the `Campus Ticket Event` DocType, the `In Progress` status, and authenticated API methods consumed only by the CampusCare FastAPI service.

Once the app has been added to the bench, install and migrate it on the target site:

```bash
bench --site your-site install-app campus_helpdesk_ext
bench --site your-site migrate
bench --site your-site clear-cache
```

The app does not expose guest endpoints. Calls are authenticated with a dedicated Frappe API user and its token. Give that user the **Agent** role and an active **HD Agent** record; the app checks the active-agent identity before returning ticket details or writing changes. The `campus_resolution_note` field is permission level 8 (agent-only).
