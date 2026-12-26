# Architecture Research — MODSPORTS (Beranda Promo/Glow Slider + m3 & Multinomial LR)

**Domain:** Brownfield full-stack web app — Flask REST monolith serving a React 18 + TypeScript + Vite SPA, with in-process scikit-learn ML for badminton talent scouting
**Researched:** 2026-12-26
**Confidence:** HIGH for existing-code facts (read directly from `ms/`); HIGH for library/CSS/a11y guidance verified on official docs; MEDIUM for browser-version specifics and search-snippet-only sources. Every claim is labelled and sourced (`[S#]` → see Sources).

## Evidence & Confidence (read this first)

| # | Claim | Confidence | Evidence |
|---|-------|------------|----------|
| 1 | Current `analyze()` already sends `sexes` from `rows[i].sex` on the backend, but `api.ts` drops `sex`, so every athlete is scored with `putra` norms | HIGH | `ms/backend/app.py:54`, `ms/backend/ml.py:70`, `ms/frontend/src/api.ts:36`, `ms/backend/ml.py:32-33` |
| 2 | `Evaluasi` in `Features.tsx` calls `useRecords("Evaluasi Latihan")`; backend `RULES` only knows `"diskusi"` → 404 | HIGH | `ms/frontend/src/components/Features.tsx:35-36`, `ms/backend/records.py:15` |
| 3 | `REPS` is hard-coded in **two** frontend places (`App.tsx:19`, `PrintReport.tsx:9`) plus the basis slider `max={3}` (`App.tsx:397`); backend `ml.py:8` is the single source | HIGH | code read |
| 4 | Shared reports are frozen JSON snapshots (`shares.data`), so old shares lack `m3` keys; rendering them with a 5-rep UI can crash unless guarded | HIGH (code) / MEDIUM (how often old shares exist) | `ms/backend/share.py`, `ms/frontend/src/App.tsx:100,397-400`, `PrintReport.tsx:90` |
| 5 | scikit-learn `LogisticRegression`: for `n_classes >= 3`, **all solvers except `liblinear` optimize the multinomial loss**; `predict_proba` uses softmax; current stable (1.10.0) signature has **no `multi_class` parameter**; `C` is deprecated in favor of `alpha` (defaults equivalent: `C=1.0` ≡ `alpha=1.0`); `liblinear` is binary-only and deprecated | HIGH | `[S8]` (fetched 2026-12-26) |
| 6 | Therefore `LogisticRegression(max_iter=2000, solver="lbfgs")` is already multinomial for 4 classes and is the version-safe way to make it explicit across `scikit-learn>=1.4` (unpinned floor in `requirements.txt`). Do **not** pass `multi_class=` or `C=`/`alpha=` | HIGH for behavior on 1.10; MEDIUM for exact removal version of `multi_class` (deprecated in 1.5, removed later) | `[S8]`, `ms/backend/requirements.txt` |
| 7 | WAI-ARIA APG carousel pattern: `role="region"` (or group) + `aria-roledescription="carousel"` + label; slides `role="group"` + `aria-roledescription="slide"` + accessible name; auto-rotation needs a real rotation control first in tab order, label swaps Stop/Start (no `aria-pressed`), stops on focus/hover and only restarts on explicit user request; wrapper `aria-live="off"` when auto-rotating, `"polite"` when not; picker buttons are native `<button>` with `aria-disabled="true"` on the current one | HIGH | `[S1]` (fetched) |
| 8 | APG example: if `prefers-reduced-motion` is set, auto-rotation is always paused on load | MEDIUM (search snippet of the example page) | `[S2]` |
| 9 | CSS container queries: `container-type: inline-size` on a wrapper + `@container (width > X)` and `cqi/cqw` units; flex/grid remains the fallback | HIGH | `[S4]` (fetched) |
| 10 | CSS scroll snap: `scroll-snap-type` on the scroller, `scroll-snap-align`/`scroll-snap-stop` on children; `scrollsnapchange`/`scrollsnapchanging` events exist but are newer than the core snap properties → detect/fallback to IntersectionObserver | HIGH (properties) / MEDIUM (event support breadth) | `[S5]` (fetched) |
| 11 | CSS `scroll-state()` container queries can style stuck/snapped elements without JS, but are a newer capability → optional progressive enhancement only | MEDIUM | `[S6]` (search snippet) |
| 12 | Image loading: `loading="lazy"` only for off-screen images; never lazy-load the likely LCP image; use `fetchpriority="high"` for it; always give dimensions/`aspect-ratio` to avoid CLS; `display:none` images are not fetched, `opacity:0` images are; Chrome ≥121 applies the same thresholds to horizontal carousels | HIGH | `[S7]` (fetched) |
| 13 | Vite `public/` assets are served at root `/` in dev and copied as-is to the root of `dist/`; they must be referenced by root-absolute URL (`/media/...`), are not hashed, and cannot be imported from JS | HIGH | `[S10]` (fetched, Vite 8 docs; behavior is the same in Vite 5 used here) |
| 14 | React `useSyncExternalStore(subscribe, getSnapshot)` is the documented way to subscribe to a browser API like `matchMedia`; `subscribe` should be module-level and the snapshot must be a cached primitive | HIGH | `[S9]` (fetched) |
| 15 | Off-screen slides should ideally be inert/hidden from AT and tab order (open ARIA practices issue; React 18 has no typed `inert` prop) | MEDIUM | `[S3]` (search snippet) + `package.json` (`react 18.3.1`) |

> **Not verified / out of scope:** exact browser version matrix for `scrollsnapchange` and `scroll-state()`; whether Chrome/Firefox/Safari auto-focus scroll containers (so give the rail `tabIndex={0}` explicitly); production hosting/CDN (explicitly out of scope per `PROJECT.md`).

---

## Component Boundaries

### System Overview

