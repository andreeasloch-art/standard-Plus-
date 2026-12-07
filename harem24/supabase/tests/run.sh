#!/usr/bin/env bash
# Sicherheitstests der Migrationen gegen ein lokales PostgreSQL (ohne Supabase-Projekt).
# Aufruf: PGHOST=/pfad/zum/socket PGPORT=5432 PGUSER=postgres bash supabase/tests/run.sh
# PostGIS wird für den Test durch Text ersetzt; Supabase-Teile (auth, storage, Rollen) stellt 00_supabase_stub.sql.
set -euo pipefail
export PGOPTIONS="-c client_min_messages=warning"
cd "$(dirname "$0")/.."
DB=h24_security_test
psql -q -c "drop database if exists $DB" -c "create database $DB" >/dev/null
psql -q -d $DB -f tests/00_supabase_stub.sql >/dev/null 2>&1
for f in migrations/0*.sql; do
  sed -e '/create extension if not exists postgis/d' -e 's/geography(point)/text/' -e '/using gist (location)/d' "$f" \
    | psql -q -v ON_ERROR_STOP=1 -d $DB >/dev/null
  echo "✓ $f"
done
for t in tests/10_rls_basics.sql tests/20_privileged_columns.sql tests/30_trust_limits.sql tests/40_privacy_completeness.sql tests/50_provider_privacy.sql; do
  psql -q -d $DB -c "truncate auth.users cascade" >/dev/null 2>&1 || true
  echo "── $t"; psql -q -d $DB -f "$t" 2>&1 | grep -E '^([0-9]+|[A-Z]) ' || true
done
