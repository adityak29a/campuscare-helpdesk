from __future__ import annotations

import json
from typing import Any, Literal

import httpx


class FrappeError(RuntimeError):
    """A safe, user-facing error raised when Frappe cannot complete an operation."""


class FrappeGateway:
    def __init__(
        self,
        base_url: str,
        api_key: str,
        api_secret: str,
        timeout: float = 15.0,
        site_name: str | None = None,
    ) -> None:
        if not base_url or not api_key or not api_secret:
            raise ValueError(
                "Frappe URL, API key and API secret are required in Frappe mode."
            )

        self.base_url = base_url.rstrip("/")
        self.headers = {
            "Authorization": f"token {api_key}:{api_secret}",
            "Accept": "application/json",
        }

        # Frappe selects the site from the HTTP Host header. This is needed
        # when FastAPI runs on Windows and Frappe runs inside WSL, where the
        # hostname campuscare.localhost may not resolve from Windows.
        if site_name:
            self.headers["Host"] = site_name.strip()

        self.timeout = timeout

    async def call(
        self,
        method: str,
        payload: dict[str, Any] | None = None,
        http_method: Literal["GET", "POST"] = "POST",
    ) -> Any:
        url = f"{self.base_url}/api/method/{method}"

        try:
            async with httpx.AsyncClient(
                timeout=self.timeout,
                headers=self.headers,
            ) as client:
                if http_method == "GET":
                    response = await client.get(url, params=payload or {})
                else:
                    # Frappe whitelisted RPC methods read arguments from
                    # form_dict. Encode nested objects as JSON strings so
                    # methods can parse them with frappe.parse_json.
                    form_payload = {
                        key: json.dumps(value)
                        if isinstance(value, (dict, list))
                        else str(value)
                        for key, value in (payload or {}).items()
                    }
                    response = await client.post(url, data=form_payload)

            try:
                body = response.json()
            except ValueError:
                body = {"exception": response.text[:500]}

            if response.is_error or body.get("exc") or body.get("exception"):
                message = (
                    body.get("_server_messages")
                    or body.get("exception")
                    or body.get("message")
                    or f"Frappe returned HTTP {response.status_code}"
                )
                raise FrappeError(str(message))

            return body.get("message", body)

        except httpx.TimeoutException as exc:
            raise FrappeError(
                "Frappe did not respond before the configured timeout."
            ) from exc
        except httpx.HTTPError as exc:
            raise FrappeError(
                f"Could not connect to Frappe: {exc.__class__.__name__}"
            ) from exc

    async def ping(self) -> bool:
        url = f"{self.base_url}/api/method/frappe.auth.get_logged_user"

        try:
            async with httpx.AsyncClient(
                timeout=self.timeout,
                headers=self.headers,
            ) as client:
                response = await client.get(url)

            response.raise_for_status()
            body = response.json()

            if body.get("exception") or not body.get("message"):
                raise FrappeError(
                    str(body.get("exception") or "Frappe authentication check failed.")
                )

            return True

        except httpx.TimeoutException as exc:
            raise FrappeError(
                "Frappe did not respond before the configured timeout."
            ) from exc
        except httpx.HTTPError as exc:
            raise FrappeError(
                f"Could not authenticate with Frappe: {exc.__class__.__name__}"
            ) from exc

    async def list_tickets(self, filters: dict[str, Any]) -> list[dict[str, Any]]:
        return await self.call(
            "campus_helpdesk_ext.api.list_tickets",
            {"filters": json.dumps(filters)},
            http_method="GET",
        )

    async def get_ticket(self, ticket_id: str) -> dict[str, Any]:
        return await self.call(
            "campus_helpdesk_ext.api.get_ticket",
            {"ticket_name": ticket_id},
            http_method="GET",
        )

    async def recent_activity(self, limit: int = 6) -> list[dict[str, Any]]:
        return await self.call(
            "campus_helpdesk_ext.api.get_recent_activity",
            {"limit": limit},
            http_method="GET",
        )

    async def create_ticket(self, payload: dict[str, Any]) -> dict[str, Any]:
        return await self.call(
            "campus_helpdesk_ext.api.create_ticket",
            {"payload": payload},
        )

    async def transition_ticket(
        self,
        ticket_id: str,
        target_status: str,
        resolution_note: str | None,
    ) -> dict[str, Any]:
        return await self.call(
            "campus_helpdesk_ext.api.transition_ticket",
            {
                "ticket_name": ticket_id,
                "target_status": target_status,
                "resolution_note": resolution_note or "",
            },
        )
