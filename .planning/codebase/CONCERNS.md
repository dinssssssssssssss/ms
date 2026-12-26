# Concerns — Tech Debt, Bugs, Security, Fragile Areas

> Scope: code under `ms/`; paths relative to the project root. Severity: **P0** breaks a user-facing flow
> or auth; **P1** likely bug / security weakness; **P2** tech debt or maintainability; **P3** hygiene.
> Line numbers refer to the `ms/` source tree at commit `0e125bd`.

## P0 / P1 — Functional bugs & broken flows

1. **Diskusi tab always fails (kind mismatch).** `Evaluasi` (the Diskusi tab component) calls
   `useRecords("Evaluasi Latihan")` (`ms/frontend/src/components/Features.tsx:36`), but backend `RULES` defines
   only `"diskusi"` (`ms/backend/records.py:18`), so `GET/POST /api/records/Evaluasi%20Latihan` returns
   `404 {"error":"Jenis data tidak dikenal."}`. The whole Diskusi feature is unusable for all roles.
2. **Athlete sex is never sent to `/api/analyze`.** `api.analyze` maps rows to `{name, values}`
   (`ms/frontend/src/api.ts:36`), dropping `r.sex`. Backend `analyze()` defaults missing sexes to `putra` via
   `norm_sex(None)` (`ms/backend/ml.py`), so female athletes are scored against male VO2max norms and
   returned `sex: "putra"`. `backend/CHANGES.md` claims sex is sent per row. `App.tsx` already keeps
   `sex` on each `Row` — the fix is to include it in the analyze payload.
3. **README drift / missing build.** README says frontend build output exists in `ms/frontend/dist`, but
   `dist/` is gitignored and absent after clone; `app.py` serves that folder for `/` and static assets, so
   `python app.py` → `http://localhost:5001` shows an error until `npm run build` is run. README also says
   `export SECRET_KEY="isi-rahasia"`, while the primary variable in code/`.env.example` is `JWT_SECRET`
   (`auth.py` supports both, `JWT_SECRET` first).
4. **Weak default JWT secret.** `JWT_SECRET` falls back to hardcoded `"ganti-secret-ini"` (`auth.py:17`);
   any deployment that forgets the env var can have admin tokens forged. `app.run(debug=True)` in `app.py` is
   the only entry point (Werkzeug debugger risk if exposed; no gunicorn/wsgi config).
5. **SQLite vs PostgreSQL schema drift on `users.email`.** PostgreSQL creates `users` with `email text unique`
   (`db.py:74`); SQLite creates `users(username, pw, role, name)` and then adds a plain `email text` column
   (`db.py`) with **no uniqueness**. `add_user`'s duplicate-email catch only works on PostgreSQL; in SQLite
   duplicate emails are accepted, which later makes `lower(email)=?` lookups (`forgot-password`, OAuth link)
   ambiguous.
6. **PostgreSQL breaks record listing on datetime slicing.** `records.created` is `timestamp default current_timestamp`
   in PostgreSQL, so psycopg returns a `datetime` object; `records.py` formats it as `row["created"][:16]`,
   which raises `TypeError: 'datetime.datetime' object is not subscriptable` → every
   `GET /api/records/<kind>` returns 500 on PostgreSQL. In SQLite the column is untyped/text, so slicing works.
7. **Public share links are unauthenticated, unrevocable, and short.** `shares.id = secrets.token_urlsafe(6)`
   (~8 chars / 48 bits, `share.py:24`), `GET /api/share/<sid>` is public, no expiry or delete endpoint. Shared
   payload includes athlete names, birth dates, clubs, notes (only photos are stripped client-side at
   `App.tsx`). Anyone with or guessing a link can read it forever.
8. **JWT lifecycle weaknesses.** 7-day tokens with no server-side revocation or refresh; logout is only
   `localStorage.clear()` (`App.tsx`); tokens live in `localStorage` (XSS-readable); password change/reset
   does not invalidate old tokens. `login_required` indexes `d["role"]` / `d["username"]` directly
   (`auth.py`), so a validly-signed token missing those claims raises `KeyError` → 500.
9. **Default/fallback passwords.** Seed admin defaults to `admin123`, new users without a password fall back
   to `DEFAULT_USER_PASSWORD` or `admin123`, and the admin UI's password field is optional. First-login forced
   password change mitigates but the window and shared default remain risky.

## P1 — Security hardening gaps

10. **Unvalidated generic records payloads.** `create_record` stores arbitrary JSON for an allowed kind
    (`records.py`) with no size limit, schema, or rate limit. `club` and `absensi` are writable by `atlet`
    in `RULES` even though the UI only exposes them to admin/self — an atlet token can post arbitrary `club`
    ratings. `Keuangan` math trusts client-sent `tipe`/`jumlah`, and `jumlah` arrives as `Number()` of
    arbitrary input.