```
┌───────────────────────── Frontend: ms/frontend/src (React 18 + TS + Vite) ─────────────────────────┐
│                                                                                                     │
│  App.tsx — orchestrator: session gate · Tab union (→ types.ts) · go() with needR gate · R: Result  │
│     │                                                                                               │
│     │ tab === "home" && !ro                              │ tab === "out" | "ml" (needs R)           │
│     ▼                                                    ▼                                         │
│  div.home-showcase (container-type: inline-size)        Result UI: ProfileCarousel · basis table +  │
│   ├─ PromoSlideshow   ──cta──► go(id)                   slider · accuracy bars · prediction table  │
│   ├─ Menu utama title + .dashboard-grid (unchanged)     · PrintReport  — all read reps.ts            │
│   └─ GlowSlider       ──cta──► go(id)                                                               │
│        │                                                                                              │
│        │ both consume: media.ts (PROMO/GLOW) · MediaFrame (+BrandPoster fallback)                    │
│        │               usePrefersReducedMotion · i18n t(key)                                         │
│        ▼                                                                                              │
│  public/media/modsports/*  +  public/media/shuttlecock-loop.jpg                                     │
│        └─(vite build copies public/ as-is)─► ms/frontend/dist/media/...  ◄─served by Flask static──┐│
└─────────────────────────────────────────────────────────────────────────────────────────────────────┼┘
                               │ POST /api/analyze  { rows:[{name, sex, values}] }  Bearer JWT      │
                               ▼                                                                      │
┌───────────────────────── Backend: ms/backend (Flask :5001) ────────────────────────────────────────┼┐
│  app.py  /api/analyze ─► ml.analyze(names, values, sexes)                                           ││
│                             ├─ norm_sex(sex) → "putri" | "putra"                                    ││
│                             ├─ variables.VARIABLES — norms: shared {mean,min,max} OR {putra,putri}  ││
│                             ├─ scores / total / rule-based labels (THRESHOLDS)                     ││
│                             └─ for rep in REPS {orig, m2, m3, m5, m7}:                              ││
│                                  LOO → make_pipeline(StandardScaler(),                              ││
│                                          LogisticRegression(max_iter=2000, solver="lbfgs"))        ││
│                                  → reps{}, logreg{}, accuracy{}, best, model{}                      ││
│  Flask(static_folder=../frontend/dist, static_url_path="") ──► index.html · /assets/* · /media/* ───┘│
└──────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Frontend component responsibilities (new + changed)

| Component / module | Responsibility (single) | Typical implementation | Confidence |
|---|---|---|---|
| `src/media.ts` **(new)** | Typed media manifest: the single catalog of promo/glow slides | `export interface MediaCta { tab: Tab; labelKey: string }`; `export interface MediaItem { id: string; src: string; altKey: string; titleKey: string; descKey: string; roles?: Role[]; cta?: MediaCta; focal?: [number, number]; tone?: "brand" \| "court" \| "team" }`; `export const PROMO: MediaItem[]`, `export const GLOW: MediaItem[]`. `src` is root-absolute (`/media/modsports/...`). Seed placeholder `src` with the existing `/media/shuttlecock-loop.jpg` so the UI ships before real photos exist. No React imports, no fetch. | HIGH |
| `src/reps.ts` **(new)** | Single source of truth for representation order/labels | `export const REPS: [RepKey, string][] = [["orig","baseline"],["m2","Mod 2"],["m3","Mod 3"],["m5","Mod 5"],["m7","Mod 7"]];` (order = display order = tie-break order of backend `max()`). `App.tsx` and `PrintReport.tsx` import it; PrintReport keeps its own `"Nilai Asli"` label for `orig`. | HIGH |
| `src/usePrefersReducedMotion.ts` **(new)** | One tear-free `matchMedia("(prefers-reduced-motion: reduce)")` subscription shared by both new components | `useSyncExternalStore(subscribe, () => mq.matches)` with module-level `subscribe` + a module-level `MediaQueryList` `[S9]`. Do **not** refactor `Login.tsx` / `CircularCarousel.tsx` / `Aurora.tsx` to use it in this scope (their timelines are fragile, see CONCERNS). | HIGH |
| `src/useSnapRail.ts` **(new)** | GlowSlider scroll-snap mechanics only: active card tracking + programmatic paging | Takes a `ref` to the scroller; `IntersectionObserver` with `root: rail`, thresholds `[0.55, 0.75]`, picks the entry with highest `intersectionRatio` → `active` index; `goTo(i)` / `next()` / `prev()` call `rail.scrollBy({ left: ±(card + gap), behavior: reduced ? "auto" : "smooth" })`. Does not rely on `scrollsnapchange` `[S5]`. | MEDIUM-HIGH |
| `components/MediaFrame.tsx` **(new, default export)** | The only place that renders `<img>` for promo/glow media, incl. brand fallback | Props `{ item: MediaItem; priority?: boolean; className?: string }`. Renders `<img src={item.src} alt={t(item.altKey)} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" style={{ objectPosition: focal }} onError={() => setFailed(true)} />` inside a fixed `aspect-ratio` box; when `failed`, render the inline CSS/SVG **BrandPoster** (gradient + MOD▪SPORT wordmark + `tone` palette, `role="img"` with the same alt). No broken-image icon ever reaches the user `[S7]`. | HIGH |
| `components/PromoSlideshow.tsx` **(new)** | Home "promosi" surface above Menu utama: one slide at a time, role-filtered, CTA via `go()` | Props `{ role: Role; go: (tab: Tab) => void }`. `const items = PROMO.filter(m => !m.roles || m.roles.includes(role))`. Manual-first state (`index`), prev/next/dots, ArrowLeft/ArrowRight on the carousel root, pointer swipe ≥40px horizontal with `touch-action: pan-y` on the stage. Optional Play/Pause button **defaults to paused**; when playing, timer pauses on hover, `focusin`, and `document.visibilityState === "hidden"` (`visibilitychange`), and never starts under reduced motion `[S1][S2]`. | HIGH |
| `components/GlowSlider.tsx` **(new)** | "Galeri MODSPORTS" glow rail with sticky stage below `.dashboard-grid` | Props `{ role: Role; go: (tab: Tab) => void }`. Sticky stage header (`.glow-stage { position: sticky; top: <topbar offset> }`, disabled under a narrow container query) + horizontal `.glow-rail` (`display:flex; overflow-x:auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain`) with `<figure>` cards holding `<MediaFrame>` + `<figcaption>`. Glow is **pure CSS** driven by `--glow-*` tokens and an `.is-active` class from `useSnapRail` (no second WebGL layer — `Aurora` is already full-viewport). Rail gets `tabIndex={0}` + `aria-label` so keyboard users can scroll it. | HIGH (pattern) / MEDIUM-HIGH (sticky/observer details) |
| `src/types.ts` **(edit)** | Shared contracts | Add `"m3"` to `RepKey`; add `export interface ResultModel { type: string; solver: string; classes: string[] }` and `model?: ResultModel` on `Result` (optional so old shares still type-check); **move `Tab` union here** (`export type Tab = "home" \| "in" \| ...`) so `media.ts` can type `cta.tab` without importing `App.tsx`. `App.tsx` imports `Tab` from `./types`. | HIGH |
| `src/App.tsx` **(edit, minimal)** | Wiring only | Home: wrap the existing hero/title/grid plus the two new components in `<div className="home-showcase">` (DOM order stays hero → promo → title → grid → glow; narrow-screen compaction via container query, not CSS `order`). Pass `role` and `go` to both components. Results: import `REPS` from `./reps`, change basis slider `max={REPS.length - 1}`, derive `const reps = REPS.filter(([id]) => id in R.accuracy)` so old shares without `m3` cannot crash. Do not add a router, store, or state library. | HIGH |
| `src/i18n.tsx` **(edit)** | Bilingual copy for new surfaces | Add `promo.*` / `glow.*` / `promo.slideOf`, `promo.prev`, `promo.next`, `promo.play`, `promo.pause`, `promo.pick`, `glow.prev/next` to **both** `id` and `en`. `t()` falls back to the raw key, so a missing entry shows `promo.x.title` — treat a missing key as a bug during review. | HIGH |
| `src/styles.css` **(edit)** | Tokens + all new classes | Add `--glow-*` tokens and `.home-showcase`, `.promo-*`, `.glow-*`, `@container` rules, print exclusion and reduced-motion rules (see Integration Points). Follow the existing feature-prefix convention (`promo-`, `glow-`); no CSS-in-JS/Tailwind/CSS modules. | HIGH |
| Retire `src/gallery.ts`, `components/ImageDeck.tsx`, `.deck-*`/`.dcard`/`.dtilt`/`.dflip` CSS, `public/images/README.txt` | Remove dead code that points at missing `/images/card-*.jpg` | Only after nothing imports them (`grep` first). | HIGH |

