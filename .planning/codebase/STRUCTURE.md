# Structure — Directory Layout & Where Things Live

> Target codebase: `ms/` (nested git repo, from `dinssssssssssssss/ms`, branch `main`). Paths below are
> relative to the current project root. Mapping target = the `ms/` source tree.

## Top level (project root)

```
<project root>/
├── .git/                      # root git repo initialized by learnship (empty of app code)
├── .gitignore                 # ignores .opencode/
├── .planning/                 # root learnship state (config.json, codebase/, research/)
├── ms.7z                      # compressed archive of the ms project (1.1 MB)
└── ms/                        # the application repo — nested .git + its own .planning/ (pre-existing)
    ├── .gitignore             # ignores __pycache__, *.pyc, *.db, .env, venv, node_modules, dist, .DS_Store, .opencode/
    ├── .planning/             # pre-existing map from the nested repo (codebase/, research/, config.json)
    ├── .vscode/settings.json  # Python venv env-manager hint for VS Code
    ├── README.md              # project overview, run steps, roles, share/profile notes (some drift from code)
    ├── backend/               # Flask API + ML + standalone FastAPI logreg service
    └── frontend/              # React 18 + TypeScript + Vite SPA
```

`ms/` contains its own `.git` history (3 commits: `0e125bd refactor project structure to fullstack`,
`e6488fd docs: map existing codebase`, `aea8b23 chore: initialize learnship project setup`).

## ms/backend/ (21 tracked files)

| Path | Lines | Purpose |
|---|---|---|
| `ms/backend/app.py` | 63 | Flask entry: dotenv, app + static folder, blueprint registration, `init()`, JSON error handler, `/api/variables`, `/api/analyze`, SPA routes `/` & `/reset-password` |
| `ms/backend/auth.py` | ~240 | `login_required` decorator; login, profile GET/PUT, change/forgot/reset password, admin users CRUD, `/api/athletes` |
| `ms/backend/login_methods.py` | ~155 | OTP request/verify, Google & Facebook token verification, OAuth login/linking, SMS sender |
| `ms/backend/db.py` | ~124 | `db()` engine switch (SQLite / PostgreSQL adapter), `init()` schema + seeds |
| `ms/backend/records.py` | 62 | Generic records CRUD and `RULES` role matrix |
| `ms/backend/ml.py` | ~100 | Scoring, labels, modular reps, LOO logistic regression, EDA |
| `ms/backend/variables.py` | 28 | `VARIABLES` — 13 test variables with unit/dir/sc/kind/range/weight/norm |
| `ms/backend/logreg.py` | ~100 | Standalone FastAPI service (`/train`, `/predict`) reading `data_atlet.csv` |
| `ms/backend/report.py` | ~90 | PDF generation endpoint (WeasyPrint → ReportLab fallback) |
| `ms/backend/share.py` | 27 | Public read-only report share create/get |
| `ms/backend/tasks.py` | 25 | Optional Celery app + SMTP reset-email task |
| `ms/backend/utils.py` | 11 | `norm_phone()` → `+62...` normaliser |
| `ms/backend/templates/report.html` | 33 | Jinja2 HTML template for WeasyPrint PDF |
| `ms/backend/data_atlet.csv` | 161 | Synthetic training dataset: `speed,agility,power,endurance,serve_accuracy,return_accuracy,status` (160 rows, 4 classes) |
| `ms/backend/requirements.txt` | 16 | Python deps (floors only) |
| `ms/backend/.env.example` | 19 | Documented env vars with placeholder values |
| `ms/backend/nginx.conf` | 18 | Sample nginx upstream (`127.0.0.1:5001`, `modsport.local`) |
| `ms/backend/CHANGES.md` | 23 | Author's changelog: levels, elite norms, OTP/social login, records fix |
| `ms/backend/README.md` | 1 | Stub: `# MODSPORTSAPK` |
| `ms/backend/skills-lock.json` | 12 | Skill-install artifact (stageshow skill from `benjitaylor/skills`) — not app config |
| `ms/backend/Downloads.code-workspace` | 14 | Stale VS Code workspace referencing `../../badminton-scouting 3` |
| `ms/backend/modsportweb` | 0–2 bytes | Stray empty file (CRLF only); no references |

Runtime-generated (gitignored): `ms/backend/scouting_v3.db` (SQLite), `ms/backend/__pycache__/`, optional `ms/backend/.env`.

## ms/frontend/ (tracked source; `node_modules/` & `dist/` absent after clone)

### Config & public assets