11. **Profile photo stored inline with generous cap.** `PUT /api/profile` accepts up to 10 MB base64 image
    (magic-byte checked) and stores the data URL in `users.photo`; every `GET /api/profile` returns it. Large
    repeated uploads bloat the row/DB and responses; no image dimension/re-encode server-side (client does
    that only for ProfileMenu uploads).
12. **Anti-enumeration is partial.** Login returns the same message for bad user/password (good), forgot-password
    returns a uniform response (good), but there is no rate limiting on `/api/login`, `/api/forgot-password`,
    `/api/reset-password`, `/api/oauth/*` (only OTP has DB throttle: 60 s resend, 5 attempts).
13. **Error handler exposes raw exception text.** `app.py:24-31` returns `str(e)` to clients for any `/api`
    error (500s can leak SQL/DB messages). `app.logger.exception` logs full tracebacks (good) but the client
    response should be generic.
14. **Logreg FastAPI service has no auth and wildcard CORS** (`logreg.py:15`), listens only on 127.0.0.1 by
    default usage but is hardcoded in the browser bundle (`LogregPanel.tsx:7`); if bound to a public interface
    anyone can train/predict and read the CSV-derived metrics. Model is module-global mutable state.
15. **Celery/Redis default path.** With `celery` installed (it is in `requirements.txt`), `tasks.celery_app`
    is always created and `forgot-password` enqueues the reset-email task to `REDIS_URL`
    (`redis://localhost:6379/0` default); without Redis the send fails and the exception path prints the reset
    token to **server stdout** (same fallback as dev). That is intended as a dev aid but a production footgun
    (tokens in logs), triggered on every `/api/forgot-password` call for a registered email.

## P1/P2 — ML & data correctness

16. **Rule-based labels and LOO accuracy are circular.** `ml.py` computes labels from weighted scores that
    include cohort min–max normalisation, then trains logistic regression to predict those same labels with
    LOO and reports agreement percentage as "accuracy". It measures self-consistency, not real-world validity;
    cohort-relative variables (`norm: None`: speed, reaction, serve, return, rally, attack, defense, match
    result, unforced error — 9 of 13 variables) make scores depend on who else is in the batch, so the same
    athlete scores differently in another cohort.
17. **Thresholds/norms are acknowledged assumptions.** `THRESHOLDS = ((80,"Elite"),(65,"Advance"),(45,"Intermediate"))`,
    `TOP=90`, `SLOPE=15` (`ml.py`) and elite norms in `variables.py` are marked "INI ASUMSI, sesuaikan"
    (`CHANGES.md`). `logreg.py` trains on `data_atlet.csv`, which is explicitly synthetic. Any product
    decision relying on levels should treat these as tunable defaults.
18. **Backend/frontend naming duplication.** Level order/colours (`ms/frontend/src/levels.ts`), variable count
    assumptions (CSV requires 13 numeric columns; `App.tsx` demo assumes `v.r` etc.), and report labels exist
    in both places; changing `VARIABLES` length affects CSV import, demo generator, and `logreg.py` feature
    list (`FEATURES` hardcodes 6 features unrelated to `VARIABLES` 13) — no test catches drift.
19. **`logreg.py` binary-class coefficient path.** For 2-class data it stacks `[-coef, coef]` and maps to
    `class_names`; only exercised with the 4-class synthetic CSV. `ORDER` mapping for unseen class names is ad-hoc.

## P2 — Tech debt & maintainability

20. **Huge/dense files.** `ms/frontend/src/components/ui/CircularCarousel.tsx` (976 lines),
    `ms/frontend/src/App.tsx` (~441), `ui/Aurora.tsx` (481), `ui/SpecularButton.tsx` (410),
    `ms/frontend/src/styles.css` (~840), `Features.tsx` (~282). `App.tsx` mixes session gating, forms, data
    entry, results, admin (orchestration in one component).
21. **`// @ts-nocheck` on two UI files** (`ui/OptionWheel.tsx:1`, `ui/SpecularButton.tsx:1`) and `any` casts
    in `social.ts`; no lint/format config, unused imports remain (e.g. `Printer`, `Share2`, `LogOut` are
    imported in `App.tsx` but never used; `ProfileSlider` default export unused; `ImageDeck.tsx` unused and
    points to non-existent `/images/card-*.jpg`).
22. **Duplicated helper logic.** `norm()` is defined in `ms/frontend/src/util.ts` and again locally in
    `ProfileSlider.tsx` and `PrintReport.tsx`; username/role gating repeated in `App.tsx`.
23. **Stale/misleading files in repo.** `ms/backend/modsportweb` (stray empty file),
    `ms/backend/Downloads.code-workspace` (paths to non-existent `../../badminton-scouting 3`),
    `ms/backend/README.md` (one line "# MODSPORTSAPK"), `ms/backend/skills-lock.json` (skill-install artifact,
    unrelated to app), `ms/backend/CHANGES.md` partially stale (claims sex sent), README claims dist committed.
    `OptionWheel.tsx` `DEFAULT_ITEMS` lists legacy menu names ("logistic regression", "keuangan", ...).
    The root also holds `ms.7z` (archive of the project) and a nested `.git` inside `ms/`.
