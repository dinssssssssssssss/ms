# Conventions — Code Style, Patterns, Idioms, What to Avoid

> Scope: code under `ms/`; paths relative to the project root. The codebase is compact and pragmatic:
> small Python modules with raw SQL, and a React SPA centered on `App.tsx` with a global stylesheet.
> Follow the existing idioms rather than introducing new frameworks.

## 1. Backend (Python / Flask, `ms/backend/`)

- **Blueprint per domain, all named `bp`** with `url_prefix="/api"` (except `records.py` which uses
  `/api/records`). Register in `app.py` tuple `(auth_bp, login_bp, records_bp, share_bp, report_bp)`.
- **Route decorators** use `@bp.get/post/put/delete("/path")`. Every non-public route takes
  `@login_required()` or `@login_required("admin", "pelatih")` (roles are varargs; empty = any logged-in role).
- **Auth context:** read `g.user` and `g.role` inside handlers; never trust a username from the request body
  for identity (only admin `DELETE /api/users/<username>` uses a path parameter).
- **Request parsing:** always `request.get_json(silent=True) or {}` (never bare `request.json`), then
  `.strip()` strings; defaults via `(d.get("x") or "")`.
- **Validation & errors:** return `jsonify(error="<Indonesian sentence>"), 4xx`. Status usage observed:
  400 invalid input, 401 unauthenticated/bad credentials/bad OTP, 403 wrong role or first-login gate,
  404 unknown record kind / missing share / missing user, 429 OTP resend throttle, 501 unconfigured
  social provider. Success is `jsonify(...)` or `jsonify(ok=True)`; error bodies always `{error: str}`.
- **DB access:** `from db import db`; reads `db().execute("select ... where x=?", (v,)).fetchone()/.fetchall()`
  (rows are dict-like `sqlite3.Row` or `dict` from the PG adapter); writes inside
  `with db() as c: c.execute(...)`. Keep `?` placeholders — the PG adapter rewrites them to `:pN`.
  Never interpolate user input into SQL (the only f-strings in SQL are fixed identifiers in `db.init()`).
- **Uniqueness / integrity errors:** caught by string match on the exception
  (`"unique" in str(exc).lower() or "integrity" in ...`) → 400 with an Indonesian message.
- **JSON columns:** `records.data` and `shares.data` are `json.dumps(...)` text; read with `json.loads(row["data"])`.
- **Time:** `datetime.now(timezone.utc)`; store `.isoformat()`; compare parsed values with UTC-aware datetimes.
- **Secrets / config:** read via `os.environ.get(...)` at import time (e.g. `JWT_SECRET`, `DATABASE_URL`,
  `OTP_DEV_ECHO == "1"`); `.env` loaded once in `app.py` from `ms/backend/.env` via `python-dotenv`.
  Document new variables in `ms/backend/.env.example`.
- **Comments & messages:** Indonesian, concise; docstrings in Indonesian where present (`db.py`, `login_methods.py`,
  `utils.py`, `ml.py`).
- **Module constants:** `UPPER_SNAKE_CASE` at top of module (`RULES`, `VARIABLES`, `THRESHOLDS`, `OTP_TTL`, `REPS`).
- **ML domain vocabulary:** `label` = rule-based level, `prediction`/`logreg` = model output, `recommended` =
  prediction in `{"Advance", "Elite"}`, `scores` = 0–100 per variable, `reps` = `orig|m2|m5|m7`,
  `total score` = weighted mean of scores. Keep the four level names exactly `Beginner`, `Intermediate`,
  `Advance`, `Elite`.

### What NOT to do in backend
- Don't add a route without `@login_required(...)` unless it is genuinely public (login, OTP, OAuth, reset,
  share GET, `/api/variables`).
- Don't bypass `db()` by opening `sqlite3.connect` elsewhere; don't use SQL syntax only one engine supports
  without adding the other branch in `db.init()`.
- Don't put literal `?` characters inside SQL string text (the PG adapter replaces the first `?` blindly).
- Don't assume `email` is unique/validated in SQLite — only PostgreSQL's `users` table has the UNIQUE constraint.
- Don't rely on `with db() as c:` to close SQLite connections (it commits/rolls back only).
- Don't add hardcoded hosts/ports in new modules unless unavoidable; existing smell: `LogregPanel.tsx` API URL.

## 2. Frontend (React + TypeScript, `ms/frontend/`)

- **Components:** function components with hooks only. Default export for standalone files
  (`ChartCanvas`, `RecordPanel`, `Login`, `PrintReport`, `ProfileCarousel`, `ProfileMenu`, `LogregPanel`);
  named exports for the grouped feature panels in `Features.tsx` (`Jadwal`, `Absensi`, `Catatan`,
  `Periodesasi`, `Compare`, `Keuangan`, `ClubRating`, `Users`, …).
- **Types:** shared interfaces live in `src/types.ts`; import with `import type { ... } from "../types"`.
  Props are inline interfaces named `Props` or `P`; avoid `any` (only `social.ts` and the `@ts-nocheck` ui files
  escape strictness). `tsc --noEmit` (run by `npm run build`) is the de facto type gate.
