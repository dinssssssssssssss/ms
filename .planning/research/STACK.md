# Stack Research

**Domain:** MODSPORTS — badminton talent-scouting full-stack web app (brownfield refinement of `ms/`: Flask REST API + React 18 / TypeScript / Vite SPA + scikit-learn)
**Researched:** 2026-12-26
**Confidence:** HIGH — package versions verified against the npm registry and PyPI JSON on 2026-12-26; scikit-learn behavior verified against 1.10.0 documentation, release notes, and tagged source (`1.7.0` vs `1.8.0`); UI guidance verified against W3C APG / WCAG 22 and MDN Baseline data.

> **Scope guard (`.planning/PROJECT.md`):** keep Flask + React 18 + TypeScript + Vite 5 + scikit-learn; no new framework; keep the SQLite/PostgreSQL dual path; every UI component responsive and respecting `prefers-reduced-motion`. Every recommendation below lives inside that box. No new runtime dependency is required for any active requirement.

## Recommended Stack

### Decision Summary

| Area | Use (prescriptive) | Do not use | Why |
|---|---|---|---|
| ML classifier | `make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, solver="lbfgs"))` with **no** `multi_class`, `penalty`, `C`, or `n_jobs` kwargs | `LogisticRegression(multi_class="multinomial")`, `penalty=`, `C=` | `multi_class` was removed in scikit-learn 1.8 and `penalty`/`n_jobs` in 1.10; for ≥3 classes and any solver except `liblinear`, `LogisticRegression` **always** optimizes the multinomial (softmax) loss. Passing the old kwargs crashes on a fresh install (which resolves 1.10.0). |
| ML dependency pin | `scikit-learn>=1.10,<2`, `numpy>=2.0,<3` | `scikit-learn>=1.4` floor alone | The `>=1.4` floor silently installs 1.10.0 today; code written against 1.4's signature fails at install time. |
| Modular reps | `REPS = {"orig": 0, "m2": 2, "m3": 3, "m5": 5, "m7": 7}`; all UI/table/chart code iterates response keys | Hard-coded `["orig","m2","m5","m7"]` in any component | Adding `m3` in the dict is the single source of truth; hard-coded lists drop `m3` from the basis table, accuracy chart, and predictions. |
| Promo slideshow | React state + native CSS scroll-snap rail, real `<button>` controls, manual-first autoplay, APG carousel semantics | Swiper / Embla / react-slick / GSAP / autoplay-on-load | Zero new dependencies, reuses the `.slider`/`.slide` pattern already in `styles.css`, and accessibility is explicit rather than library-dependent. |
| Sticky glow slider | `position: sticky` stage + horizontal scroll-snap rail + CSS-only glow (`box-shadow` / pseudo-element `opacity` + `color-mix()` tokens `--glow-*`) | JS scroll-jacking, new WebGL layer, animated `filter: blur()` | Sticky is native, GPU-cheap, keyboard/AT-safe, and degrades to a plain rail by media query. |
| Responsive system | Mobile-first CSS with `@container` (inline-size), `clamp()`, `aspect-ratio`, `min-height: 100svh`, flex/grid wrap | JS resize listeners for layout, fixed pixel widths, `100vh` heroes | Container queries are Baseline Widely available (Feb 2023) and respond to the card/section, not just the viewport. |
| Motion & contrast | `@media (prefers-reduced-motion: reduce)` plus a `usePrefersReducedMotion()` hook built on `useSyncExternalStore`; `@media (prefers-contrast: more)` and `forced-colors` fallbacks | One-shot `matchMedia` read in `useEffect` for React-rendered behavior; `prefers-reduced-transparency` as the only fallback | Both media features are Baseline Widely available; the hook re-renders live when the OS setting changes. |
| Images | `<img>`/`<picture>` with AVIF/WebP + JPEG fallback, `srcset`/`sizes`, intrinsic `width`/`height` + `aspect-ratio`; first slide eager + `fetchpriority="high"`, off-screen slides lazy + `fetchpriority="low"` | Lazy-loading the first visible slide, CSS `background-image` promos, animated GIF/video slides | First visible promo image is the LCP candidate; lazy-loading it or hiding it from the preload scanner directly delays LCP. |
| Existing libs | Keep `chart.js` 4.5.1, `lucide-react` 0.460.0, `framer-motion` 14.9.1 at locked versions | Bumping majors or adding libraries mid-refinement | Lockfile already resolves cleanly; caret ranges keep them inside their majors. |

### Core Technologies

| Technology | Version (verified 2026-12-26) | Purpose | Why Recommended |
|---|---|---|---|
| Python | 3.12–3.15 (local interpreter: 3.15.2) | Backend runtime | scikit-learn 1.10.0 and NumPy 2.5.5 both declare `requires_python >=3.12` on PyPI. Document the minimum in the backend README; no runtime change. |
| Flask | 3.1.3 (released 2026-02-19) | REST API under `/api/*`, `@login_required`, record rules, static SPA hosting from `ms/frontend/dist` | Already the backend and currently latest. Keep blueprints, `login_required`, and the `/api/*` JSON error handler as-is. Pin `flask>=3.1,<4`. |
| scikit-learn | 1.10.0 (released 2026-12-09) | `StandardScaler` + `LogisticRegression` inside `make_pipeline` | In 1.10, `LogisticRegression` has **no** `multi_class`, `penalty`, or `n_jobs` parameter; multiclass (≥3 classes) uses the multinomial loss for every solver except the deprecated `liblinear`. Default `solver="auto"` resolves to `lbfgs` when `l1_ratio=0`. Pin `scikit-learn>=1.10,<2`. |
| NumPy | 2.5.5 (released 2026-11-15) | Scoring math and LOO arrays in `ml.py` | Current release; same Python 3.12–3.15 support as scikit-learn 1.10. Pin `numpy>=2.0,<3`. |
| React / React DOM | 18.3.1 (released 2024-04-26; final 18.x) | SPA UI in `ms/frontend/src` | Locked by PROJECT.md constraint. Upstream latest is 19.3.1 — migration is out of scope. React 18 already ships `useSyncExternalStore` and `useId`, which is all the new UI needs. Keep `18.3.1` exact with `@types/react` 18.3.31 / `@types/react-dom` 18.3.7. |
| TypeScript | 5.9.3 (final 5.x) | Type checking via `tsc --noEmit` in `npm run build` | Satisfies `^5.4.0` in `package.json` and stays inside major 5. Upstream latest is 7.1.2 — do not chase it in this refinement. |
| Vite + React plugin | 5.4.21 + `@vitejs/plugin-react` 4.7.0 | Dev server (proxy `/api` → `:5001`) and production build | 5.4.21 is the last 5.x published; requires Node `^18.0.0 || >=20.0.0` (local Node v24.18.0). Upstream latest is Vite 8.4.6 — out of scope. |
| CSS platform (no framework) | — | Slideshow layout, glow tokens, responsive rules, motion preferences | `scroll-snap`, `@container`/`container-type`, `color-mix()`, `aspect-ratio`, `prefers-reduced-motion`, `prefers-contrast`, `:focus-visible` are all **Baseline Widely available** and already used in `styles.css` / `OptionWheel.css`. Adding a CSS framework would be a stack change. |
| Storage (unchanged) | SQLite default `scouting_v3.db`; PostgreSQL via `DATABASE_URL` | Users, generic records, shares | Active scope adds no tables or columns. Any SQL touched (e.g. none expected) must keep `?` placeholders and work in both branches of `db.py`. |

