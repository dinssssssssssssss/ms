# Tech Stack — MODSPORTS (Ekosistem Talent Scouting Badminton Kota Semarang)

> Scope: source code lives under `ms/` (a nested git repo inside this project root). Paths below are
> relative to the **project root** (`C:\Coding\Izzzzzzzzzzzzzzz`).

## Overview

- **Project type:** Full-stack monorepo (Flask REST API + static-served React SPA), plus a second optional
  FastAPI service for a standalone logistic-regression demo panel.
- **Source location:** `ms/` (nested repo with its own `.git` and `.planning/`); `ms.7z` at the root is an
  archive copy. Root repo was initialized separately for learnship planning.
- **Languages:** Python 3 (backend), TypeScript + TSX (frontend), CSS, SQL (SQLite / PostgreSQL).
- **UI language:** Indonesian (primary), partial English toggle via `ms/frontend/src/i18n.tsx`.

## Backend (Python, `ms/backend/`)

- **Runtime / server:** Flask dev server (`ms/backend/app.py` → `app.run(debug=True, port=5001)`).
  No WSGI server (gunicorn/uwsgi) is declared; `ms/backend/nginx.conf` is a sample reverse-proxy config
  expecting a backend on `127.0.0.1:5001`.
- **Dependency manifest:** `ms/backend/requirements.txt` (16 packages, lower-bound pins only, no lock file,
  no `pyproject.toml`/`setup.py`, no declared Python version).

| Package | Declared | Used for |
|---|---|---|
| flask | >=3.0 | HTTP API, blueprints, static serving |
| numpy | >=1.26 | Scoring math in `ml.py` |
| scikit-learn | >=1.4 | `StandardScaler` + `LogisticRegression` (`ml.py`, `logreg.py`) |
| fastapi | >=0.110 | Separate regression service (`logreg.py`) |
| uvicorn | >=0.29 | Runs `logreg:app` on port 8000 |
| pandas | >=2.0 | CSV loading in `logreg.py` |
| python-dotenv | >=1.0 | Loads `ms/backend/.env` at app start |
| PyJWT | >=2.8 | HS256 access tokens (`auth.py`, `login_methods.py`) |
| SQLAlchemy | >=2.0 | Raw-connection adapter for PostgreSQL (`db.py`) |
| psycopg[binary] | >=3.1 | PostgreSQL driver |
| Jinja2 | >=3.1 | HTML template for PDF report (`templates/report.html`) |
| weasyprint | >=61.0 | Primary HTML→PDF renderer (`report.py`, optional at runtime) |
| reportlab | >=4.2 | Fallback PDF renderer when WeasyPrint native libs are missing |
| celery | >=5.3 | Password-reset email task (`tasks.py`, optional at runtime) |
| redis | >=5.0 | Celery broker (`REDIS_URL`) |
| bcrypt | >=4.1 | Declared but not imported anywhere in the repo |

## Frontend (TypeScript, `ms/frontend/`)

- **Build tool:** Vite 5.4.21 (`@vitejs/plugin-react` 4.7.0), TypeScript 5.9.3.
- **Scripts (`ms/frontend/package.json`):** only `dev` (`vite`) and `build` (`tsc --noEmit && vite build`).
  No `test`, `lint`, `format`, or `preview` scripts.
- **Package manager:** npm with `package-lock.json` (lockfileVersion 3).
- **Compiler config (`ms/frontend/tsconfig.json`):** target ES2020, `jsx: react-jsx`, module ESNext,
  moduleResolution bundler, `strict: true`, `noEmit: true`, `skipLibCheck: true`; includes `src` only.
- **Vite config (`ms/frontend/vite.config.ts`):** React plugin; dev proxy `/api` → `http://localhost:5001`.