24. **No migrations.** Schema evolves by `CREATE TABLE IF NOT EXISTS` + ad-hoc `ALTER TABLE ADD COLUMN`
    loops with engine-specific SQL duplicated (`db.py`); no version tracking, no rollback, no seed migration
    for existing rows (renames/type changes won't propagate).
25. **`db()` SQLite connections leak.** `with db() as c:` on a sqlite3 connection commits/rolls back but does
    **not close** it (sqlite3 context-manager semantics); read paths (`db().execute(...)`) never close either
    → file handles accumulate until GC. PG adapter's `__exit__` does close.
26. **SQLite/PG behaviour differs further:** SQLite `email` column lacks the unique constraint; `db.py` PG
    adapter rewrites only `?` → `:pN` by `str.replace` (a literal `?` in SQL text would be corrupted);
    `information_schema` query runs per column per `init()`.
27. **`requirements.txt` unpinned floors** (`>=` only, no lock/hash) and includes unused `bcrypt`; heavy
    optional native deps (weasyprint → GTK/pango on some OSes, psycopg, celery/redis) make install fragile.
    `report.py` has a macOS-only dyld workaround; Windows/Linux rely on the ReportLab fallback.
28. **`utils.py:norm_phone`** only normalises Indonesian `0`/`62`/`00` prefixes to `+62` but accepts any
    `+\d{8,15}`; no libphonenumber validation — fine for scope but worth knowing.
29. **No automated tests / CI / linters** (see TESTING.md). All verification is manual; only `tsc --noEmit`
    gates anything.
30. **Sparse history.** The `ms/` repo has only 3 commits (initial fullstack refactor, codebase map doc,
    learnship setup); root project repo is freshly initialized and empty of app code — no blame/history for
    app regressions, no branches/tags/releases; README and CHANGES are the only docs.

## P3 — Hygiene / notes for the planner

31. **`ms/frontend/dist` and `node_modules` absent after clone** — any task that starts the app must build
    (`npm install && npm run build`) first; Vite dev mode needs the Flask backend running for `/api`.
32. **`.env.example` contains weak placeholder credentials** (default admin/user passwords, sample DB URL
    with password placeholder, sample SMTP app password). No real `.env` is committed — keep it that way.
33. **Project naming varies:** "MODSPORTS" (UI), "ModSport"/"MODSPORT" (title, email subject, files
    `modsportweb`), "badminton-scouting-ui" (`package.json`), "Ekosistem Talent Scouting Badminton Kota
    Semarang" (README). Not a bug, but search-friendly to know.
34. **Frontend i18n is partial:** `i18n.tsx` covers input/print/ML headings; most feature panels (Features,
    Compare, LogregPanel, ProfileMenu, auth-switch, PrintReport status strings) are hardcoded Indonesian. The
    ID/EN toggle switches only part of the UI.
35. **Accessibility details already present** (dialog roles, aria-labels, reduced-motion CSS/JS), but some
    icon-only buttons lack labels, modals don't trap focus, and the WebGL components have no non-canvas fallback
    for `Aurora`/`SpecularButton` beyond CSS opacity. Verify when touching login.
36. **`Login.tsx` recording hook** (`?rec=1`, `window.__recVideo`) and long scripted WAAPI timeline are
    intentionally fragile visual code — do not refactor casually; it is the first screen every user sees and
    respects `prefers-reduced-motion` and resize cancellation.

## Fragile areas — tread carefully

- **Scoring semantics** (`ms/backend/ml.py`, `ms/backend/variables.py`): any change to `TOP/SLOPE`, thresholds,
  `weight`, `dir`, `sc`, or `norm` changes every athlete's label/recommendation; `logreg.py` metrics depend on
  separate CSV data. No tests protect these.
- **Record kind names & role matrix** (`records.py:RULES`): backend and frontend must agree (the Diskusi bug
  is exactly a mismatch); quoted kinds are case/space sensitive (`"Evaluasi Latihan"`).
- **JWT/claims contract:** token fields `username`, `role`, `iat`, `exp` are duplicated in `auth.py` and
  `login_methods.py`; `login_required`, `/api/profile`, records scoping, and frontend `Session` all depend on them.
- **Dual-engine SQL:** any new SQL must work in SQLite and the PG adapter (`?` placeholders, no SQLite-only
  syntax like `INSERT OR IGNORE`; `AUTOINCREMENT` table DDL only in the SQLite branch).
- **Report/print layout:** `PrintReport.tsx` + `styles.css` `@media print` + `report.py` template/ReportLab
  fallback are three separate render paths; changes to one won't automatically match the others.
- **Login hero animation + WebGL components** (`Login.tsx`, `ui/Aurora.tsx`, `ui/SpecularButton.tsx`,
  `ui/OptionWheel.tsx`, `ui/CircularCarousel.tsx`): high-line-count, low-type-safety, hard to verify without
  a browser; changes can silently break onboarding/navigation.