| Path | Purpose |
|---|---|
| `ms/frontend/package.json` / `package-lock.json` | deps & npm scripts (`dev`, `build`) |
| `ms/frontend/tsconfig.json` | strict TS config, includes `src` |
| `ms/frontend/vite.config.ts` | React plugin; dev proxy `/api` → `http://localhost:5001` |
| `ms/frontend/index.html` | root div, Google Fonts (Lexend Zetta, Raleway), title "ModSport" |
| `ms/frontend/.env.example` | `VITE_GOOGLE_CLIENT_ID`, `VITE_FACEBOOK_APP_ID` |
| `ms/frontend/public/fonts/InterVariable.ttf` + `Inter-OFL.txt` | self-hosted Inter font used by `@font-face` |
| `ms/frontend/public/media/shuttlecock-loop.jpg` | login hero pill image (`/media/shuttlecock-loop.jpg`) |
| `ms/frontend/public/images/README.txt` | instructions to add `card-1..4.jpg` for `gallery.ts` (images not present) |

### `ms/frontend/src/` — app core

| Path | Lines | Purpose |
|---|---|---|
| `ms/frontend/src/main.tsx` | 5 | React root: `<LangProvider><App/></LangProvider>` + global CSS import |
| `ms/frontend/src/App.tsx` | ~441 | Orchestrator: session gate, tabs, input table & CSV/demo, analyze call, results/ML/compare, records panels, admin panels, share dialog, reset/first-login forms, topbar |
| `ms/frontend/src/api.ts` | 45 | Typed fetch wrapper for every backend route; Bearer token; 401 auto-logout; PDF download |
| `ms/frontend/src/types.ts` | 20 | `RepKey`, `Variable`, `Row`, `Bio`, `Athlete`, `Result`, `Notes`, `Shared`, `Role`, `Session`, `Profile`, `Rec` |
| `ms/frontend/src/useRecords.ts` | 16 | `useRecords(kind)` hook (list/add/remove/reload) |
| `ms/frontend/src/i18n.tsx` | 37 | `LangProvider`, `useLang`, ID/EN dictionary, persists `lang` in localStorage |
| `ms/frontend/src/levels.ts` | 4 | `LEVELS` order + `levelColor()` palette |
| `ms/frontend/src/util.ts` | 8 | `norm()` (0–100 per variable) and `avgScore()` (group average per variable) |
| `ms/frontend/src/social.ts` | 32 | Lazy-load Google Identity / Facebook SDK scripts → provider token |
| `ms/frontend/src/gallery.ts` | 7 | `SLOTS` card metadata for the unused `ImageDeck` |
| `ms/frontend/src/styles.css` | ~840 | Global theme (`:root` vars), all feature styles, responsive + `@media print` |
| `ms/frontend/src/vite-env.d.ts` | 1 | Vite client types |

### `ms/frontend/src/components/` — feature & presentational components

| Path | Lines | Purpose |
|---|---|---|
| `Features.tsx` | ~282 | Role dashboards' record features: `Jadwal`, `Absensi`, `Evaluasi` (diskusi tab), `Catatan`, `Periodesasi` + `Gantt`, `Compare` (club filter, ring selector, radar, score table), `Keuangan` (cashflow chart), `ClubRating`, `Users` (admin user CRUD) |
| `Login.tsx` | ~286 | Hero/reveal timeline login landing page + auth-switch overlay wiring |
| `LogregPanel.tsx` | ~130 | FastAPI logreg panel: train button, metric charts, coefficients, confusion matrix, new-athlete prediction form |
| `ProfileCarousel.tsx` | ~74 | Draws profiling cards to PNG on canvas → `CircularCarousel`; level counts; selected athlete's detail card |
| `ProfileSlider.tsx` | ~76 | `Card` (radar + notes + flip biodata, exported and used by `ProfileCarousel`) and default `ProfileSlider` (unused legacy slider) |
| `ProfileMenu.tsx` | ~98 | Top-right avatar + expanding profile editor (name, club, phone, birth, sex, photo upload → WebP data URL, random DiceBear avatar); enforces ≤10 MB, jpeg/png/webp |
| `PrintReport.tsx` | ~94 | Hidden A4 print layout per athlete: profile, radar (fixed size, no animation), test bars, accuracy, notes, signature |
| `RecordPanel.tsx` | 53 | Schema-driven form (`Field[]`) + table + delete for a `useRecords` instance |
| `ChartCanvas.tsx` | 12 | Chart.js canvas wrapper (creates/destroys on config change) |
| `Btn.tsx` | 18 | Icon + title + optional subtitle button |
| `Stickman.tsx` | 44 | Animated SVG exercising stick figure keyed by `variable.kind` (`sprint`, `jump`, `serve`, …) |
| `WheelNav.tsx` | 30 | Wraps `OptionWheel` for tab navigation with delayed commit; actions print/share fire after 700 ms dwell |
| `ImageDeck.tsx` | 58 | 3D card deck (unused; relies on missing `/images/card-*.jpg`) |
| `ui/Aurora.tsx` + `.css` | 481 | WebGL animated aurora background (used in `App.tsx` shell) |
| `ui/SpecularButton.tsx` + `.css` | 410 | WebGL glass/specular button (`@ts-nocheck`; used inside auth-switch) |
| `ui/OptionWheel.tsx` + `.css` | 276 | Wheel/listbox navigator (`@ts-nocheck`; drives `WheelNav`) |
| `ui/CircularCarousel.tsx` + `.css` | 976 | 3D circular carousel with presets/intro/autoplay (drives `ProfileCarousel`) |
| `ui/auth-switch.tsx` + `.css` | ~150 | Login card overlay: password/forgot/OTP/social tabs + CTA buttons |