### Machine Learning — Multinomial Logistic Regression (`ms/backend/ml.py`)

**Use this configuration:**

```python
# ms/backend/ml.py
REPS = {"orig": 0, "m2": 2, "m3": 3, "m5": 5, "m7": 7}   # m3 inserted in numeric order

# loo_logreg() — the call shape stays; multinomial is automatic for 4 classes
model = make_pipeline(
    StandardScaler(),
    LogisticRegression(max_iter=2000, solver="lbfgs"),
)
```

Why this is the correct call on every version that can be installed today (HIGH confidence — verified against docs + changelogs + source):

- **`multi_class` is gone, not merely deprecated.** It was deprecated in 1.5.0 ("for 3 and more classes, it will always use multinomial"; removal planned for 1.8). The parameter still exists in the `1.7.0` tagged source (`_check_multi_class`) and is absent from the `1.8.0` tagged source. Passing `multi_class="multinomial"` therefore raises `TypeError` on scikit-learn ≥ 1.8 (and emits a `FutureWarning` on 1.5–1.7). A fresh `pip install -r requirements.txt` today installs 1.10.0.
- **Multinomial is the default, not an option.** Per the 1.10.0 API docs: for multiclass problems (`n_classes >= 3`) all solvers except `liblinear` optimize the penalized multinomial loss, and `predict_proba` uses the softmax. `liblinear` is deprecated since 1.10 (removal 1.12) and raises for `n_classes >= 3`. So `LogisticRegression(max_iter=2000)` on the existing pipeline is already a true 4-class Multinomial Logistic Regression — the refinement is to document/intent it and stop anything that implies OvR.
- **`penalty` and `n_jobs` were removed in 1.10; `C` is deprecated since 1.10** (removed 1.14) in favour of `alpha = 1/C`. Defaults are unchanged in effect: `alpha=1.0` ≡ old `C=1.0`. **Pass neither `C` nor `alpha`** — the default is the only spelling that works on both ≤1.9 and ≥1.10. Only if tuning becomes a requirement: pin `scikit-learn>=1.10,<2` and pass `alpha` (larger = stronger penalty), never `C`.
- **`solver="lbfgs"`** is supported and not deprecated in 1.4 through 1.10, handles multinomial and missing classes in a fold, and is what `solver="auto"` (new default in 1.10) selects for L2 (`l1_ratio=0`). Stating it explicitly makes the multinomial choice obvious to readers.
- **Keep `StandardScaler` inside `make_pipeline` per fold** (existing code). Fitting the scaler on all rows before LOO would leak fold information into the training features.
- **Keep the single-class fold guard** (`len(set(y[keep])) < 2`) in `loo_logreg`. `LogisticRegression` cannot fit one class; on small cohorts a fold may also lack some of the 4 classes, which `lbfgs` handles by predicting among the classes present in that fold (`classes_`).
- **Optional, only if the UI is changed to show confidence:** `model.predict_proba(F[i:i+1])[0]` returns softmax probabilities ordered by `model.classes_`; zip them with `classes_` rather than assuming the `LEVELS` order.
- **`best` tie-breaking follows dict order.** `best = max(acc, key=lambda k: acc[k])` returns the first key on ties, so inserting `m3` between `m2` and `m5` changes tie order to `orig → m2 → m3 → m5 → m7`. Expected and harmless, but record it in the phase notes so a changed `best` on ties is not mistaken for a bug.
- **Do not over-claim accuracy.** LOO accuracy in `ml.py` measures agreement with the rule-based labels produced by weighted scores (`CONCERNS.md` #16). It is self-consistency, not validated predictive performance; keep UI copy factual ("akurasi kesesuaian dengan label aturan") and do not present it as a validated model metric.
- **Emit all reps generically.** `analyze()` already loops over `REPS`; verify that every frontend consumer (`Result`, basis table, ML accuracy chart, `PrintReport`, share payload rendering) reads `Object.keys(result.accuracy)` / `athlete.reps` / `athlete.logreg` rather than a hard-coded list.

Version behavior reference (HIGH confidence):

| scikit-learn | `multi_class` kwarg | `penalty` / `n_jobs` | `C` / `alpha` | `LogisticRegression(max_iter=2000, solver="lbfgs")` |
|---|---|---|---|---|
| 1.4 | accepted; `auto` + lbfgs → multinomial for 4 classes | present | `C=1.0` default | Works, multinomial |
| 1.5–1.7 | accepted but deprecated (FutureWarning planned removal) | present | `C=1.0` default | Works, multinomial (warning only if kwarg passed) |
| 1.8–1.9 | **removed** | 1.8 deprecates `penalty`, `n_jobs`; 1.10 removes them | `C=1.0` default | Works, multinomial |
| 1.10 (current) | removed | `penalty`, `n_jobs` removed; `liblinear`, `dual`, `intercept_scaling` deprecated (removal 1.12) | `alpha=1.0` new default; `C` deprecated (removal 1.14) | Works, multinomial (`solver="auto"` → `lbfgs`) |

Sources: [LogisticRegression API (1.10.0)](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html), [What's new 1.5](https://scikit-learn.org/stable/whats_new/v1.5.html), [1.8](https://scikit-learn.org/stable/whats_new/v1.8.html), [1.10](https://scikit-learn.org/stable/whats_new/v1.10.html), [`_logistic.py` @ 1.7.0](https://raw.githubusercontent.com/scikit-learn/scikit-learn/1.7.0/sklearn/linear_model/_logistic.py), [`_logistic.py` @ 1.8.0](https://raw.githubusercontent.com/scikit-learn/scikit-learn/1.8.0/sklearn/linear_model/_logistic.py).

### UI — Promo Slideshow, Sticky Glow Slider, Responsive & Accessible

**Component approach (no new dependencies):**

| Piece | Implementation | Notes |
|---|---|---|
| `src/media.ts` (media manifest) | Typed array of slides: `id`, `src`/`srcset` per format, `width`, `height`, `alt`, i18n keys for title/body/CTA, `role`/audience tag | Replaces dead `gallery.ts` + `ImageDeck.tsx`; assets in `public/media/modsports/`. |
| `PromoSlideshow` (beranda, above Menu utama) | `<section role="region" aria-roledescription="carousel" aria-label=…>` containing a scroll-snap rail (`overflow-x: auto; scroll-snap-type: x mandatory`) with `scroll-snap-align: center` slides | CTA buttons call existing `go(id)` so `needR` gate ("ISI DATA.") and role filtering keep working. Slide copy via `i18n.tsx` keys (ID/EN). |
| `GlowSlider` (sticky stage) | Wrapper with extra block size; inner stage `position: sticky; top: clamp(12px, 6vh, 48px)`; horizontal scroll-snap rail inside; active slide tracked with `IntersectionObserver` (or rAF-throttled scroll) | Enable sticky only at `@media (min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)`; otherwise render a normal rail (`position: static`, `min-height: auto`). Never put `overflow: hidden` on an ancestor of a sticky element. |
| Glow effect | CSS tokens `--glow-hue`, `--glow-strength`, `--glow-blur` per role derived with `color-mix(in oklch, var(--role-accent) 55%, transparent)`; static glow on `::after` with `opacity` transition for the active slide | Animate only `transform`/`opacity`; no WebGL, no animated `filter: blur()`. Under `prefers-reduced-motion: reduce` keep the static glow, drop pulsing/transitions. Under `prefers-contrast: more` / `forced-colors: active` swap glow for a solid border. |
| Motion preferences | CSS `@media (prefers-reduced-motion: reduce)` (already used in `styles.css`) **plus** `usePrefersReducedMotion()` built on `useSyncExternalStore` subscribing to `matchMedia("(prefers-reduced-motion: reduce)")` | The hook gates *behavior* React controls (autoplay timer, `scroll-behavior: smooth`, animated counters), not just styles. |
| Stable IDs | `useId()` from React 18 for linking rotation control, slide labels, and picker buttons | Avoids hand-rolled id counters; SSR-safe if the app ever gains SSR. |

**CSS features — use freely (all Baseline Widely available, verified on MDN 2026-12-26):**

| Feature | Baseline since | Use for |
|---|---|---|
| `scroll-snap-type` / `scroll-snap-align` | Apr 2022 | Horizontal rail paging for both slideshow and glow slider |
| `scroll-snap-stop: always` | Jul 2022 | Prevent a fast swipe skipping slides on touch |
| `@container` / `container-type: inline-size` | Feb 2023 | Slide/card internal layout responding to the dashboard section width (mobile, tablet, desktop, narrow split panes) |
| `color-mix()` | May 2023 | Deriving `--glow-*`, borders, and tints from `--role-accent` without new tokens |
| `aspect-ratio` | Sep 2021 | Fixed slide media ratio to prevent layout shift |
| `clamp()` | Jul 2020 | Fluid type, spacing, sticky offsets |
| `prefers-reduced-motion` | Jan 2020 | Disable autoplay, smooth scrolling, glow pulse, parallax |
| `prefers-contrast` | May 2022 | `more` → stronger borders, solid surfaces, brighter focus ring |
| `forced-colors` | Widely available | Ensure controls keep visible borders in Windows High Contrast |
| `:focus-visible` | Mar 2022 | Visible 2px+ focus ring on all controls (already used in `SpecularButton.css`) |
| `@media (hover: hover)` | Dec 2018 | Gate hover-only lift effects so touch devices don't get sticky hover |
| `text-wrap: balance` / `pretty` | Mar 2024 | Slide headline/body wrapping (optional) |
| `100svh` / `100dvh` | Widely available | Replace `100vh` on full-height sticky/hero sections; keep `100vh` fallback line first |

**Treat as progressive enhancement only (not Baseline-wide on 2026-12-26):**

- **Scroll-driven animations (`animation-timeline: view()/scroll()`)** — MDN shows no Baseline marker. Do not make content or controls depend on them. If used for a fade-in, wrap in `@supports (animation-timeline: view())` and disable under `prefers-reduced-motion: reduce`.
- **`overscroll-behavior-x: contain`** — MDN marks it as not Baseline-wide. Keep `overflow-x: auto` + scroll-snap as the containment mechanism; `overscroll-behavior` is a bonus.
- **`prefers-reduced-transparency`** — limited availability; use `prefers-contrast: more` + `forced-colors` + solid fallbacks instead.
- **`@property`** — newly available since Jul 2024; optional for animatable glow angles only, with static fallback.
- **`fetchpriority`** — newly available since Oct 2024; safe as a hint (browsers that ignore it just load normally).

**Carousel accessibility contract (W3C APG Carousel pattern + WCAG 2.2.2 — HIGH confidence):**

1. **Container:** `role="region"` (or `group`) + `aria-roledescription="carousel"` + `aria-labelledby` pointing at the visible heading (or `aria-label`); the accessible name must **not** contain the word "carousel".
2. **Slides:** each slide is `role="group"` + `aria-roledescription="slide"` with an accessible name like `"1 dari 5"` / `"Slide 2 of 5"` (no word "slide" in the name per APG note; localise consistently).
3. **Controls:** previous, next, slide pickers, and the rotation control are **native `<button type="button">`** elements. The rotation control is the **first** element in the tab sequence inside the carousel and its accessible label changes to describe the next action ("Jeda rotasi" ↔ "Mulai rotasi"); no `aria-pressed`. Active picker button uses `aria-disabled="true"`, not `disabled`, so it remains reachable.
4. **Auto-rotation is manual-first (off by default).** If the planner enables autoplay, APG + WCAG 2.2.2 require: a pause/start mechanism (auto-start movement lasting > 5 s in parallel with other content), rotation stops when keyboard focus enters the carousel and when the pointer hovers, and it **does not resume on its own** (only via the rotation control). Pause-only-on-focus is explicitly insufficient for 2.2.2.
5. **Live region:** wrapper around slides gets `aria-atomic="false"` and `aria-live="off"` while auto-rotating; `aria-live="polite"` only when rotation is stopped. Never `polite` during autoplay.
6. **Motion:** `prefers-reduced-motion: reduce` → no autoplay, `scroll-behavior: auto`, no glow pulse/transform animations; manual navigation still works instantly.
7. **Keyboard & focus:** native buttons and the scrollable rail give Tab / Shift+Tab and Enter/Space for free; do not add key handlers that swallow scrolling. Focus outline must not be hidden by the sticky stage (WCAG 2.4.11 Focus Not Obscured).
8. **Target size:** pointer targets ≥ 24×24 CSS px minimum (WCAG 2.5.8 AA) — aim for 44×44 for dots/arrows (WCAG 2.5.5 AAA).
9. **Contrast:** text over images needs a scrim/solid backdrop to hold 4.5:1 body / 3:1 large text (WCAG 1.4.3); glow alone is never the only state indicator.
10. **Named controls:** icon-only buttons need accessible names (`aria-label` from `i18n.tsx`), matching `CONCERNS.md` #35.

**Image delivery rules (web.dev LCP guidance — HIGH confidence):**

- Render slides as semantic `<img>` (or `<picture>` with AVIF/WebP sources and JPEG fallback), never CSS `background-image` for content images — the preload scanner must be able to discover the LCP candidate in the initial HTML.
- First visible slide: no `loading="lazy"`, add `fetchpriority="high"` (only on that one image) and `decoding="async"`. All other slides that exist in the DOM at startup: `loading="lazy"`, `fetchpriority="low"`, `decoding="async"`.
- Always set intrinsic `width`/`height` (matching the asset's real ratio) and CSS `aspect-ratio` + `object-fit: cover` to prevent layout shift.
- Provide `srcset`/`sizes` with at least 2 widths (e.g. 480w, 960w, 1440w); keep the first slide's transfer size small (target ≤ ~150 KB for the hero-size asset).
- No animated GIF/video promo slides: large payloads, uncontrollable motion, and no reduced-motion story. Static stills with a CSS-only glow.
- Keep images same-origin under `public/media/modsports/` (served by Flask from `dist/`) — the existing fonts are cross-origin; promo images should not add another connection.

**Responsive contract (all breakpoints, per PROJECT.md):**

- Mobile-first base styles; layout changes at `@container` thresholds on the dashboard section (`container-type: inline-size`) plus existing viewport breakpoints only where the page shell (not the component) changes.
- `flex-wrap: wrap` + `minmax()` grids instead of fixed columns; text and spacing via `clamp()`; slide width `min(88cqw, 26rem)` so one card is visible on phones and 2–3 on tablets/desktops.
- Slideshow on phones: single slide, full-width, controls below the image with ≥44 px hit areas; on `@media (pointer: coarse)` rely on native swipe scrolling (no drag libraries).
- Print: keep new sections out of `@media print` (reuse the existing print-hide list for Aurora/wheel/topbar) and keep read-only (`?s=`) and `atlet` role views free of autoplay/sticky behavior.
- Keep header/hero title text as real text (not baked into images) so it scales, translates (ID/EN), and is screen-reader accessible.

### Supporting Libraries

| Library | Version (locked) | Purpose | When to Use |
|---|---|---|---|
| chart.js | 4.5.1 (latest 4.6.4) | Accuracy bar chart across representations | Already used via `ChartCanvas`; feed it `Object.entries(result.accuracy)` so `m3` appears with no new code. Do not bump to 4.6.x in this task. |
| lucide-react | 0.460.0 (latest 1.96.0) | Chevron / pause / play / dot icons | Already installed; import icons already present in the bundle. Do not upgrade to 1.x mid-refinement. |
| framer-motion | 14.9.1 (latest 15.0.3) | Existing animation in `Features.tsx`, `ProfileMenu.tsx` | Leave existing usages alone. **Do not use it for the new slideshow/glow slider** — CSS scroll-snap + transitions cover it with less JS and no motion-trap. |
| React 18 built-ins: `useSyncExternalStore`, `useId` | 18.3.1 | `usePrefersReducedMotion()` store subscription; stable ARIA ids | Built in; no dependency needed. `useEffect`-only media reads are acceptable for imperative code (as `Login.tsx` does) but not for React-rendered behavior. |
| Flask 3.1.3 + Jinja2 3.1 | existing | API + SPA static serving + PDF template | Unchanged. |
| SQLite / PostgreSQL adapter (`db.py`) | existing | Persistence | Unchanged by this scope; keep `?` placeholders and both SQL branches if touched. |
| Separate FastAPI panel (`logreg.py`, FastAPI 0.168.5, uvicorn 0.58.0, pandas 3.1.2) | existing | Standalone logistic-regression demo | Out of scope; leave untouched. |

### Development Tools

| Tool | Purpose | Notes |
|---|---|---|
| `npm ci` (lockfileVersion 3) | Deterministic frontend install | No new frontend package is needed for any active requirement; `package-lock.json` already pins React 18.3.1, Vite 5.4.21, TS 5.9.3. |
| `npm run build` (`tsc --noEmit && vite build`) | The only automated verification gate | Must pass; there is no test/lint config and adding one is out of scope. |
| `python -m py_compile ms/backend/ml.py ms/backend/variables.py ms/backend/app.py` | Fast syntax gate for backend edits | Alongside a direct `analyze()` call or `/api/analyze` smoke test. |
| Python venv + `pip install -r requirements.txt` | Backend dependency install | Python 3.12+ (local 3.15.2). Update the three touched ML lines to `flask>=3.1,<4`, `numpy>=2.0,<3`, `scikit-learn>=1.10,<2`; do not add packages. |
| Flask dev server `:5001` + Vite dev server (proxy `/api`) | Local run (`python app.py` + `npm run dev`) | Keep `npm run build` output served by Flask for the final smoke test. |
| Browser DevTools Rendering panel (emulate `prefers-reduced-motion: reduce`, `prefers-contrast: more`, `forced-colors`), Lighthouse / Performance panel | Manual accessibility + LCP verification | No Playwright/axe installed; manual matrix at 360 / 768 / 1280 / 1440 px. |
| Keyboard-only pass + screen-reader spot check | Verify carousel semantics, focus order, pause control | Rotation control must be first Tab stop inside the carousel. |

### Key Findings & Confidence

| # | Claim | Verified finding | Confidence | Source |
|---|---|---|---|---|
| 1 | `multi_class` kwarg is removed | Deprecated in 1.5.0; still present in `1.7.0` tagged source; absent from `1.8.0` tagged source; absent from 1.10.0 API signature | HIGH | [1.5 changelog](https://scikit-learn.org/stable/whats_new/v1.5.html), [1.7 source](https://raw.githubusercontent.com/scikit-learn/scikit-learn/1.7.0/sklearn/linear_model/_logistic.py), [1.8 source](https://raw.githubusercontent.com/scikit-learn/scikit-learn/1.8.0/sklearn/linear_model/_logistic.py), [API docs](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html) |
| 2 | Multinomial is automatic for 4 classes | 1.10 docs: for `n_classes >= 3` all solvers except `liblinear` optimize the penalized multinomial loss; `predict_proba` uses softmax; `liblinear` raises for `n_classes >= 3` and is deprecated | HIGH | [API docs](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html), [1.10 changelog](https://scikit-learn.org/stable/whats_new/v1.10.html) |
| 3 | `C` → `alpha` and other 1.10 API changes | `C` deprecated 1.10, removed 1.14, `alpha = 1/C`, default `alpha=1.0`; `penalty` and `n_jobs` removed in 1.10; `liblinear`, `dual`, `intercept_scaling` deprecated (removal 1.12); `solver="auto"` new default → `lbfgs` for `l1_ratio=0` | HIGH | [1.10 changelog](https://scikit-learn.org/stable/whats_new/v1.10.html) |
| 4 | Current package versions | Flask 3.1.3; scikit-learn 1.10.0 (2026-12-09); NumPy 2.5.5; React 19.3.1 latest (18.3.1 is final 18.x, 2024-04-26); Vite 8.4.6 latest (5.4.21 final 5.x); TypeScript 7.1.2 latest (5.9.3 final 5.x); plugin-react 6.4.0 latest (4.7.0 final 4.x) | HIGH | PyPI JSON + npm registry, queried 2026-12-26 |
| 5 | Python floor moved | scikit-learn 1.10.0 and NumPy 2.5.5 both declare `requires_python >=3.12` (classifiers 3.12–3.15); Flask 3.1.3 needs `>=3.9` | HIGH | PyPI JSON, 2026-12-26 |
| 6 | CSS features are safe defaults | Baseline Widely available since: `scroll-snap-type` Apr 2022, `scroll-snap-stop` Jul 2022, `@container`/`container-type` Feb 2023, `color-mix()` May 2023, `aspect-ratio` Sep 2021, `prefers-reduced-motion` Jan 2020, `prefers-contrast` May 2022, `:focus-visible` Mar 2022, `@media (hover)` Dec 2018 | HIGH | MDN feature pages (checked 2026-12-26), e.g. [scroll snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap), [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) |
| 7 | Some features are not safe as dependencies | Scroll-driven animations: no Baseline marker; `overscroll-behavior`: not Baseline-wide; `prefers-reduced-transparency`: not Baseline-wide; `fetchpriority` and `content-visibility`: newly available 2024; `@property`: newly available Jul 2024 | MEDIUM-HIGH | MDN feature pages (checked 2026-12-26) |
| 8 | Carousel semantics are specified | APG: `aria-roledescription="carousel"` container, `role="group"` + `aria-roledescription="slide"` slides with names like "3 of 10", native buttons, rotation control first in tab order with changing label and no `aria-pressed`, stop on focus/hover, no auto-resume, `aria-live="off"` while rotating | HIGH | [W3C APG Carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) |
| 9 | Autoplay is regulated | WCAG 2.2.2 (Level A): auto-starting moving/auto-updating content running > 5 s alongside other content needs a pause/stop/hide control; focus-only pause is not a valid mechanism | HIGH | [Understanding SC 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) |
| 10 | Target size & contrast thresholds | WCAG 2.5.8 AA: 24×24 CSS px minimum; 2.5.5 AAA: 44×44; 1.4.3 AA: 4.5:1 body / 3:1 large text; 2.4.11 AA: focus not entirely obscured; 2.3.3 AAA: interaction-triggered motion can be disabled | HIGH | [SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [SC 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html), [SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [SC 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [SC 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) |
| 11 | LCP rules for carousels | Target LCP ≤ 2.5 s; never `loading="lazy"` the LCP image; `fetchpriority="high"` on the LCP image only; `fetchpriority="low"` for off-screen carousel slides; modern formats (AVIF/WebP); LCP resource must be discoverable in initial HTML | HIGH | [web.dev — Optimize LCP](https://web.dev/articles/optimize-lcp), [Fetch Priority](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/fetchPriority) |
| 12 | React 18 APIs exist | `useSyncExternalStore` and `useId` are documented React hooks; React 18.3.1 is the final 18.x (Apr 2024); React 19.3.1 is current latest | HIGH | [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore), [useId](https://react.dev/reference/react/useId), npm registry |
| 13 | Vite 5 runtime | `vite@5.4.21` engines: Node `^18.0.0 || >=20.0.0`; `@vitejs/plugin-react@4.7.0` peers: `vite ^4.2.0 || ^5.0.0 || ^6.0.0 || ^7.0.0`; local Node v24.18.0 | HIGH | npm registry, 2026-12-26 |
| 14 | LOO accuracy is circular | Labels come from weighted rule scores; logistic regression is trained on those same labels, so "accuracy" is agreement with the rules, not external validity | HIGH | `ms/backend/ml.py`, `.planning/codebase/CONCERNS.md` #16 |

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|---|---|---|
| CSS scroll-snap rail + native buttons (`GlowSlider`, `PromoSlideshow`) | Swiper / Embla Carousel / Keen Slider / react-slick / Splide | Only when slides number in the hundreds (virtualisation), free-mode momentum/loop with zoom is a hard requirement, or the team is willing to own a new dependency and audit its a11y. For 3–6 promo slides in a no-new-dependency refinement, the added bundle, CSS overrides, and library a11y config are net negative. |
| Native CSS glow (`box-shadow` / pseudo-element `opacity` + `color-mix` tokens) | New WebGL / three.js glow layer, or animated `filter: blur()` on large surfaces | Only when the glow is itself the product surface (3D scene). The app already mounts a full-viewport WebGL `Aurora` background; a second GPU layer hurts low-end Android, battery, and has no accessible fallback. |
| `position: sticky` stage under media-query gates | JS scroll-jacking (`wheel`/`touchmove` `preventDefault` + transform) | Never here. Scroll-jacking breaks keyboard/AT, fights scroll-snap, and creates vestibular risk; sticky gives the same hold effect natively. |
| Container queries + media queries | JS `ResizeObserver` toggling layout classes | Use `ResizeObserver` only to redraw canvas charts (`ChartCanvas`); layout switching belongs in CSS. |
| `useSyncExternalStore` + `matchMedia` store | One-shot `matchMedia(...).matches` inside `useEffect` | One-shot reading is fine for non-reactive imperative code (e.g. `Login.tsx` timeline). The store hook is required when React-rendered behavior (autoplay timer, hidden controls) must react live to OS preference changes. |
| Manual-first autoplay (off until the user presses play) | Autoplay-on-load with a pause button | Only for unattended kiosk displays where motion is required; then implement full APG/WCAG 2.2.2 (rotation control first in tab order, pause on hover/focus, no auto-resume, `aria-live="off"`, disable under reduced motion, stop after one cycle). |
| `LogisticRegression(max_iter=2000, solver="lbfgs")` with no `multi_class` | `LogisticRegression(multi_class="multinomial")` | Never: the kwarg is removed in ≥1.8 and warns on 1.5–1.7. If pinned to ≤1.4 for some reason, `multi_class="auto"` + `lbfgs` already selects multinomial. |
| True multinomial via `LogisticRegression` | `OneVsRestClassifier(LogisticRegression())` | Only if the requirement changes to one-vs-rest (4 independent binary classifiers). It contradicts the PROJECT.md requirement for a multinomial model. |
| Default regularization (`alpha=1.0` ≡ old `C=1.0`) | Passing `C=` / `alpha=` explicitly | Pass `alpha` only if tuning is required **and** the floor is pinned to `scikit-learn>=1.10,<2`. `C` is deprecated (warning) and removed in 1.14; `alpha` does not exist on ≤1.9. |
| `solver="lbfgs"` | `newton-cholesky` or `solver="auto"` | `newton-cholesky` is a valid choice for tiny feature counts with many samples but adds no benefit at n = 6–12 and hides the version-neutral intent; `auto` resolves to `lbfgs` anyway in 1.10 when `l1_ratio=0`. |
| `StandardScaler` inside `make_pipeline` per LOO fold | Scaling the full feature matrix once before the loop | Never for evaluation — leaks held-out fold statistics and overstates accuracy. Acceptable only for a final production fit after evaluation. |
| Stay on React 18.3.1 / Vite 5.4.21 / TS 5.9.3 | React 19.3.1 / Vite 8.4.6 / TypeScript 7.1.2 | Only in a separate, explicitly planned modernization milestone after this refinement ships. Mixing major upgrades into bug-fix/feature work multiplies the smoke-test surface and violates the PROJECT.md constraint. |
| Keep Flask blueprints + raw SQL + separate FastAPI panel | Merge `logreg.py` into Flask, or rewrite `db.py` on an ORM | Out of scope (PROJECT.md); `logreg.py` is an optional standalone demo panel that is not integrated with auth or the database. |
| `<img>` / `<picture>` with AVIF/WebP + `srcset` | CSS `background-image` promos | Background images need an explicit `<link rel="preload">` to be discovered early and carry no alt text; use them only for purely decorative gradients/textures. |
| Plain CSS tokens in `styles.css` + inline custom properties | Tailwind, CSS-in-JS, Bootstrap/MUI | Existing convention is global CSS + custom properties (`--role-accent`, `--role-tint`); a framework would be a stack change and a bundle-size regression. |

## What NOT to Use

| Avoid | Why | Use Instead |
|---|---|---|
| `LogisticRegression(multi_class="multinomial" \| "ovr" \| "auto")` | Parameter removed in scikit-learn 1.8 (raises `TypeError` on the 1.10.0 that a fresh install resolves to); only warns on 1.5–1.7 | Plain `LogisticRegression(max_iter=2000, solver="lbfgs")` — multinomial is automatic for 4 classes |
| `penalty=`, `n_jobs=`, `solver="liblinear"`, `dual=`, `intercept_scaling=` | `penalty`/`n_jobs` removed in 1.10; `liblinear`/`dual`/`intercept_scaling` deprecated in 1.10 with removal in 1.12; `liblinear` cannot fit multinomial and raises/uses OvR | Defaults + `l1_ratio` only if penalty type ever needs tuning |
| Passing `C=` explicitly (or `alpha=` while floor is `>=1.4`) | `C` deprecated since 1.10 (FutureWarning; removed 1.14); `alpha` does not exist on ≤1.9, so either spelling breaks one end of the floor | Pass neither; default `alpha=1.0` equals old `C=1.0`. Pin `scikit-learn>=1.10,<2` and use `alpha` only when tuning |
| Leaving `requirements.txt` floor at `scikit-learn>=1.4` while writing against the 1.4 signature | `>=1.4` resolves to 1.10.0 today; the code crashes at install time with no lock file to hold it back | `scikit-learn>=1.10,<2`, `numpy>=2.0,<3`, `flask>=3.1,<4`; `npm ci` for the frontend |
| New carousel libraries (Swiper, Embla, Keen Slider, react-slick, Splide) | New runtime dependency + CSS, duplicates the existing scroll-snap pattern, a11y not automatic, conflicts with the "no new framework/stack" constraint | CSS scroll-snap rail + native `<button>` controls per W3C APG |
| GSAP / new animation engine | Overkill for 3–6 slides; licence/maintenance weight; second animation system beside framer-motion | CSS transitions on `transform`/`opacity`; existing framer-motion only where already used |
| WebGL / three.js glow layer or animated `filter: blur()` | Extra GPU/battery cost on low-end Android on top of `Aurora`, no a11y fallback unless re-implemented, reduced-motion handling becomes manual | CSS `box-shadow`/pseudo-element `opacity` + `color-mix()` `--glow-*` tokens |
| JS scroll-jacking (`wheel`/`touchmove` `preventDefault`, transform scrubbing) | Breaks keyboard and assistive tech, fights native scroll-snap, triggers vestibular issues | `position: sticky` stage + native horizontal scroll |
| Un-gated `animation-timeline: view()/scroll()` for required content | Not Baseline on MDN (2026-12-26) and absent in older browsers; content could never appear | Plain layout with optional `@supports (animation-timeline: view())` enhancement, disabled under reduced motion |
| `prefers-reduced-transparency` or `overscroll-behavior` as the only mechanism | Both are not Baseline-wide per MDN; older browsers ignore them silently | `prefers-contrast: more` + `forced-colors` + solid fallbacks; `overflow-x: auto` + `scroll-snap-type` for containment |
| Autoplay on load without a pause control; pause only on focus; auto-resume on blur/mouse-out | Violates WCAG 2.2.2 (Level A) and the APG carousel pattern | Manual-first autoplay; if enabled, rotation control first in tab order, pause on hover/focus, no auto-resume |
| `aria-live="polite"` on an auto-rotating carousel | Screen reader announces every rotation and interrupts reading | `aria-live="off"` while rotating; `polite` only when rotation is stopped |
| `loading="lazy"` on the first visible promo slide / CSS `background-image` promos | Delays the LCP candidate and hides it from the preload scanner; LCP target is ≤ 2.5 s | Eager first slide with `fetchpriority="high"`, real `<img>` with dimensions; lazy + `fetchpriority="low"` for the rest |
| Animated GIF / video promo slides, multi-MB PNGs | Huge transfer size, motion that cannot be paused or reduced, no benefit over AVIF/WebP stills | AVIF/WebP with JPEG fallback, `srcset`/`sizes`, ≤ ~150 KB hero asset |
| `100vh` for full-height sticky/hero sections on mobile | Mobile browser chrome makes `100vh` taller than the visible viewport, causing clipping/extra scroll | `min-height: 100svh` (with a `100vh` fallback declaration before it) |
| `overflow: hidden` on any ancestor of a `position: sticky` stage | Silently disables sticky positioning | Keep overflow on the scroll rail only; use `overflow: clip` on decorative wrappers if needed |
| Hard-coded representation lists (`["orig","m2","m5","m7"]`) in components, charts, or print views | `m3` silently disappears from the basis table, accuracy chart, and predictions | Iterate `Object.keys(result.accuracy)`, `athlete.reps`, `athlete.logreg` in every consumer |
| Upgrading Flask, React 18, Vite 5, or TypeScript 5 to current majors inside this refinement | PROJECT.md explicitly keeps the stack; unrelated regression surface, no test suite to catch breakage | Stay on locked versions; plan upgrades as a separate milestone |
| Tailwind / Bootstrap / MUI, Redux/Zustand, React Router | Stack change; existing app uses plain CSS tokens + a `tab` state union + one context | Existing `styles.css`, `i18n.tsx`, `tab` state |
| `pip install -U` / `npm update` mid-task | scikit-learn minors change estimator signatures (1.8, 1.10); production verification is manual | `npm ci`; edit bounds deliberately; re-run `npm run build` and the ML smoke test after any dependency change |

## Versions

### Current vs Project (verified 2026-12-26)

**Backend (Python; local interpreter 3.15.2)**

| Package | Latest upstream | Project declares (`requirements.txt`) | Recommended pin | Notes |
|---|---|---|---|---|
| flask | 3.1.3 (2026-02-19) | `>=3.0` | `>=3.1,<4` | SPA static serving + blueprints unchanged |
| numpy | 2.5.5 (2026-11-15) | `>=1.26` | `>=2.0,<3` | Requires Python ≥3.12 |
| scikit-learn | 1.10.0 (2026-12-09) | `>=1.4` | `>=1.10,<2` | **Change required**: 1.4 signature is incompatible with what pip installs |
| fastapi | 0.168.5 (2026-12-25) | `>=0.110` | unchanged | Separate `logreg.py` panel, out of scope |
| uvicorn | 0.58.0 (2026-12-16) | `>=0.29` | unchanged | out of scope |
| pandas | 3.1.2 (2026-11-30) | `>=2.0` | unchanged | out of scope |
| python-dotenv | 1.2.5 (2026-12-26) | `>=1.0` | unchanged | — |
| PyJWT | 2.15.1 (2026-09-28) | `>=2.8` | unchanged | — |
| SQLAlchemy | 2.1.10 (2026-12-04) | `>=2.0` | unchanged | PG adapter only |
| psycopg[binary] | `>=3.1` | `>=3.1` | unchanged | optional PG driver |
| Jinja2 | 3.1.x | `>=3.1` | unchanged | PDF template |
| weasyprint | 70.0 (2026-09-08) | `>=61.0` | unchanged | optional at runtime |
| reportlab | 5.2.0 (2026-12-22) | `>=4.2` | unchanged | PDF fallback |
| celery | 5.7.0 (2026-11-05) | `>=5.3` | unchanged | optional email task |
| redis | 8.2.1 (2026-12-14) | `>=5.0` | unchanged | optional broker |
| bcrypt | — | `>=4.1` | leave as-is (unused) | Not imported anywhere; do not expand scope |

**Frontend (Node v24.18.0, npm 12.2.0; lockfileVersion 3)**

| Package | Latest upstream | Project declares | Locked (verified) | Recommended |
|---|---|---|---|---|
| react / react-dom | 19.3.1 (2026-10-14) | `^18.3.1` | 18.3.1 (2024-04-26) | **Keep 18.3.1** |
| @types/react | 19.3.4 | `^18.3.0` | 18.3.31 | Keep 18.3.x |
| @types/react-dom | 19.3.0 | `^18.3.0` | 18.3.7 | Keep 18.3.x |
| typescript | 7.1.2 (2026-12-17) | `^5.4.0` | 5.9.3 | **Keep 5.9.3** (final 5.x) |
| vite | 8.4.6 (2026-12-24) | `^5.4.0` | 5.4.21 | **Keep 5.4.21** (final 5.x) |
| @vitejs/plugin-react | 6.4.0 | `^4.3.0` | 4.7.0 | Keep 4.7.0 |
| framer-motion | 15.0.3 | `^14.9.1` | 14.9.1 | Keep 14.9.1 (existing usages only) |
| chart.js | 4.6.4 | `^4.5.1` | 4.5.1 | Keep 4.5.1 (4.6.x is in-range for the caret if npm install runs; low risk) |
| lucide-react | 1.96.0 | `^0.460.0` | 0.460.0 | Keep 0.460.0 (0.x caret stays in 0.460.x) |

No new npm package and no new pip package is required for any Active requirement in PROJECT.md.

### Version Compatibility

| Package A | Compatible With | Notes |
|---|---|---|
| Python 3.12–3.15 | scikit-learn 1.10.0, NumPy 2.5.5 | Both declare `requires_python >=3.12` (classifiers list 3.12–3.15). Local interpreter 3.15.2 satisfies this. |
| scikit-learn 1.10.0 | NumPy 2.5.5 (pin `<3`) | Matches current wheels; no legacy 1.x blockers in `ml.py`. |
| scikit-learn 1.8–1.9 | `LogisticRegression(max_iter=2000, solver="lbfgs")` | Works; `multi_class` gone, `C` still the parameter, no `alpha` until 1.10. |
| scikit-learn 1.10.x–1.13.x | Same call (no `C`, no `alpha`) | Defaults stable; `C` warns if passed; `liblinear`/`dual`/`intercept_scaling` deprecated. Removing `C` is 1.14 — defaults keep working. |
| scikit-learn 1.4–1.7 | `multi_class=` kwarg | 1.4: accepted silently (auto + lbfgs → multinomial); 1.5–1.7: accepted with FutureWarning. Never write it. |
| react@18.3.1 | react-dom@18.3.1, @types/react@18.3.31, @types/react-dom@18.3.7 | `useSyncExternalStore` and `useId` available and typed. |
| framer-motion@14.9.1 | react@18.3.1, react-dom@18.3.1 | Peer range `^18.0.0 || ^19.0.0`. |
| vite@5.4.21 | @vitejs/plugin-react@4.7.0, Node `^18.0.0 || >=20.0.0` | Plugin peer range includes `^5.0.0`; local Node v24.18.0 OK. |
| typescript@5.9.3 | vite@5.4.21, @types/react@18.3.31 | `tsconfig` strict, target ES2020, moduleResolution bundler — unchanged. |
| flask@3.1.3 | Python >=3.9, Jinja2 >=3.1, SQLAlchemy 2.1.10, psycopg 3.1 | No Flask API change needed for this scope. |
| fastapi 0.168.5 / uvicorn 0.58.0 / pandas 3.1.2 | Python 3.12+ | Separate `logreg.py` service; untouched. |

### Installation

```bash
# Backend — Python 3.12+ (local: 3.15.2). No new packages required.
cd ms/backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1   (POSIX: source .venv/bin/activate)
pip install -r requirements.txt

# Recommended bound updates in ms/backend/requirements.txt (edit, same 16 packages):
#   flask>=3.1,<4
#   numpy>=2.0,<3
#   scikit-learn>=1.10,<2

# Frontend — no new npm packages required
cd ms/frontend
npm ci
npm run build            # tsc --noEmit && vite build

# Dev run (two terminals)
cd ms/backend  && python app.py     # Flask on http://localhost:5001
cd ms/frontend && npm run dev       # Vite dev server, proxies /api -> http://localhost:5001
```

### Verification gates (no automated test suite exists)

```bash
# 1. Frontend type check + production build (only automated gate)
cd ms/frontend && npm run build

# 2. Backend syntax
python -m py_compile ms/backend/ml.py ms/backend/variables.py ms/backend/app.py

# 3. ML smoke (direct call; expect m3 in accuracy/athletes[].reps and no FutureWarning)
python -c "import sys; sys.path.insert(0,'ms/backend'); import ml; r=ml.analyze(['A','B','C','D','E','F'], [[170,10,60,50,8,10,5,60,10,5,3,40,2],[150,12,55,45,9,9,4,55,9,4,4,45,3],[165,11,58,48,8,9,5,58,10,5,3,42,2],[158,13,52,42,10,8,4,52,8,4,5,48,4],[175,9,62,52,7,11,6,62,11,6,2,38,1],[160,12,56,46,9,9,4,56,9,4,4,44,3]], ['putra','putri']*3); print('best', r['best'], 'acc keys', sorted(r['accuracy']), 'reps keys', sorted(r['athletes'][0]['reps']))"

# 4. Manual UI matrix: 360 / 768 / 1280 / 1440 px; keyboard-only; emulate
#    prefers-reduced-motion: reduce and prefers-contrast: more; verify @media print hides the new sections.
```

---

*Stack research for: MODSPORTS — badminton talent-scouting app refinement (Flask + React 18 + TypeScript + Vite 5 + scikit-learn)*
*Researched: 2026-12-26*
