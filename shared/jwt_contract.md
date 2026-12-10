# JWT contract between `auth` and every other service

`auth` is the only service that signs tokens. Every other service (starting with `crm`) only
*verifies* them — no network call back to `auth` per request. This keeps services independently
deployable and avoids a single point of failure on every request.

- Algorithm: **RS256**. `auth` holds the private key (`JWT_PRIVATE_KEY`); every other service
  only needs the public key (`JWT_PUBLIC_KEY`) to verify. Both are PEM strings, injected via env
  var (see `docker-compose.yml` — generated once by `scripts/gen_jwt_keys.sh` into
  `secrets/jwt_private.pem` / `secrets/jwt_public.pem`, git-ignored).
- Claims:
  - `sub`: user id (uuid string)
  - `email`
  - `role`: role slug, e.g. `super_admin`, `crm_agent`, `social_manager`, `email_manager`, `viewer`
  - `perms`: list[str] of permission keys, e.g. `["crm:read", "crm:write"]` — copied from the
    user's role at login time, so a role change takes effect on the user's *next* login, not
    retroactively on an already-issued token. Tokens are short-lived (2h access / 7d refresh) so
    this lag is bounded.
  - `exp`, `iat`
- A verifying service checks `exp` and signature only — it does not re-check that the user still
  exists or is still active. `auth` enforces `status == active` at login/refresh time; a suspended
  user's *existing* token remains valid until it expires. Acceptable for this internal tool's
  threat model; revisit with a token blocklist in Redis if that gap ever matters.
- Every service that needs to gate by permission reads `perms` off the verified token and checks
  for the key it cares about (e.g. `crm:write`) — no shared Python package, just the same small
  ~30-line verify function duplicated in each service's `app/core/jwt.py`, documented here so the
  copies stay in sync.
