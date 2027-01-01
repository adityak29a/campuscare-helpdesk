#!/usr/bin/env python3
"""Load fictional tickets through the FastAPI boundary (never call Frappe directly)."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SAMPLE_FILE = ROOT / "scripts" / "sample-data.json"


def request_json(url: str, payload: dict | None = None) -> dict:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST" if data else "GET")
    try:
        with urlopen(request, timeout=20) as response:
            return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"API returned HTTP {exc.code}: {detail}") from exc
    except URLError as exc:
        raise RuntimeError(f"Could not reach {url}: {exc.reason}") from exc


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-url", default="http://127.0.0.1:8001", help="FastAPI base URL")
    parser.add_argument("--file", type=Path, default=SAMPLE_FILE, help="JSON file containing fictional tickets")
    args = parser.parse_args()
    api_root = args.api_url.rstrip("/") + "/api/v1"

    samples = json.loads(args.file.read_text(encoding="utf-8"))
    created = 0
    skipped = 0
    for sample in samples:
        query = urlencode({"search": sample["title"]})
        existing = request_json(f"{api_root}/tickets?{query}").get("items", [])
        if any(item.get("title") == sample["title"] for item in existing):
            print(f"SKIP  {sample['title']}")
            skipped += 1
            continue
        result = request_json(f"{api_root}/tickets", sample)
        print(f"ADDED {result.get('id')}  {result.get('title')}")
        created += 1
    print(f"\nFinished: {created} created, {skipped} already present.")
    print("Check that FRAPPE_MODE=frappe was set before loading if you intend to seed Frappe Helpdesk.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, RuntimeError) as exc:
        raise SystemExit(f"ERROR: {exc}")