**Not in current scope:** wiring `PROMO[0]` into `Login.tsx`'s `.wild-pill` hero (ideation #5) and replacing its dead nav labels — the manifest is shaped so that can be added later without touching the WAAPI timeline.

### Backend component responsibilities (touched modules)

| Module | Change | Exact contract | Confidence |
|---|---|---|---|
| `ms/backend/ml.py` — `REPS` | `REPS = {"orig": 0, "m2": 2, "m3": 3, "m5": 5, "m7": 7}` | Insertion order matters: it is the display order sent to the frontend and the tie-break order of `best = max(acc, key=...)` (first max wins). | HIGH |
| `ms/backend/ml.py` — `loo_logreg` | Make multinomial explicit and version-safe: `make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, solver="lbfgs"))`. Keep the `len(set(y[keep])) < 2` guard. `StandardScaler` stays inside the pipeline so each LOO fold fits on training rows only (no leakage). | Do **not** pass `multi_class=` (not in the current API; TypeError on current scikit-learn) `[S8]`. Do **not** pass `C=`/`alpha=` (defaults are equivalent across old/new versions; `C` is deprecated in 1.10) `[S8]`. `solver="lbfgs"` is pinned so `solver="auto"` can never silently change behavior. | HIGH / MEDIUM on exact deprecation versions |
| `ms/backend/ml.py` — `analyze` return | Add top-level metadata only: `"model": {"type": "multinomial_logistic_regression", "solver": "lbfgs", "classes": list(LEVELS)}`. Everything else stays structurally identical and simply gains an `"m3"` key inside `reps`, `logreg`, `accuracy`. | Optional (defer): per-athlete `proba` for the best rep via `model.predict_proba` (softmax probabilities aligned to `model.classes_`) `[S8]` — only add if the UI actually renders it. | HIGH |
| `ms/backend/variables.py` | `tinggi`: `{"putra": {"mean": 182, "min": 175, "max": 193}, "putri": {"mean": 170, "min": 162, "max": 178}}`. `vertical jump`: `{"putra": {"mean": 65.75, "min": 59, "max": 71}, "putri": {"mean": 45, "sd": 4}}`. VO2max unchanged. Agility (four-corner touch) unchanged — no validated women's norm (LOW confidence, per `PROJECT.md`). | `norm_score` switches to per-sex lookup only when the `"putra"` key is present (`if "putra" in n`); `sd` falls back to `(max-min)/3`. Optional `"src"` string keys inside norm dicts are ignored by `norm_score` and safe to add for provenance. No API/type change: the frontend never reads norms (`Variable` in `types.ts` has no `norm` field). | HIGH |
| `ms/frontend/src/api.ts` — `analyze` | `call<Result>("/analyze", "POST", { rows: rows.map((r) => ({ name: r.name, sex: r.sex ?? "putra", values: r.v })) })` | Backend `app.py:54` already reads `r.get("sex")`; no backend change needed. | HIGH |
| `ms/frontend/src/components/Features.tsx` — `Evaluasi` | `useRecords("Evaluasi Latihan")` → `useRecords("diskusi")`. Backend `RULES["diskusi"] = (ALL, ALL, False)` is correct; do not add an alias in `records.py`. | Existing rows stored under `"diskusi"` reappear immediately; no data migration. | HIGH |
| `ms/backend/logreg.py` (optional consistency) | Line 45 has the same bare `LogisticRegression(max_iter=2000)` on 4-class `data_atlet.csv`; it is already multinomial by default. Adopting `solver="lbfgs"` is cosmetic — not required by this scope. | Out of the critical path; touch only if the panel is being re-verified anyway. | HIGH |

