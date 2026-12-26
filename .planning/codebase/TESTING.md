# Testing — Current State & Manual Verification Guide

> Scope: code under `ms/`; paths relative to the project root.

## 1. Automated testing: none exists

- **No test framework** is declared or installed on either side: no pytest/unittest files in `ms/backend/`,
  no vitest/jest/playwright/cypress in `ms/frontend/package.json`, no `tests/` directory anywhere.
- **No test files** (`*.test.*`, `*.spec.*`, `test_*.py`) exist in the repo.
- **No test scripts:** `ms/frontend/package.json` scripts are only `dev` (`vite`) and `build`
  (`tsc --noEmit && vite build`). There is no `lint`, `test`, or `e2e` script.
- **No CI** (`.github/workflows` absent), no coverage config, no pre-commit hooks, no Docker/Compose test setup.
- **What does act as a check:** TypeScript type checking via `npm run build` (`tsc --noEmit`) — the only
  automated verification. Two UI components (`ui/OptionWheel.tsx`, `ui/SpecularButton.tsx`) opt out with
  `// @ts-nocheck`. Python has no type checker or linter configured.
- **Coverage state:** 0% automated; no coverage tooling.

## 2. How to run the app for manual testing

### Backend (Flask, port 5001)

```bash
cd ms/backend
python3 -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                                          # http://localhost:5001
```

- First run creates `ms/backend/scouting_v3.db` and seeds `admin` / `admin123` (`ADMIN_PASSWORD` overrides the
  password; `DEFAULT_USER_PASSWORD` is used when an admin adds users without a password).
- `ms/backend/.env` is optional; copy from `.env.example`. Without it: SQLite, default weak JWT secret, OTP and
  reset tokens printed to stdout, social login returns 501.
- **Prerequisite for the browser UI:** `ms/frontend/dist` must exist. `app.py` serves it statically and
  `GET /` calls `app.send_static_file("index.html")`; the folder is gitignored and absent after clone, so
  `/` fails until `npm run build` has been run in `ms/frontend/` (despite README saying the build is included).

### Frontend (Vite dev server)

```bash
cd ms/frontend
npm install
npm run dev            # proxy /api -> http://localhost:5001 (vite.config.ts)
# or
npm run build          # tsc --noEmit && vite build -> dist/ served by Flask
```

### Logreg panel (FastAPI, port 8000) — separate terminal

```bash
cd ms/backend
uvicorn logreg:app --port 8000
```

Frontend `LogregPanel.tsx` calls `http://127.0.0.1:8000/train` and `/predict` directly (CORS `*`). The CSV
`ms/backend/data_atlet.csv` has 160 synthetic rows; `/train` requires ≥2 classes and ≥2 samples per class.

## 3. Manual smoke-test checklist

**Auth & session**
- [ ] Login `admin` / `admin123` → forced "Ganti password pertama" screen (≥8 chars) → dashboard appears.
- [ ] Add user via Manajemen User: blank password falls back to `DEFAULT_USER_PASSWORD`/`admin123`;
      new user has `is_first_login=true` and must change password on first login.
- [ ] Logout clears `localStorage` (`token`, `session`, `lang`); reload shows Login hero.
- [ ] `POST /api/forgot-password` with a registered email → 200 same message as unknown email; check server
      log for `Reset password token (development only): ...` (no Redis/SMTP by default) → open
      `/reset-password?token=...` → set password → login with new password.
- [ ] OTP with `OTP_DEV_ECHO=1` and a user having `phone`: request returns `devCode`; verify logs in; wrong
      code 401; 6th attempt rejected; resend within 60 s → 429.
- [ ] Social buttons without `VITE_*`/server ids show "belum dikonfigurasi"; Instagram/Twitter server → 501.

**Scouting flow (pelatih/admin)**
- [ ] Input Data → "Data Contoh" fills 12 athletes → "Proses & Klasifikasi" → results view.
- [ ] Validation: fewer than 6 athletes or missing cell → message ("Masukan data dengan benar." / 400 min 6).
- [ ] CSV upload: requires name column + 13 numeric columns per row (semicolon or comma delimiter);
      header row is filtered out automatically.