| Package | package.json | Locked version | Used for |
|---|---|---|---|
| react / react-dom | ^18.3.1 | 18.3.1 | UI runtime |
| chart.js | ^4.5.1 | 4.5.1 | Radar/bar/doughnut charts (`ChartCanvas`, `PrintReport`, `LogregPanel`) |
| framer-motion | ^14.9.1 | 14.9.1 | Animations (`Features.tsx`, `ProfileMenu.tsx`) |
| lucide-react | ^0.460.0 | 0.460.0 | Icons |
| vite | ^5.4.0 | 5.4.21 | Dev server + build |
| @vitejs/plugin-react | ^4.3.0 | 4.7.0 | React fast refresh / JSX transform |
| typescript | ^5.4.0 | 5.9.3 | Type checking |
| @types/react / @types/react-dom | ^18.3.0 | 18.3.31 (react) | Types |

- **Styling:** no CSS framework. One global stylesheet `ms/frontend/src/styles.css` (~840 lines, CSS custom
  properties in `:root`, `@media print` and responsive breakpoints) plus per-component CSS files inside
  `ms/frontend/src/components/ui/` (Aurora, auth-switch, CircularCarousel, OptionWheel, SpecularButton).
- **Fonts:** self-hosted Inter (`/fonts/InterVariable.ttf`, `@font-face` in `styles.css`); `index.html`
  also loads Google Fonts `Lexend Zetta` + `Raleway` over the network.
- **State management:** React local state + one context (`LangProvider`/`useLang` in `i18n.tsx`);
  no router (`App.tsx` switches views via a `tab` state union), no data-fetching library, no Redux/Zustand.
- **Design-system components:** `ms/frontend/src/components/ui/` holds adapted WebGL/canvas widgets
  (`Aurora` background, `SpecularButton` glass button, `OptionWheel` nav, `CircularCarousel` 3D carousel,
  `auth-switch` login). `OptionWheel.tsx` and `SpecularButton.tsx` carry `// @ts-nocheck`.

## Data storage

- **Default:** SQLite file `ms/backend/scouting_v3.db` (auto-created by `db.init()`, gitignored via `*.db`).
- **Optional:** PostgreSQL when `DATABASE_URL` starts with `postgresql` — accessed through the hand-written
  `PostgreSQLConnection` adapter in `db.py` (SQLAlchemy Core `text()` with `?` → `:pN` rewriting).
- **Schema management:** no migrations tool; `CREATE TABLE IF NOT EXISTS` + `PRAGMA table_info` /
  `information_schema.columns` column back-fill inside `db.init()`.
- **Uploads:** profile photos stored as base64 data URLs in `users.photo`; athlete photos used for
  analysis/report are client-side only (canvas data URLs, never uploaded to the server).

## Environment variables

- **Backend (`ms/backend/.env.example`, loaded from `ms/backend/.env`):**
  `JWT_SECRET` (code also accepts `SECRET_KEY`), `DATABASE_URL`, `REDIS_URL`, `ADMIN_PASSWORD`,
  `DEFAULT_USER_PASSWORD`, `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`,
  `SMTP_FROM`, `SMS_WEBHOOK_URL`, `SMS_WEBHOOK_TOKEN`, `OTP_DEV_ECHO`, `GOOGLE_CLIENT_ID`,
  `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `SOCIAL_AUTO_CREATE`.
- **Frontend (`ms/frontend/.env.example`):** `VITE_GOOGLE_CLIENT_ID`, `VITE_FACEBOOK_APP_ID`.

## Absent tooling (do not assume it exists)

- No test framework or test files (no pytest/vitest/jest/playwright configs).
- No ESLint / Prettier / Ruff / Black configuration, no editorconfig, no pre-commit hooks.
- No CI workflows (`.github/` absent), no Dockerfile, no Makefile, no license file.
- No frontend router, no API schema/OpenAPI client, no database migration framework.
- Built frontend output (`ms/frontend/dist/`) is **not committed** (ignored in `ms/.gitignore`), even though
  `ms/README.md` says build output is already present; it must be produced with `npm run build`.
- `ms/backend/README.md` is a one-line placeholder ("# MODSPORTSAPK").