---

## Data Flow

### Flow A — Home media surfaces (frontend only)

```
src/media.ts (PROMO[], GLOW[])  ──filter roles.includes(role)──►  PromoSlideshow / GlowSlider
        │ titleKey/descKey/altKey/cta.labelKey                            │
        │                                                                ├─► i18n t(key)  → ID / EN copy + alt text
        │                                                                ├─► MediaFrame ─► <img src="/media/modsports/x.webp">
        │                                                                │        │ onError
        │                                                                │        └─► BrandPoster (CSS/SVG fallback, never broken icon)
        │                                                                └─► CTA <button> → go(item.cta.tab)
        ▼                                                                         │
public/media/modsports/* ─► vite build copies to dist/media/modsports/*           └─► needR gate: sets toast "ISI DATA." or setTab(tab)
        └─► Flask static (static_folder=../frontend/dist, static_url_path="") serves /media/...
```

| Flow | Source | Destination | Format | Notes |
|---|---|---|---|---|
| Manifest → components | `src/media.ts` | `PromoSlideshow`, `GlowSlider` | TS module (build-time) | Pure data, no fetch. Changing slides = edit manifest + drop file in `public/media/modsports/` (+ i18n keys). |
| Component → i18n | manifest `*Key` fields | `i18n.tsx` `D.id` / `D.en` | string lookup | Missing key silently renders the key string → check both languages when adding a slide. |
| Image bytes | `ms/frontend/public/media/...` | Browser via Flask `/media/...` (or Vite dev server) | binary (`webp`/`jpg`) | Root-absolute URL only; not hashed; not imported `[S10]`. Dev: Vite serves `public/` at `/`; prod: Flask serves `dist/` `[S10]`. |
| First slide vs rest | `MediaFrame priority` | Browser preload scanner | HTML attributes | Slide 1 and the first GlowSlider card: eager, no `loading="lazy"`, `fetchPriority="high"` (LCP candidate). All others: `loading="lazy"`, `decoding="async"`, fixed `aspect-ratio` `[S7]`. |
| Image failure | `<img onError>` | `MediaFrame` local state | React state | Falls back to `BrandPoster`; layout does not shift because the frame's `aspect-ratio` is CSS-owned. |
| CTA click | `PromoSlideshow` / `GlowSlider` button | `App.tsx` `go(tab)` | callback prop | Reuses the existing `needR = ["out","ml","compare"]` gate and the `.toast` message; no second navigation path. |

### Flow B — Promotion slide state (PromoSlideshow)

```
index (useState, initial 0) ──► active class + aria-hidden on slides ──► CSS opacity/visibility (no motion under reduced-motion)
    ▲        ▲          ▲
    │        │          └─ dots (<button aria-disabled="true"> on current) / ArrowLeft-Right / pointer swipe (±40 px horizontal)
    │        └─ prev/next buttons → (index ± 1 + n) % n
    └─ optional autoplay tick (default OFF): only while playing && !reducedMotion && !hover && !focusWithin && document.visibilityState === "visible"
```

- Because autoplay is **off by default**, the slide wrapper uses `aria-live="polite"`; if the user starts autoplay, switch it to `"off"` while playing and back to `"polite"` when paused `[S1]`.
- Inactive slides: `aria-hidden="true"` + `visibility: hidden` (so their CTA cannot be focused); the CTA is additionally `tabIndex={active ? 0 : -1}`. React 18 does not type the `inert` attribute, so don't rely on it `[S3]`.

### Flow C — Glow rail state (GlowSlider)

```
rail DOM (overflow-x:auto; scroll-snap-type:x mandatory) ── user swipe / wheel / ArrowKeys / prev-next buttons (scrollBy ± card+gap)
    │
    └─ IntersectionObserver(root: rail) → entry with highest intersectionRatio → active index (useSnapRail)
            └─ class "is-active" on card → CSS custom props --glow-strength / --glow-color from --role-accent
```

- `behavior` is `"smooth"` only when `usePrefersReducedMotion()` is `false`; otherwise `"auto"`.
- Glow tokens default from `--role-accent`, so the same component shows purple (admin), green (pelatih), blue (atlet) with zero JS branching.

### Flow D — Analysis request with `sex` → results UI (primary backend flow)

```
App.tsx rows: Row[] { name, sex?: "putra"|"putri", v: number[13], full, birth, club, photo }
  │ run(): api.analyze(rows)                       [REPS UI: REPS from reps.ts]
  ▼
POST /api/analyze   { rows: [{ name, sex: r.sex ?? "putra", values: r.v[13] }] }   JSON · Bearer JWT · ≥6 rows · admin|pelatih
  ▼
app.py run_analysis: names[], values[][13], sexes[]          (400 on incomplete/invalid)
  ▼
ml.analyze(names, values, sexes):
  sexes = [norm_sex(s)]  → "putri" for putri|p|perempuan|wanita|female|f ; else "putra"
  scores[i][j] = norm_score(v, x, sex) if v.norm else cohort score        ← putri norms apply here (Flow: #1 → #2 in Build Order)
  total[i] = weighted mean → labels[i] via THRESHOLDS
  ints = rint(X * scale) ; for each (key, m) in REPS {orig, m2, m3, m5, m7}:
      orig → feats = min-max norm ; m2/m3/m5/m7 → feats = (ints % m) / (m - 1)
      preds[key] = LOO(StandardScaler → LogisticRegression(max_iter=2000, solver="lbfgs")) on labels of training folds
      acc[key] = mean(preds[key] == labels) * 100
  best = max(acc, key=…)  (insertion-order tie-break: orig, m2, m3, m5, m7)
  athletes[i]: { name, sex, score, label, scores, reps{5}, logreg{5}, prediction=preds[best][i], recommended, support }
  ▼
JSON Result { athletes[], accuracy{orig,m2,m3,m5,m7}, best, model{type,solver,classes}, eda[], levels, counts }
  ▼
App.tsx setR(result) → setTab("out")
  ├─ "out": ProfileCarousel · basis glass (range slider 0..REPS.length-1, marks, title table, badge = rule-based label)
  ├─ "ml":  accuracy bars for every REPS entry · EDA table · prediction table (bad cell when logreg[id] !== label)
  ├─ "compare" (staff) · PrintReport (hidden, @media print) · share(): POST /api/share {result, notes, bio} (JSON snapshot)
  └─ exportPdf(): POST /api/reports/pdf { nama_user, skor_ml, kesimpulan, athletes }  → report.py uses athletes[].score/prediction only (no rep keys)
```