### Where to find / where to change things

| Want to change… | Look at |
|---|---|
| Test variables, units, direction, weight, elite norms | `ms/backend/variables.py` (`VARIABLES`) — frontend reads them from `/api/variables` |
| Level thresholds / labels / recommendation set | `ms/backend/ml.py` (`THRESHOLDS`, `LEVELS`, `RECOMMENDED`, `DSS`); colours/order in `ms/frontend/src/levels.ts`; badge CSS in `styles.css` |
| Scoring math / representations / LOO model | `ms/backend/ml.py` |
| Role permissions for records | `ms/backend/records.py` `RULES` + UI gating in `App.tsx` (`dashboardCards`, `wheelItems`) and `Features.tsx` (`isStaff`) |
| Add a new record kind (e.g. new feature tab) | 1) `records.py` `RULES`; 2) component in `Features.tsx` using `Simple`/`RecordPanel` + `useRecords`; 3) `App.tsx`: `Tab` union, `dashboardCards`, `wheelItems`, render block; 4) `i18n.tsx` if translated |
| Add a new API call | route in backend blueprint + method in `ms/frontend/src/api.ts` |
| Auth / JWT / reset / users | `ms/backend/auth.py`, `login_methods.py`; UI in `Login.tsx`, `ui/auth-switch.tsx`, `ProfileMenu.tsx` |
| PDF/print report | `ms/backend/report.py` + `templates/report.html`; client print layout `components/PrintReport.tsx` + `@media print` in `styles.css` |
| Theme / global styles | `ms/frontend/src/styles.css` (`:root` variables) |
| Logreg demo | `ms/backend/logreg.py` + `data_atlet.csv`; UI `LogregPanel.tsx` |

## Naming & organisation conventions

- **Python:** `snake_case` modules/functions/variables; `UPPER_SNAKE_CASE` constants (`RULES`, `VARIABLES`,
  `JWT_SECRET`, `THRESHOLDS`, `OTP_TTL`); one Flask `Blueprint` named `bp` per module; route URLs are
  lowercase/kebab (`/change-password`, `/forgot-password`, `/reset-password`, `/athletes`).
- **API JSON casing is mixed:** auth/profile/session fields are camelCase (`isFirstLogin`, `avatarSeed`,
  `devCode`, `expiresIn`); records/status payloads are Indonesian snake-free keys (`hari`, `jam`, `lokasi`,
  `materi`, `tanggal`, `status`, `ket`, `atlet`, `rpe`, `catatan`, `fase`, `mulai`, `selesai`, `fokus`,
  `intensitas`, `tipe`, `kategori`, `jumlah`, `club`, `rating`, `periode`, `judul`, `pesan`); error body is
  always `{error: "<Indonesian message>"}`.
- **Database:** snake_case tables/columns, plural table names, `users.username` is the natural key.
- **Frontend files:** feature components PascalCase (`Features.tsx`, `LogregPanel.tsx`); a few lowercase or
  kebab files (`api.ts`, `i18n.tsx`, `ui/auth-switch.tsx`); design-widget files inside `components/ui/`
  mirror their component name. `src/` core utilities are camelCase or short lowercase (`levels.ts`, `util.ts`).
- **React:** function components, default export for standalone components, named exports for panels grouped
  in `Features.tsx`; hooks `useX` (`useRecords`, `useChart` local); no class components.
- **CSS:** global kebab-case classes with feature prefixes (`rp-*` print report, `pm-*` profile menu,
  `pcar-*` profile carousel, `cw-*` compare wheel, `as-*` auth switch, `wild-*` login hero), plus a few
  generic ones (`glass`, `page`, `act`, `msg`, `mut`, `eyebrow`, `seg`, `tcard`).
- **State naming in `App.tsx`:** very terse single letters (`V` variables, `R` result, `T` nav factory, `ro`
  read-only, `me` username, `go` navigate). This is local to that file, not a repo-wide convention.
