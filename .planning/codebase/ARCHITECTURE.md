# Architecture — MODSPORTS

## 1. System shape

Two deployable processes + one static SPA bundle:

```
Browser (React SPA, frontend/src)
   │  fetch("/api/...")  [Bearer JWT in Authorization header]
   ▼
Flask monolith (backend/app.py, :5001)  ──serves──►  frontend/dist (static index.html, JS, CSS, fonts, media)
   │  ├─ Blueprints: auth.py, login_methods.py, records.py, share.py, report.py
   │  ├─ ML scoring: ml.py + variables.py (in-process, synchronous)
   │  └─ DB: db.py → SQLite file  OR  PostgreSQL (SQLAlchemy text adapter)
   │
   └─ separate process: FastAPI logreg.py (:8000) ◄── direct fetch from LogregPanel.tsx (no proxy/auth)
```

- **Backend pattern:** a single Flask application object (`app.py`) with domain blueprints mounted under
  `/api`. No service/repository layers, no DI container: route functions call `db()` and domain functions
  directly. Each module is a singleton with module-level state/constants.
- **Frontend pattern:** one large orchestrator component (`App.tsx`, 467 lines) holds nearly all state and
  conditionally renders feature panels by a `tab` union type. No URL router — the only URL-driven states are
  `/reset-password?token=...`, `?s=<shareId>` (public read-only view), and `?rec=1` (login scene recording hook).
- **Not microservices, not serverless.** The Logreg FastAPI app is a parallel demo/analysis service, not
  integrated into Flask or the database.

## 2. Backend modules and responsibilities

| Module | Responsibility | Key exports / routes |
|---|---|---|
| `app.py` | Loads `backend/.env`, creates Flask app, registers blueprints, calls `init()`, JSON error handler for `/api/*`, static SPA hosting, `/api/variables`, `/api/analyze` | `app`, `GET /`, `GET /reset-password`, `GET /api/variables`, `POST /api/analyze` (admin/pelatih) |
| `auth.py` | JWT auth decorator, login, profile, password change, forgot/reset password, admin user CRUD, athlete list | `login_required(*roles)`, `/api/login`, `/api/profile` (GET/PUT), `/api/change-password`, `/api/forgot-password`, `/api/reset-password`, `/api/users` (GET/POST), `DELETE /api/users/<username>`, `/api/athletes` |
| `login_methods.py` | Phone OTP request/verify, Google/Facebook token verification, user linking/auto-create | `/api/otp/request`, `/api/otp/verify`, `/api/oauth/<provider>` |
| `db.py` | Engine selection, connection wrapper, idempotent schema creation + column back-fill, admin seed | `db()`, `init()`, `PostgreSQLConnection`, `PostgreSQLCursor` |
| `records.py` | Generic JSON-record CRUD keyed by `kind`, role rules, per-kind atlet scoping | `RULES`, `/api/records/<kind>` (GET/POST), `DELETE /api/records/<kind>/<id>` |
| `share.py` | Create/fetch public read-only report snapshot | `POST /api/share`, `GET /api/share/<sid>` |
| `report.py` | Render report to PDF (WeasyPrint → ReportLab fallback) | `POST /api/reports/pdf` and `/api/pdf` |
| `ml.py` | Scoring, classification labels, modular representations, LOO logistic-regression evaluation, EDA stats | `analyze(names, values, sexes)` |
| `variables.py` | Canonical list of 13 test variables: label, unit, direction, scale, input kind (stickman), input range, weight, elite `norm` | `VARIABLES` |
| `logreg.py` | Separate FastAPI app: train on CSV, return metrics/coefficients; predict one athlete | `POST /train`, `POST /predict` |
| `tasks.py` | Celery app + SMTP password-reset email task (optional) | `celery_app`, `send_password_reset_email` |
| `utils.py` | Phone normalisation to `+62...` | `norm_phone(raw)` |
| `templates/report.html` | Jinja2 template for WeasyPrint PDF | — |

## 3. Request lifecycle (Flask)

1. `app.py` loads `.env` (`dotenv`), creates `Flask(static_folder=../frontend/dist, static_url_path="")`,
   registers `auth_bp`, `login_bp`, `records_bp`, `share_bp`, `report_bp`, then `db.init()`.
2. `db.init()` ensures tables/columns exist (engine-specific SQL) and seeds `admin` when `users` is empty.
3. For `/api/*` requests, Flask routes to the blueprint endpoint. Protected endpoints are wrapped in
   `@login_required(...)`:
   - Reads `Authorization: Bearer ...` → `jwt.decode(...)`; failure → `401 {"error": "Silakan login terlebih dahulu."}`.
   - Role not in allowed list → `403 {"error": "Anda tidak punya akses."}`.
   - Sets `g.user = username`, `g.role = role`.
   - Queries `is_first_login`; if true and endpoint is not `auth.change_password` / `auth.profile` /
     `auth.update_profile` → `403 {"error": "...", "isFirstLogin": true}`.