| Flow | Source | Destination | Format | Notes |
|---|---|---|---|---|
| Analyze request | `rows` state in `App.tsx` via `api.analyze` | `POST /api/analyze` | JSON `{rows:[{name,sex,values}]}` | `sex` fix belongs here (`api.ts:36`). Backend already validates 13 numeric values and ≥6 rows. |
| Demo rows | `App.tsx:113-120` `demo()` | same request | JSON | Sets `sex: "putri"` for roughly a third of the 12 demo athletes → after the `sex` fix, demo results visibly change (good manual verification signal). |
| CSV upload rows | `App.tsx:123-130` `upload()` | same request | JSON | Parser reads `name` + 13 numeric columns only; a CSV `sex` column is ignored → rows without `sex` default to `"putra"` (same effective behavior as today, now explicit). Supporting a sex column is **not** in scope; if added later, extend `upload()` only. |
| Result → UI | `Result` JSON | `R` state → `out`/`ml`/`compare`/print/share/PDF | JSON | `Result` is both in-memory state and the persisted snapshot for shares/PDF → widening `RepKey` has snapshot-compatibility consequences (below). |
| Old share snapshot | `GET /api/share/<sid>` | `App.tsx:100` `setR(d.result)` with `ro=true` | JSON (frozen, 4 reps) | `shares.data` is verbatim JSON. Guard the basis slider/table and PrintReport by filtering `REPS` to keys present in `R.accuracy`; `ml` tab is unreachable in `ro` (wheel hidden), so the basis slider is the only exposure. |
| PDF payload | `R.athletes` | `report.py` + `templates/report.html` | JSON | Server PDF does not reference `accuracy`/`reps` keys (verified by grep) → unaffected by `m3`. |
| Glow token cascade | `.app-shell.role-*` `--role-accent` | `.glow-card` `--glow-color` | CSS custom properties | `:root { --glow-color: var(--role-accent, #1c7a58) }` resolves per element at use time, so one definition tracks the role class automatically. |

**Edge cases to design for**

1. Old shared result + 5-rep UI → guard with `REPS.filter(([id]) => id in R.accuracy)` (MEDIUM likelihood, HIGH impact: crash).
2. `best` can flip to `m3` (or away from it) for some cohorts → athlete `prediction`, `recommended`, `support`, and `PrintReport`/share outputs legitimately change. Record this in `CHANGES.md`; it is not a regression.
3. LOO training fold with one surviving class → existing guard returns that class; with two classes the same pipeline fits binary; with three or four it is multinomial `[S8]`. Do not special-case.
4. Putri athletes when `sex` is missing (CSV, older callers) → `norm_sex(None)` = `"putra"`; that is the documented fallback, not a crash.
5. Image file absent/renamed in `public/media/modsports/` → `onError` → BrandPoster (identical frame size, no layout shift).
6. `prefers-reduced-motion: reduce` → no autoplay start, `scroll-behavior` stays `auto`, transitions/animations on `.promo-*`/`.glow-*` disabled; sticky positioning is not motion and may stay.
7. `tab !== "home"` or `ro === true` or `@media print` → home showcase is not rendered / explicitly hidden.

---

## Build Order

Two parallelizable tracks — **A. Media surfaces** (frontend only) and **B. ML** (backend + result UI wiring) — join only at step 1 (correctness fixes) and at the final verification. Within Track A: manifest + assets + fallback → shared leaf (`MediaFrame`, tokens) → components → App wiring → responsive polish → cleanup. Within Track B: `sex` fix → putri norms → `m3` + explicit multinomial → frontend contract (`types.ts`, `reps.ts`, App/PrintReport) → `m3` in UI verified end-to-end.

