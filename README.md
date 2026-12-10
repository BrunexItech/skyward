# Skyward Airlines — Internal Ops Platform

CRM, social lead capture, and (later) bulk email + social posting for Skyward Airlines, built as
independently deployable microservices. See `shared/jwt_contract.md` for how services trust each
other, and the git history / commit messages for what's been built so far.

## Services

- `services/auth` — users, roles, invites, super-admin, activity log. Issues RS256 JWTs.
- `services/crm` — passengers, bookings, interactions, social-lead intake. Verifies JWTs only.
- `frontend` — Next.js app: public landing page, staff/admin login, CRM dashboard, admin portal.
- `nginx` — path-based gateway (`/api/auth/*`, `/api/crm/*`, everything else → frontend).

## Running locally

```bash
cp .env.example .env            # fill in LEAD_INGEST_TOKEN etc.
./scripts/gen_jwt_keys.sh       # generates secrets/jwt_private.pem + jwt_public.pem
docker compose up --build
```

Then, once containers are healthy:

```bash
docker compose exec auth python scripts/seed.py        # creates the 5 default roles + 1 super admin
docker compose exec crm python scripts/seed_demo.py     # a couple of sample passengers + a social lead
```

Open http://localhost:8080 — the landing page. Staff sign in at `/login`, the super admin at
`/admin/login` with the credentials `scripts/seed.py` printed (default
`admin@skywardairlines.co.ke` / `ChangeMe123!` unless overridden in `.env`).

## What's next (not built yet, by design — see the conversation that scoped this)

- `services/social` — real Upload Post integration (posting, comment/DM polling that calls
  `POST /crm/leads/ingest`), reusing the API shape from Tolkyn's `upload_post_client.py`.
- `services/email` — bulk email campaigns, ported from Tolkyn's email module.
- An nginx/API-gateway swap for a real service mesh if traffic ever demands it — not needed yet.