4. Handlers read JSON via `request.get_json(silent=True) or {}`, validate, execute raw SQL using `?`
   placeholders, and return `jsonify(...)` with an Indonesian `error` message on failure.
5. Any uncaught exception on an `/api/*` path is caught by `@app.errorhandler(Exception)` (`app.py:24-31`),
   logged with traceback, and returned as JSON `{"error": str(e)}` with `e.code` if integer else 500.
6. Non-`/api` routes return `frontend/dist/index.html` via `app.send_static_file`. Note: only `/` and
   `/reset-password` are explicit; other deep paths are served by Flask's static handler if the file exists.

## 4. Data flow: scouting analysis

1. **Input (client):** `App.tsx` loads variable definitions from `GET /api/variables`, renders an editable
   table (`rows: Row[]` with `name`, `sex`, `full`, `birth`, `club`, `photo`, `v: (number|null)[]`).
   Sources: manual entry, `demo()` (deterministic LCG, 12 named athletes), or CSV upload (`upload()` splits
   lines by `;`/`,`, keeps rows with name + 13 numeric columns). Photos are read with `FileReader` as data URLs.
2. **Analyze (client → server):** `api.analyze(rows)` → `POST /api/analyze` with `{ rows: [{name, values}] }`
   (see CONCERNS: `sex` is currently dropped here). Server requires ≥6 rows of exactly `len(VARIABLES)`
   numbers. `analyze(names, values, sexes)` in `ml.py`:
   - Normalise each variable across the cohort (min–max, direction-aware) → cohort-relative score 0–100.
   - For variables with an elite `norm` (anthropometry, agility four-corner touch, vertical jump, VO2max
     by sex), compute z-score vs elite mean/sd → `clip(90 + 15·z, 0, 100)`; others use cohort score.
   - Weighted mean (`weight = v["w"]`, default 1) → total score 0–100 → label via thresholds
     `Elite ≥ 80`, `Advance ≥ 65`, `Intermediate ≥ 45`, else `Beginner`.
   - Modular representations: `orig` = raw values/normalised; `m2`/`m5`/`m7` = `round(value × sc) mod m`
     (optionally ÷ (m−1)).
   - For each representation, leave-one-out `StandardScaler → LogisticRegression(max_iter=2000)` trained on
     the other athletes' rule-based labels; accuracy = agreement with those labels. Highest accuracy wins
     (`best`); its LOO prediction becomes `prediction`; `recommended = prediction in {Advance, Elite}`;
     `support` from `DSS` map.
   - Returns `{athletes[], accuracy{}, best, eda[], levels, counts}`.