| Order | Component / work item | Depends on | Rationale |
|---|---|---|---|
| 1 | **Correctness fixes:** `api.analyze` sends `sex: r.sex ?? "putra"`; `Features.tsx` `Evaluasi` kind → `"diskusi"` | none | Smallest diff, no contract change. The `sex` fix must precede women's norms or they are unobservable (everyone scores as putra); the Diskusi fix is fully independent and removes a 404. Both are verifiable against the running app immediately (demo rows include putri athletes; Evaluasi list loads). |
| 2 | **Track A foundation:** `src/media.ts` (`MediaItem`, `PROMO`, `GLOW`), move/export `Tab` in `types.ts`, `public/media/modsports/` + `README.txt` (filenames, 16:9 → e.g. 1600×900, ≤250 KB, seed = existing `/media/shuttlecock-loop.jpg`), `i18n.tsx` `promo.*`/`glow.*` keys in `id` + `en`, `src/usePrefersReducedMotion.ts` | none (parallel with B) | Everything visible depends on it: manifest drives slides, roles, i18n keys and CTA targets; fallback-seeded assets guarantee the UI never ships broken images. Building components first would hard-code copy and paths that then need a second pass. |
| 3 | **Track A shared leaf:** `components/MediaFrame.tsx` (+ inline BrandPoster fallback) and `--glow-*` tokens + `.home-showcase { container-type: inline-size }` in `styles.css` | #2 | One image-loading/fallback implementation and one token layer for both components; tests can target it in isolation. |
| 4 | **Track A component 1:** `PromoSlideshow.tsx` + `.promo-*` CSS (APG carousel semantics, manual-first, dots/prev/next/swipe, `MediaFrame`, i18n) | #2, #3 | Highest user value in the scope; simpler state machine than the rail (index only, no observer), so it validates `MediaFrame`, i18n keys, reduced-motion hook and CTA prop first. |
| 5 | **Track A component 2:** `useSnapRail.ts` + `GlowSlider.tsx` + `.glow-*` CSS (sticky stage, scroll-snap rail, IntersectionObserver active card, container-query card widths) | #2, #3 (independent of #4) | More moving parts (sticky ancestor overflow, observer root, snap + peek widths); benefits from lessons of #4. |
| 6 | **Track B backend data + model:** `variables.py` putri norms (tinggi, vertical jump; keep VO2max, agility) and `ml.py` `m3` in `REPS`, `solver="lbfgs"`, `"model"` metadata; update `CHANGES.md` | #1 for norms; `ml.py` edit independent (can start right after step 1) | The backend defines the result contract the frontend types depend on. Land both in one backend pass: payload shape is frozen (`reps`/`logreg`/`accuracy` gain `"m3"`, `model` added) before any TSX work. |
| 7 | **Track B frontend contract/wiring:** `types.ts` (`RepKey` + `"m3"`, `Result.model?`), `src/reps.ts`, `App.tsx` (`REPS` import, slider `max={REPS.length - 1}`, filter reps for old shares), `PrintReport.tsx` (`REPS` import, guarded accuracy) | #6 (contract), #1 (`sex` already sent) | `tsc --noEmit` (via `npm run build`) flags every consumer the moment `RepKey` widens; sequencing `types.ts` before its consumers keeps the compile errors intentional and exhaustion-checked. |
| 8 | **Track A home wiring:** `.home-showcase` wrapper in `App.tsx` home block, mount `<PromoSlideshow role={role} go={go} />` above `.dashboard-section-title` and `<GlowSlider role={role} go={go} />` after `.dashboard-grid`; `.home-showcase` container CSS | #4, #5 | Components stay pure/prop-driven until both exist; wiring last keeps `App.tsx` edits to one small block and makes CTA gating (`go`) testable in place. |
| 9 | **Responsive, a11y & motion polish:** container-query breakpoints (slideshow 16:9 wide / 4:3 compact narrow; rail 3 cards >720px, 2 >480px, ~1.15 peek below), no CSS `order` reordering of the slideshow (focus order must match visual order), `@media print` hide, `@media (prefers-reduced-motion: reduce)` rules for `.promo-*`/`.glow-*`, `@media (prefers-contrast: more)` solid-border fallback, `@container (width < 640px)` disables sticky stage | #4, #5, #8 | Needs real components rendered at 360 / 768 / 1024 / 1440 px to tune widths and verify sticky isn't broken by an `overflow` ancestor. |
| 10 | **Retirement & verification:** delete `gallery.ts`, `ImageDeck.tsx`, `.deck-*`/`.dcard`/`.dtilt`/`.dflip` CSS, `public/images/README.txt`; `npm run build`; manual smoke (`python app.py`): login as pelatih → home promo/glow → CTA → analyze with demo (putri athletes get different scores) → basis slider reaches Mod 3 → ML tab shows 5 bars/columns → old share link still opens → Diskusi tab loads | #7, #8, #9 | Cleanup after replacement is live so nothing is deleted while still needed; final smoke covers both tracks together. |

**Dependency implications for roadmap phases**