- **API calls:** go through `api` in `src/api.ts` (add new methods there; it prefixes `/api`, attaches the
  Bearer token from `localStorage.getItem("token")`, and handles 401 by clearing storage + reload).
  Never scatter raw `fetch("/api/...")` calls in components (exceptions already present: `api.pdf` inside
  `api.ts`, and `LogregPanel.tsx` which talks to the separate FastAPI service).
- **API results to UI:** store the returned object in component state; surface failures by setting a message
  string rendered as `<div className="msg" role="alert">` or the global `toast` in `App.tsx` (Indonesian text).
- **Records features:** use `useRecords(kind)` + `<RecordPanel fields={[...]} rec={rec} canWrite={...} me={me} role={role} />`
  and declare fields as `Field[]` (`text|number|date|time|select|textarea`, `options`, `optional`).
  For a new kind, add the backend `RULES` entry too.
- **Charts:** use `ChartCanvas` (handles `new Chart` + `destroy()` on config identity change) and memoise the
  config with `useMemo`. Charts used: radar (performance profile), bar/line (keuangan), horizontal bar (club),
  doughnut (logreg probabilities). Import `chart.js/auto` in components that don't go through `ChartCanvas`.
- **Icons:** `lucide-react` components sized `size={14..26}`. Buttons use `Btn` (`icon`, `title`, `sub`,
  `variant="dark"|"light"`).
- **Styling:** put styles in `src/styles.css` (or the component's own `.css` for `components/ui/*`); use global
  class names with the existing prefixes; pass runtime values via inline CSS custom properties
  (`style={{ "--c": color } as CSSProperties}`). No CSS-in-JS library, no Tailwind, no CSS modules.
- **Accessibility idioms already used:** `aria-label` on icon-only buttons, `aria-modal`/`role="dialog"` on
  overlays, `aria-pressed` on toggles, `:focus-visible`/labeled inputs, `prefers-reduced-motion` handling in
  `Login.tsx` and several CSS blocks. Keep these for new interactive UI.
- **i18n:** add both `id` and `en` entries in `i18n.tsx` `D` and call `t("key")`; note much UI copy is still
  hardcoded Indonesian, so match the surrounding component's existing language behaviour rather than mixing both.
- **Local storage keys:** `token`, `session`, `lang` (only these three are used). `logout` clears everything.
- **Animations:** CSS keyframes/transitions in `styles.css`; framer-motion (`motion.*`, `AnimatePresence`) in
  `Features.tsx`/`ProfileMenu.tsx`; Web Animations API timeline in `Login.tsx`.
- **Formatting:** 2-space indent, double quotes and semicolons in core files (`App.tsx`, `api.ts`,
  `Features.tsx`, `Login.tsx`); single quotes / no semicolons only in the adapted `components/ui/*` files —
  match the file you're editing. Long single-line JSX expressions are common in `App.tsx`/`Features.tsx`.

### What NOT to do in frontend
- Don't introduce a router, global state library, or CSS framework for a small change; the app is
  deliberately a single `App.tsx` state machine with a `Tab` union.
- Don't add `any` or another `@ts-nocheck`; don't remove existing type annotations.
- Don't forget to add new tabs to **all four** places in `App.tsx`: `Tab` union, `dashboardCards`
  per role, `wheelItems`, and the render block; plus role gating if needed.
- Don't expect `npm run lint` / `npm test` — they don't exist. Only `npm run build` verifies anything.
- Don't assume `/images/card-*.jpg` exist (only `README.txt` is in `public/images`); `gallery.ts`/`ImageDeck.tsx`
  are unused.
- Don't reference the current analysis result (`R`) in a new panel without guarding for `null` — users can
  reach tabs before running analysis (the `go()` guard only blocks `out`, `ml`, `compare`).

## 3. Cross-cutting conventions

- **Identity:** username string is the key in sessions, records, athletes lists, and `ProfileMenu`.
- **Roles:** `admin` ⊃ `pelatih` ⊃ `atlet` in capability, but frontend uses `staff = role !== "atlet"` and
  explicit `role === "admin"` checks; backend repeats explicit role lists per route.
- **Indonesian domain language** in UI and messages (e.g. "Gagal membuat PDF", "Password baru minimal 8 karakter",
  "Anda tidak punya akses"); keep error text Indonesian for consistency.
- **Dates:** profile `birth` validated as `YYYY-MM-DD`; `<input type="date">` in forms; display via
  `toLocaleDateString("id-ID" | "en-GB")`.
- **Testing/verification before finishing a change:** run `npm run build` in `ms/frontend/` (type check + bundle)
  and manually start `python app.py` from `ms/backend/` to smoke-test API/UI (there is no automated test suite).
- **Changelog habit:** `ms/backend/CHANGES.md` records backend behavior changes in Indonesian bullets — update it
  for notable backend/ML changes.