3. **Display (client):** `Result` stored in `App.tsx` state (`R`) and passed to:
   - `ProfileCarousel` (renders each athlete's card to a PNG via canvas, feeds `CircularCarousel`) +
     `ProfileSlider.Card` (detail card with radar chart, notes textarea, flip to biodata).
   - Basis table (raw/modular representations), ML panel (accuracy bars, EDA table, LOO predictions),
     `Compare` (up to 4 athletes on a level-ring selector + radar + score table, filter by club).
   - `PrintReport` (hidden A4 pages, radar canvas, shown only in `@media print`) and
     `POST /api/reports/pdf` for the server-side PDF download.
4. **Share:** `share()` → `POST /api/share` with `{result, notes, bio (photos stripped)}` → id → share dialog
   builds `location.origin/?s=<id>`; opening that URL skips login (`ro=true`), fetches `GET /api/share/<id>`,
   renders read-only.
5. **Notes/bio:** `notes` and `bio` never leave browser state except inside share/PDF payloads.

## 5. Data flow: generic records features

- `useRecords(kind)` (`frontend/src/useRecords.ts`) loads `GET /api/records/<kind>` on mount and exposes
  `add(body)` / `remove(id)` / `reload()`.
- `RecordPanel` (`components/RecordPanel.tsx`) renders a schema-driven form from a `Field[]` descriptor
  and a table of rows; delete button only for author or admin.
- `Features.tsx` defines one wrapper per feature:

| UI component | kind passed | Backend RULES entry | Notes |
|---|---|---|---|
| `Jadwal` | `jadwal` | staff write / all read | fields `hari, jam, lokasi, materi` |
| `Absensi` | `absensi` | all write / all read, atlet-scoped | for role atlet the server forces `data.atlet = username` (`records.py:55-56`), and listing hides other athletes' rows (`records.py:42-43`) |
| `Evaluasi` (Diskusi tab) | `Evaluasi Latihan` | **not in RULES** | mismatch → 404; backend has `diskusi` |
| `Catatan` | `catatan` | staff write / all read, atlet-scoped | `atlet` select from `/api/athletes`; `rpe, catatan` |
| `Periodesasi` | `periode` | staff write / all read | Gantt chart + form (`fase, mulai, selesai, fokus, intensitas`) |
| `Keuangan` (admin) | `kas` | admin only | summary tiles + bar/line Chart.js |
| `ClubRating` (admin) | `club` | all/all in RULES (UI admin-only) | horizontal bar chart of average rating |

- Server stores the posted JSON object verbatim in `records.data` (minus `id/author/created`), adding
  `atlet = g.user` for atlet-scoped kinds and atlet role.

## 6. Frontend composition

- **Entry:** `main.tsx` → `<LangProvider><App/></LangProvider>`.
- **Boot effects in `App.tsx`:** fetch `/api/variables` (also seeds one empty row); if `?s=` present, fetch
  shared report and enter read-only results view; when `session` exists, fetch `/api/profile`.
- **Gates in render order:** `/reset-password?token=` → reset form; no session & not read-only → `<Login>`;
  `session.isFirstLogin` → forced change-password form; otherwise dashboard shell.
- **Navigation:** `WheelNav` (OptionWheel, desktop rail) + `<select className="wheel-select">` (mobile) +
  role-specific dashboard cards (`dashboardCards`) + `tab` state. Tabs `out`, `ml`, `compare` require `R`
  (`go()` refuses with "ISI DATA." message otherwise). `compare` only for staff; `users`, `kas`, `club` only admin.
- **Role matrix (client):**
  - admin: all staff cards + `users`, `kas`, `club`.
  - pelatih: `in`, `out`, `compare`, `ml`, `lr`, `periode`, `catatan`, `jadwal`, `absensi`, `diskusi`, plus print/share actions.
  - atlet: `jadwal`, `absensi`, `catatan`, `periode`, `diskusi` only.
  Client gating is UX; server `login_required`/RULES is the actual control.
- **Central API wrapper (`api.ts`):** `call<T>(path, method, body)` adds `Content-Type` + Bearer token from
  `localStorage`; parses JSON; on `401` with a stored token clears `localStorage` and reloads the page;
  throws `Error(data.error)` on non-OK. `api.pdf` uses a separate blob fetch + anchor download.
- **i18n (`i18n.tsx`):** `LangProvider` + `useLang()` gives `t(key)`, `lang`, `setLang`; dictionary covers
  input table, report print labels, ML headings (ID/EN). Many feature strings remain hardcoded Indonesian.
- **Reusable pieces:** `Btn`, `ChartCanvas` (Chart.js lifecycle with destroy), `Stickman` (animated SVG pose
  per `variable.kind`), `ProfileMenu` (avatar + inline profile editor, browser canvas → WebP ≤512 px),
  `ProfileCarousel`/`ProfileSlider`, `PrintReport`, `LogregPanel`, and `components/ui/*` design widgets
  (`Aurora` WebGL background, `SpecularButton` WebGL glass button, `CircularCarousel`, `OptionWheel`,
  `auth-switch` login/OTP/forgot/social UI). `ImageDeck` + `gallery.ts` reference images that do not exist
  and are not mounted anywhere (dead code).
- **Login screen:** `Login.tsx` runs a scripted Web Animations timeline (reveal MOD ▪ SPORT hero with
  shuttlecock image `/media/shuttlecock-loop.jpg`), respects `prefers-reduced-motion`, exposes
  `window.__recVideo(t)` when `?rec=1`, and opens `auth-switch` overlay for password / OTP / forgot /
  Google / Facebook / (Instagram, Twitter buttons exist; server returns 501).
- **Styling architecture:** class names are global (e.g. `glass`, `page`, `pcar`, `rp-*`, `pm-*`, `cw-*`,
  `as-*`); dynamic values passed as inline CSS custom properties (`--c`, `--role-accent`, `--ring`, etc.);
  print layout lives in `@media print` blocks in `styles.css`.

## 7. Key design decisions observable in code

- Username (not numeric id) is the identity key everywhere (`users.username` PK, records `author`,
  shares/notes by index in client state).
- Records are a single generic JSON table with a hardcoded role matrix in code rather than per-feature tables.
- ML classification is rule-based (weighted elite/cohort scores + thresholds); "logistic regression" is
  used as an agreement check/visualisation (LOO in `ml.py`, held-out split in `logreg.py` on synthetic CSV).
- All analysis state is in browser memory; nothing about analyses is persisted server-side except shared
  snapshots and uploaded profile photos.
- Database compatibility is achieved by hand-written dual SQL paths inside `db.py` plus `?` placeholder
  rewriting, not by an ORM.
