# Integrations — External Services, Data Stores, Auth

## 1. Internal services & how they connect

| Service | Entry point | Port | Notes |
|---|---|---|---|
| Flask API + SPA host | `backend/app.py` (`python app.py`) | 5001 (dev) | Serves `/api/*`, static files from `../frontend/dist`, and `/` + `/reset-password` → `index.html` |
| FastAPI logistic-regression panel | `backend/logreg.py` (`uvicorn logreg:app --port 8000`) | 8000 | Started separately; frontend calls it **directly** at hardcoded `http://127.0.0.1:8000` (`frontend/src/components/LogregPanel.tsx:7`) |
| Vite dev server | `frontend/` (`npm run dev`) | 5173 (default) | Proxies `/api` → `http://localhost:5001` (`vite.config.ts`) |
| Nginx (sample config) | `backend/nginx.conf` | 80 | `server_name modsport.local`, upstream `127.0.0.1:5001`; not automated |

The SPA is **not** a separate deployment: `app.py:17-18` mounts `frontend/dist` as Flask static folder, so a
production-style run is "build frontend, start Flask on 5001". The Logreg panel bypasses Flask entirely.

## 2. Database

- **Engine selection (`db.py:6,57-68`):** `DATABASE_URL` starting with `postgresql` → SQLAlchemy engine +
  `PostgreSQLConnection`; otherwise SQLite at `backend/scouting_v3.db`.
- **Connection API:** `db()` returns a context-manager connection; SQL always uses `?` positional placeholders
  (rewritten to `:p0..:pN` for PostgreSQL). Raw SQL is written inline in every module; no ORM models.
- **Tables created in `db.init()` (`db.py:71-124`):**

| Table | Key columns | Purpose |
|---|---|---|
| `users` | `username` PK, `pw` (Werkzeug password hash), `role` (`admin`/`pelatih`/`atlet`), `name`, `email` (unique only in PostgreSQL), `club`, `photo` (data URL), `avatar_seed`, `is_first_login`, `phone` (partial unique index `users_phone_uq` where not null), `birth` (`YYYY-MM-DD`), `sex` (`putra`/`putri`/empty) | Accounts + profiles |
| `records` | `id` autoincrement/serial, `kind`, `author`, `created`, `data` (JSON text) | Generic per-feature records: `jadwal`, `periode`, `catatan`, `absensi`, `diskusi`, `kas`, `club` — whitelisted in `records.py:RULES` |
| `shares` | `id` text PK (short token), `data` (JSON text) | Read-only public report snapshots |
| `password_reset_tokens` | `token_hash` PK (SHA-256 of token), `username`, `expires_at` | Single-use reset links, 15 min TTL |
| `oauth_accounts` | (`provider`, `uid`) PK, `username` | Links Google/Facebook identities to local usernames |
| `otp_codes` | `phone` PK, `code_hash`, `salt`, `expires_at`, `sent_at`, `attempts` | Phone OTP state (5 min TTL, 5 tries, 60 s resend) |

- **First-run seed:** if `users` is empty, creates `admin` with password `ADMIN_PASSWORD` (default `admin123`)
  and `is_first_login=true` (`db.py:93-95,119-124`).
- **Local-only / derived data:** `backend/data_atlet.csv` (160 synthetic athlete rows, 6 features + `status`)
  is the training set for the FastAPI `/train` endpoint. Not written by the app.

## 3. Authentication & authorization

- **Session type:** stateless JWT, HS256, 7-day expiry, claims `{username, role, iat, exp}`
  (`auth.py:17-18,56-61`; same in `login_methods.py:40-44`). Sent as `Authorization: Bearer <token>`.
  Stored in `localStorage` (`token`, `session`) by `Login.tsx:252-256`.
- **Secret:** `JWT_SECRET` env (fallback `SECRET_KEY`, then hardcoded default `ganti-secret-ini`).
- **Password hashing:** Werkzeug `generate_password_hash` / `check_password_hash` (`auth.py`, `login_methods.py`).
- **Roles:** `admin`, `pelatih`, `atlet`. Enforced per route with `@login_required(*roles)` (`auth.py:23-46`),
  which sets `g.user` / `g.role`. First-login accounts are blocked from everything except
  `auth.change_password`, `auth.profile`, `auth.update_profile` until they set a password (≥8 chars).
- **Login methods:**
  - Username + password (`POST /api/login`).
  - Phone OTP (`POST /api/otp/request`, `POST /api/otp/verify`): 6-digit code, HMAC-SHA256 salted digest keyed
    by `JWT_SECRET`, 300 s TTL, max 5 attempts, 60 s resend throttle. Same response for unknown numbers.
    If `OTP_DEV_ECHO=1` the code is returned as `devCode` to registered numbers.
  - Social login (`POST /api/oauth/<provider>`): `google` and `facebook` only; `instagram`/`twitter` return
    501. Unknown email → 403 unless `SOCIAL_AUTO_CREATE=1` (creates `atlet` with random 32-byte password);
    accounts not linked to an existing user by email are rejected (or auto-created).
  - Password reset (`POST /api/forgot-password`, `POST /api/reset-password`): 32-byte token, SHA-256 stored,
    15 min TTL, single use; response is identical whether or not the email exists.
- **Logout:** client-side only (`localStorage.clear()` in `App.tsx:95`). No server-side token revocation.
- **Public (unauthenticated) API routes:** `/api/login`, `/api/forgot-password`, `/api/reset-password`,
  `/api/otp/*`, `/api/oauth/*`, `/api/share/<sid>`, `/api/variables`. Everything else requires a JWT.