- [ ] Results: carousel shows level counts, radar per athlete, notes editable; flip card shows biodata;
      basis section shows `orig/m2/m5/m7` tables; Item Tes shows EDA cards with Stickman animation.
- [ ] ML tab shows accuracy bars for the four representations, EDA table, LOO predictions; compare tab
      (pelatih) selects up to 4 athletes, club filter, radar + score table.
- [ ] Print (wheel action or button) → print stylesheet shows A4 pages; PDF export downloads
      `laporan-modsport.pdf` (WeasyPrint if native libs present, otherwise ReportLab fallback).
- [ ] Share → dialog with link `/?s=<id>`; opening in a fresh/incognito window shows read-only report
      without login; photos are absent from shared bio.

**Records features (per role)**
- [ ] Pelatih/admin: create/list/delete `jadwal`, `periode` (Gantt bars appear), `catatan`, `absensi`,
      `diskusi` (expected: **currently fails with 404**, see CONCERNS), `kas`/`club` (admin only).
- [ ] Atlet: sees only own `absensi` and `catatan` rows; can write only `absensi` and `diskusi`; no access
      to `users`, `kas`, `club`, compare, input, results, ML.
- [ ] Delete allowed for author or admin only (other users' rows have no trash button; API returns 403).

**Admin financial / club**
- [ ] Keuangan add Pemasukan/Pengeluaran entries → totals and bar+line chart update.
- [ ] Club rating entries → average rating bar chart (0–5 scale).

**Logreg panel**
- [ ] With FastAPI running: "Perform" shows accuracy/macro-F1, per-class precision/recall/F1, coefficient
      chart per class, confusion matrix, and new-athlete prediction form.
- [ ] Without FastAPI running: readable error "Server regresi tidak aktif. Jalankan: uvicorn logreg:app --port 8000".
- [ ] `/predict` before `/train` → 400 "Jalankan /train terlebih dahulu."

## 4. Test fixtures / data already in the repo

- `ms/backend/data_atlet.csv` — 160 synthetic labelled athletes (features: speed, agility, power, endurance,
  serve_accuracy, return_accuracy; target `status` ∈ 4 levels). Used only by `logreg.py`.
- `ms/frontend/src/App.tsx` `demo()` — deterministic LCG generator (seed 11) producing 12 athletes from
  `VARIABLES` ranges with names, sex, full name, birth date, club.
- No backend DB fixture/seed besides the `admin` account.

## 5. Gaps to keep in mind while testing

- No unit tests for scoring math (`ml.py`) — changes to thresholds/norms are unverified except by reading output.
- SQLite (default dev) behaves differently from PostgreSQL (email uniqueness, datetime column types,
  connection closing) — bugs can hide in the PG path and vice versa.
- Frontend logic buried in `App.tsx` (~441 lines) and WebGL components is hard to test without a browser;
  the full "add athlete → analyze → share → print" path needs end-to-end testing.
- Browser-only features (print layout, `prefers-reduced-motion`, WebGL fallbacks, Google/Facebook SDKs,
  clipboard share) cannot be covered by the current setup at all.
- No `requirements-dev.txt` / lock file, so environment reproducibility is weak.

## 6. Recommended future test setup (not present yet)

- **Backend:** `pytest` + Flask `test_client()` with a temp SQLite DB (monkeypatch `db.DB`/`DATABASE_URL`),
  covering auth/role gates, records RULES, share, analyze shape, OTP/reset expiry. Pure-function tests for
  `ml.analyze`, `norm_score`, `norm_phone`.
- **Frontend:** `vitest` + React Testing Library for `api.ts`, `util.ts`, `levels.ts`, `useRecords`,
  `RecordPanel`; Playwright for login → input → analyze → share/PDF/print smoke path.
- **CI:** run `tsc --noEmit`, `vite build`, `pytest`; add ESLint/Prettier if desired (not configured today).
