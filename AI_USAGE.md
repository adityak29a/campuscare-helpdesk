# \# AI Usage Record - CampusCare



# I used AI as a supporting tool during the CampusCare assignment. I reviewed the suggestions, made the implementation decisions, and manually checked the resulting application and documentation. The two examples below describe how I used AI and how I verified the outcome.



# \## 1. Programming task: Ticket status transitions and history consistency



# \*\*Objective\*\*



# Implement the required ticket workflow:



# \- `Open` can move to `In Progress`.

# \- `In Progress` can move to `Resolved`.

# \- A non-blank resolution note is required to resolve a ticket.

# \- Invalid transitions must be rejected.

# \- Ticket status and its audit history must remain consistent if a write fails.



# \*\*Representative prompt\*\*



# > Review the CampusCare React -> Python API -> Frappe Helpdesk workflow. Suggest a safe way to validate the allowed ticket transitions, require a non-blank resolution note before resolving, and save the ticket status and its history consistently. Explain how to avoid a successful status update being left without its corresponding history record.



# \*\*What I accepted\*\*



# \- Validate the requested transition in the Python API rather than relying on the frontend.

# \- Re-check the current ticket status in the Frappe server method before changing it.

# \- Store the status-change event in a Frappe DocType linked to the ticket.

# \- Return only the ticket and history fields needed by the React interface.



# \*\*What I changed or rejected\*\*



# \- I did not use two independent writes (one for the ticket and another for history), because the history write could fail after the ticket status had already changed.

# \- The implementation uses one Frappe method to update the ticket and insert its `Campus Ticket Event` in the same request transaction.

# \- I retained validation in both FastAPI and the Frappe extension so that the persistence layer also checks the transition.



# \*\*How I verified it\*\*



# \- Created a ticket through CampusCare and confirmed that it appeared in Frappe Helpdesk.

# \- Moved a ticket from `Open` to `In Progress`.

# \- Tried to resolve a ticket with a blank resolution note. The API rejected the request with HTTP `422`, and the ticket remained `In Progress`.

# \- Submitted a valid resolution note and moved the ticket to `Resolved`.

# \- Checked the ticket history for the creation and status-change events.

# \- Ran the backend workflow tests in demo mode; the recorded test run completed with 9 tests passing.



# \*\*Relevant files\*\*



# \- `backend/app/main.py`

# \- `backend/app/frappe\_gateway.py`

# \- `backend/tests/test\_workflow.py`

# \- `frappe\_extension/campus\_helpdesk\_ext/campus\_helpdesk\_ext/api.py`



# \## 2. Non-programming task: Assignment documentation and verification checklist



# \*\*Objective\*\*



# Prepare documentation that explains the project architecture, setup, Frappe configuration, ticket workflow, manual verification steps, and AI-assisted work in a way that a reviewer can follow.



# \*\*Representative prompt\*\*



# > Review the CampusCare assignment requirements and help organize a README checklist. Include the React -> Python API -> Frappe Helpdesk flow, setup and environment configuration, sample-data instructions, ticket creation and filtering, the allowed status workflow, history verification, and negative tests for an invalid transition and a blank resolution note. Do not invent software versions or claim that a check passed unless it has been verified.



# \*\*What I accepted\*\*



# \- Organize the README around architecture, prerequisites, setup, real Frappe configuration, sample data, testing, security, and repository submission.

# \- Include a manual checklist that reviewers can follow to create and filter a ticket, complete the workflow, inspect its persisted history, and test rejected actions.

# \- Explain that demo mode uses in-memory sample data and that real persistence must be checked in Frappe mode.



# \*\*What I changed or rejected\*\*



# \- I avoided presenting demo-mode results as proof of Frappe persistence; the README distinguishes local preview/testing from real Frappe mode.

# \- I did not guess Frappe or Helpdesk versions. I checked the installed versions in the Frappe Bench environment and recorded the observed values in the README.

# \- I kept private API credentials out of the README and example environment files; the examples use placeholders.



# \*\*How I verified it\*\*



# \- Compared the README checklist with the assignment's required workflow and submission items.

# \- Ran `bench version` and `bench --site campuscare.localhost list-apps` in the configured Bench environment. These reported Frappe Framework `16.69.1` and Helpdesk `16.4.0`.

# \- Checked the project setup and verification instructions against the commands used in the local development environment.

# \- Reviewed the environment example files to ensure that API key and secret values are placeholders, not working credentials.



# \*\*Relevant files\*\*



# \- `README.md`

# \- `docs/DEMO\_SCRIPT.md`

# \- `backend/.env.example`

# \- `frontend/.env.example`



# \## Reflection



# AI suggestions were starting points, not automatic decisions. I reviewed the suggestions, selected or changed the approaches that fit the assignment, and checked the application or documentation using the local project and Frappe environment.