- Phase boundaries that avoid rework: (P1) correctness fixes + backend ML contract (#1, #6) → (P2) media foundation + components (#2–#5) → (P3) wiring both result UI and home showcase (#7, #8) → (P4) responsive/a11y polish + cleanup (#9, #10). If phases must be strictly sequential, run 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10; nothing in Track A depends on Track B, so phases can be reordered or staffed in parallel after #1.
- The single hard ordering constraints: **`sex` fix before putri norms**; **manifest/MediaFrame/tokens before PromoSlideshow and GlowSlider**; **`ml.py` payload before `types.ts`/`reps.ts`/App wiring**; **components before home wiring**; **retirement after replacement**.

---

## Integration Points

### Internal boundaries (contracts that allow parallel work)

| Boundary | Left side | Right side | Contract |
|---|---|---|---|
| Manifest | `src/media.ts` | `PromoSlideshow`, `GlowSlider`, (later `Login.tsx`) | `MediaItem { id; src (root-absolute); altKey; titleKey; descKey; roles?; cta?{tab: Tab; labelKey}; focal?; tone? }`. No React, no i18n import; `Tab` type lives in `types.ts`. |
| Navigation gate | `PromoSlideshow` / `GlowSlider` CTA | `App.tsx` `go(id: Tab)` | Callback prop `go`. `go` keeps `needR = ["out","ml","compare"]` and sets toast `"ISI DATA."` when `R` is null; slides addressing `in`/`jadwal`/`users`/etc. never trip it. Do not call `setTab` directly from the components. Never render the home showcase when `ro` is true (`tab === "home" && !ro` is already the render guard). |
| Tab union | `types.ts` `export type Tab` | `App.tsx` (`useState<Tab>`, `needR`, `dashboardCards`, `wheelItems`, render blocks) and `media.ts` (`cta.tab`) | Moving `Tab` out of `App.tsx` is the only type-definition change; the four places listed in CONVENTIONS.md must still be updated together when a new tab is added (none are added here). |
| Reps list | `src/reps.ts` `REPS` | `App.tsx` (basis slider/marks/table, accuracy bars, prediction table), `PrintReport.tsx` | Five entries in order `orig, m2, m3, m5, m7`. Slider `max` derived from `REPS.length - 1` (currently hard-coded `3` at `App.tsx:397`). PrintReport may map `orig` → `"Nilai Asli"` locally. |
| ML payload | `ml.analyze` return | `types.ts` `Result` → `App.tsx` / `PrintReport.tsx` / `share()` / `report.py` | `Result.accuracy`, `Athlete.reps`, `Athlete.logreg` are `Record<RepKey, …>`; add `model?: { type; solver; classes }`. Snapshot consumers (old shares) must tolerate missing `m3` → filter `REPS` by `id in R.accuracy`. `report.py` reads only `score`/`prediction`, no change. |
| Analyze request | `api.analyze` | `app.py` `run_analysis` | `{ rows: [{ name, sex, values: number[13] }] }`, ≥6 rows, exactly 13 numbers; 400 on invalid; role `admin`/`pelatih`. `sex` is optional on the wire; absent ⇒ `putra`. |
| Sex-aware norms | `variables.py` | `ml.norm_score` | Shared norm `{mean, min?, max?, sd?}` applies to both sexes; gender-split norm MUST include the `"putra"` key to trigger per-sex lookup (`if "putra" in n`), with a `"putri"` entry. `sd` falls back to `(max-min)/3`. Extra keys (e.g. `"src"`) are ignored. Frontend never reads norms. |
| Records kind | `Features.tsx` `Evaluasi` | `records.py` `RULES` | Kind string must be exactly `"diskusi"`; roles `(ALL, ALL, False)`. `RULES` keys are `jadwal, periode, catatan, absensi, diskusi, kas, club`. |
| Records entitlement | `records.py` | client | Unchanged: `@login_required()`, role check per mode, delete by author or admin. The `sex` and kind fixes must not loosen `@login_required("admin","pelatih")` on `/api/analyze` nor the `RULES` checks. |
| Design tokens | `styles.css` `:root` + `.app-shell.role-*` | `.promo-*`, `.glow-*` | Existing `--role-accent`, `--role-tint` (admin `#7154b8`, pelatih `#1c7a58`, atlet `#3478ae`, shared `#64748b`), `--ink`, `--mut`, `--glass`, `--line`, `--ac`; new `--glow-color: var(--role-accent, #1c7a58)`, `--glow-blur`, `--glow-spread`, `--glow-strength`. Keep `--rail-w` offset in mind: SPA content sits beside the wheel rail on desktop, so component width ≠ viewport width → size via container queries on `.home-showcase`, not media queries. |
| i18n | `i18n.tsx` `D` | manifest keys, control labels | Add keys to both `id` and `en`; call `t(key)`. `alt` text is localized via `altKey`. |
| Vite/Flask static | `ms/frontend/public/` | `dist/` → Flask `static_folder` | Root-absolute `/media/modsports/<file>` strings in `media.ts`; files land in `dist/media/modsports/`; dev server serves them directly and proxies `/api` → `:5001`. Not content-hashed: if a file is replaced under the same name, bump a `?v=` suffix or rename. |
| Marks / verification | `npm run build` (`tsc --noEmit && vite build`) | `python app.py` manual smoke | No test suite exists; `tsc` is the contract gate for `RepKey`/`Tab`/`Result`; run one analysis with demo data (contains putri athletes) and open an old share to exercise guards. Update `ms/backend/CHANGES.md` for ML/norm changes. |

### External integrations

| Integration | Type | Protocol | Auth | Notes / gotchas |
|---|---|---|---|---|
| scikit-learn (`LogisticRegression`, `StandardScaler`, `make_pipeline`) | In-process Python library | none (no network) | n/a | Already installed (`scikit-learn>=1.4`, unpinned). Multiclass ≥3 classes ⇒ multinomial loss for every solver except `liblinear`; `predict_proba` = softmax `[S8]`. Use `solver="lbfgs"`, default regularization, **no** `multi_class=`, **no** `C=`/`alpha=` → works on 1.4 → 1.10. `StandardScaler` stays inside the pipeline in every LOO fold. |
| scikit-learn `logreg.py` FastAPI (:8000) | Separate process | HTTP, CORS `*` | none | Out of scope; same estimator on 4-class CSV is already multinomial. Do not couple the new work to it. |
| Vite 5 build | Build-time tool | `vite build` | n/a | `public/` copied verbatim, referenced by root-absolute URL only `[S10]`. No new npm dependencies are required for any item in scope (no carousel library, no extra animation library). |
| Browser APIs | Native platform | — | — | `matchMedia` + `useSyncExternalStore` `[S9]`; `IntersectionObserver` (`root` = rail element); Pointer Events for swipe; `document.visibilitychange`; `Element.scrollBy`; `loading`/`fetchpriority`/`decoding` attributes `[S7]`. |

### Gotchas checklist (review each before merging)

- [ ] `LogisticRegression(...)` has **no** `multi_class` argument and no explicit `C`/`alpha`; `solver="lbfgs"` present.
- [ ] `REPS` order is `orig, m2, m3, m5, m7` in both `ml.py` and `src/reps.ts`.
- [ ] `api.analyze` includes `sex`; `upload()` CSV limitation (defaults to putra) is known, not silently "fixed".
- [ ] `Evaluasi` uses `"diskusi"`; no backend alias added.
- [ ] `Tab` moved to `types.ts`; `media.ts` does not import `App.tsx`.
- [ ] `types.ts` `RepKey` widened; `App.tsx` slider `max={REPS.length - 1}`; old-share guard in place for basis table and PrintReport.
- [ ] First slideshow slide and first glow card are eager + `fetchPriority="high"`; every other image `loading="lazy"` + `decoding="async"`; every frame has fixed `aspect-ratio`; `onError` shows BrandPoster `[S7]`.
- [ ] No autoplay by default; if Play is added: rotation control is first focusable inside the carousel, stops on focus/hover/hidden tab, never starts under reduced motion, `aria-live` flips `off`/`polite` `[S1][S2]`.
- [ ] Current picker dot uses `aria-disabled="true"` (APG grouped pattern), controls are native `<button type="button">` `[S1]`.
- [ ] Inactive slides are `aria-hidden` and their CTA is not tabbable; do not use React 18 `inert` `[S3]`.
- [ ] `.glow-rail` is keyboard-focusable (`tabIndex={0}` + `aria-label`); sticky stage has no `overflow: hidden` ancestor and is disabled in narrow containers.
- [ ] New CSS covers `prefers-reduced-motion`, `prefers-contrast: more`, `@media print`; container queries (not viewport media queries) size the showcase because of the wheel rail.
- [ ] No new router, state library, CSS framework, or WebGL layer; styles stay in `styles.css` with `promo-`/`glow-` prefixes; copy added to both `id` and `en`.
- [ ] Dead code (`gallery.ts`, `ImageDeck.tsx`, `.deck-*` CSS, `public/images/README.txt`) removed only after replacement lands.

---

## Recommended Project Structure

```
ms/
├── backend/
│   ├── ml.py                     # EDIT: REPS + "m3", loo_logreg solver="lbfgs", "model" metadata in analyze()
│   ├── variables.py              # EDIT: per-sex norms for tinggi & vertical jump (putri values), VO2max/agility kept
│   ├── app.py                    # unchanged (already passes sexes)
│   ├── records.py                # unchanged ("diskusi" already correct)
│   ├── logreg.py                 # optional: solver="lbfgs" consistency only
│   └── CHANGES.md                # EDIT: note m3, multinomial, putri norms, best/prediction may shift
└── frontend/
    ├── public/
    │   ├── media/
    │   │   ├── shuttlecock-loop.jpg         # existing; seed src for PROMO/GLOW until real photos land
    │   │   └── modsports/                   # NEW: real promo/glow images
    │   │       └── README.txt               # file names, ratios (16:9 slideshow, 4:5 or 1:1 glow), max size, alt guidance
    │   └── images/                          # DELETE (was only README.txt for dead ImageDeck)
    └── src/
        ├── App.tsx                          # EDIT: import Tab & REPS, home-showcase wrapper, 2 mounts, slider max
        ├── api.ts                           # EDIT: analyze sends sex
        ├── types.ts                         # EDIT: Tab union, RepKey + "m3", Result.model?
        ├── reps.ts                          # NEW: single REPS list (order = display = tie-break)
        ├── media.ts                         # NEW: MediaItem, PROMO, GLOW
        ├── i18n.tsx                         # EDIT: promo.* / glow.* keys in id + en
        ├── usePrefersReducedMotion.ts       # NEW: useSyncExternalStore over matchMedia
        ├── useSnapRail.ts                   # NEW: IntersectionObserver active card + scrollBy paging for GlowSlider
        ├── styles.css                       # EDIT: --glow-* tokens, .home-showcase, .promo-*, .glow-*, print/reduced-motion/contrast
        ├── gallery.ts                       # DELETE (dead)
        └── components/
            ├── MediaFrame.tsx               # NEW: img + aspect-ratio + loading priority + BrandPoster onError fallback
            ├── PromoSlideshow.tsx           # NEW: home promo carousel above Menu utama
            ├── GlowSlider.tsx               # NEW: sticky stage + scroll-snap glow rail
            ├── ImageDeck.tsx                # DELETE (dead)
            ├── Features.tsx                 # EDIT: Evaluasi kind → "diskusi"
            └── PrintReport.tsx              # EDIT: import REPS from ../reps, guard missing reps in old snapshots
```

---

## Sources

- [S1] W3C WAI-ARIA Authoring Practices Guide — Carousel (Slide Show or Image Rotator) Pattern. https://www.w3.org/WAI/ARIA/apg/patterns/carousel/ — fetched 2026-12-26.
- [S2] APG — Auto-Rotating Image Carousel Example with Buttons for Slide Control. https://www.w3.org/WAI/ARIA/apg/patterns/carousel/examples/carousel-1-prev-next/ — search snippet 2026-12-26 ("If the user has chosen reduced motion in system settings, auto-rotation will always be paused on load").
- [S3] w3c/aria-practices issue #3476 — "Carousel pattern: Add guidance for inert off-screen slides". https://github.com/w3c/aria-practices/issues/3476 — search result 2026-12-26 (open guidance; treated as MEDIUM).
- [S4] MDN — CSS container queries (Guides/Containment/Container_queries). https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries — fetched 2026-12-26.
- [S5] MDN — CSS scroll snap (Guides/Scroll_snap). https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap — fetched 2026-12-26.
- [S6] Chrome for Developers — CSS scroll-state() (and MDN "Using container scroll-state queries"). https://developer.chrome.com/blog/css-scroll-state-queries — search result 2026-12-26, not fetched.
- [S7] web.dev — Browser-level image lazy loading for the web. https://web.dev/articles/browser-level-image-lazy-loading — fetched 2026-12-26.
- [S8] scikit-learn stable (1.10.0) — `sklearn.linear_model.LogisticRegression` API reference. https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html — fetched 2026-12-26.
- [S9] React docs — `useSyncExternalStore`. https://react.dev/reference/react/useSyncExternalStore — fetched 2026-12-26.
- [S10] Vite docs — Static Asset Handling (`public` directory). https://vite.dev/guide/assets — fetched 2026-12-26 (Vite 8 docs; `public/` semantics unchanged from the project's Vite 5).
- [S11] Secondary/corroborating search results (2026-12-26): TestParty "Accessible Carousel Patterns" https://testparty.ai/blog/accessible-carousel-patterns ; Blossom Carousel accessibility guide https://blossom-carousel.com/docs/a11y/accessibility-guide .
- Code facts: `ms/backend/ml.py`, `variables.py`, `app.py`, `records.py`, `requirements.txt`; `ms/frontend/src/App.tsx`, `api.ts`, `types.ts`, `i18n.tsx`, `styles.css`, `components/Features.tsx`, `components/PrintReport.tsx`, `components/Login.tsx`; `.planning/PROJECT.md`, `.planning/codebase/{ARCHITECTURE,STRUCTURE,CONVENTIONS}.md`, `.planning/20261226-ideation-beranda-promo-slider.md` — all read 2026-12-26.

---
*Architecture research for: MODSPORTS — beranda promo/glow slider + m3/multinomial LR refinement (brownfield Flask + React SPA)*
*Researched: 2026-12-26*
