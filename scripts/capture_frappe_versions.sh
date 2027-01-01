#!/usr/bin/env bash
set -euo pipefail

BENCH_DIR="${1:-$HOME/frappe-bench}"
SITE_NAME="${2:-}"

if [[ ! -d "$BENCH_DIR" ]]; then
  echo "Bench directory not found: $BENCH_DIR" >&2
  exit 1
fi

cd "$BENCH_DIR"
echo "=== bench version ==="
bench version
if [[ -n "$SITE_NAME" ]]; then
  echo "=== installed apps for $SITE_NAME ==="
  bench --site "$SITE_NAME" list-apps
fi
for APP in frappe helpdesk campus_helpdesk_ext; do
  if [[ -d "apps/$APP/.git" ]]; then
    echo "=== $APP ==="
    git -C "apps/$APP" rev-parse HEAD
    git -C "apps/$APP" describe --tags --always || true
  fi
done