- **Record-level authorization (`records.py:RULES`):**
  `jadwal`/`periode` read=all write=staff; `catatan` all/staff with atlet seeing only rows where
  `data.atlet == username`; `absensi` all/all with atlet scoped to own; `diskusi` all/all; `kas` admin/admin;
  `club` all/all. Delete allowed only for the row author or admin.

## 4. External services called at runtime

| Integration | Where | Details |
|---|---|---|
| **Google Identity Services** | `frontend/src/social.ts:10-20`; `backend/login_methods.py:114-121` | Loads `https://accounts.google.com/gsi/client`, gets `id_token`; backend verifies via `https://oauth2.googleapis.com/tokeninfo` and checks `aud == GOOGLE_CLIENT_ID` and `email_verified`. Requires `VITE_GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_ID`. |
| **Facebook JS SDK / Graph API** | `frontend/src/social.ts:22-29`; `backend/login_methods.py:124-134` | SDK `https://connect.facebook.net/en_US/sdk.js` (v19.0); backend validates via `debug_token` and reads `https://graph.facebook.com/me?fields=id,name,email`. Requires `VITE_FACEBOOK_APP_ID`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`. |
| **DiceBear avatars** | `frontend/src/components/ProfileMenu.tsx:32` | `https://api.dicebear.com/9.x/notionists/svg?seed=<avatarSeed>` (random avatar). Profile photos upload replaces this with a local image. |
| **Google Fonts** | `frontend/index.html:6` | Stylesheet for Lexend Zetta + Raleway (network dependency at page load). |
| **SMS gateway (OTP)** | `backend/login_methods.py:51-60` | HTTP POST JSON `{to, message}` to `SMS_WEBHOOK_URL` (optional `Authorization: Bearer SMS_WEBHOOK_TOKEN`). If unset, OTP is only printed to stdout (`[DEV] SMS ke ...`). |
| **SMTP email (password reset)** | `backend/tasks.py`, invoked from `auth.py:166-173` | Celery task `tasks.send_password_reset_email` over broker `REDIS_URL` (default `redis://localhost:6379/0`); sends via `smtplib` STARTTLS using `SMTP_HOST/PORT/USER/PASSWORD/FROM`. When Celery/Redis is not reachable the exception is swallowed and the reset token is printed to stdout instead. |
| **Social share targets** | `frontend/src/App.tsx:25-56` | Client-side intent URLs: WhatsApp (`wa.me`), X (`twitter.com/intent/tweet`), Facebook sharer, Telegram (`t.me/share`), LinkedIn share-offsite, `mailto:`. Instagram & TikTok only open the app homepage and copy the link (no web share intent). |
| **Logreg FastAPI service** | `frontend/src/components/LogregPanel.tsx` → `http://127.0.0.1:8000/train`, `/predict` | No auth, `CORSMiddleware(allow_origins=["*"])` (`logreg.py:15`). Reads `backend/data_atlet.csv`; trained model lives only in module global `model` (must `/train` before `/predict`). |
| **PDF engine** | `backend/report.py` | Tries WeasyPrint + Jinja template `templates/report.html`; falls back to ReportLab platypus table if native WeasyPrint libs are missing. `report.py:4-9` prepends Homebrew lib path on macOS `darwin`. |

## 5. Shared report links (public read)

- `POST /api/share` (admin/pelatih only): validates `{result: object, notes: object, bio?: array}`,
  generates `secrets.token_urlsafe(6)` id, persists JSON in `shares` (`share.py:12-27`).
- The SPA builds the link as `${location.origin}/?s=<id>` (`App.tsx:152`). Opening it calls
  `GET /api/share/<sid>` (no auth) and enters read-only mode (`ro`) rendering the saved result/notes/bio
  with the profile photos stripped client-side before upload (`App.tsx:151`).
- No expiry, revocation, or access control on share IDs.

## 6. Webhooks / message queues

- No inbound webhooks. Outbound: SMS webhook URL (above); Celery/Redis queue only for the password-reset
  email task. No other queue, cron, or scheduler exists.

## 7. Env var → integration matrix

| Variable | Consumed by | Effect if unset / default |
|---|---|---|
| `JWT_SECRET` (or `SECRET_KEY`) | `auth.py:17` | Falls back to hardcoded weak default |
| `DATABASE_URL` | `db.py:6` | SQLite file `backend/scouting_v3.db` |
| `REDIS_URL` | `tasks.py:10` | `redis://localhost:6379/0` |
| `ADMIN_PASSWORD` | `db.py:94,120` | `admin123` |
| `DEFAULT_USER_PASSWORD` | `auth.py:218` | `admin123` when adding a user without password |
| `FRONTEND_URL` | `auth.py:164` | `http://localhost:5001` (used to build reset link) |
| `SMTP_*` | `tasks.py` | Email skipped/returns `email_sent: False`; token printed to stdout |
| `SMS_WEBHOOK_URL/TOKEN` | `login_methods.py:53-59` | OTP printed to stdout (dev mode) |
| `OTP_DEV_ECHO` | `login_methods.py:84` | `devCode` not included in response (`1` enables) |
| `GOOGLE_CLIENT_ID` / `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` | `login_methods.py` | Endpoint returns 501 "belum dikonfigurasi" |
| `SOCIAL_AUTO_CREATE` | `login_methods.py:161` | Unknown social accounts rejected with 403 |
| `VITE_GOOGLE_CLIENT_ID` / `VITE_FACEBOOK_APP_ID` | `frontend/src/social.ts` | Button errors "belum dikonfigurasi" in browser |
