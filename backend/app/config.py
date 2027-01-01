from functools import lru_cache
from typing import Literal
import json

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_CATEGORY_MAP = {
    "Software": "Bug",
    "Hardware": "Incident",
    "Network": "Incident",
    "Account & Access": "Question",
    "Other": "Question",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    frappe_mode: Literal["demo", "frappe"] = "demo"
    frappe_base_url: str = ""
    frappe_site_name: str = "campuscare.localhost"
    frappe_api_key: str = ""
    frappe_api_secret: str = ""
    frappe_timeout_seconds: float = 15.0
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    category_to_ticket_type: str = Field(default_factory=lambda: json.dumps(DEFAULT_CATEGORY_MAP))

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def category_map(self) -> dict[str, str]:
        try:
            value = json.loads(self.category_to_ticket_type)
            if not isinstance(value, dict) or not value:
                raise ValueError("CATEGORY_TO_TICKET_TYPE must be a non-empty JSON object")
            return {str(k): str(v) for k, v in value.items()}
        except json.JSONDecodeError as exc:
            raise ValueError("CATEGORY_TO_TICKET_TYPE must contain valid JSON") from exc

    @field_validator("frappe_base_url")
    @classmethod
    def strip_trailing_slash(cls, value: str) -> str:
        return value.rstrip("/")


@lru_cache
def get_settings() -> Settings:
    return Settings()
