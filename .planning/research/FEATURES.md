# Feature Research — MODSPORTS

**Domain:** Badminton talent-scouting web app for Kota Semarang (Flask + React 18/TS/Vite, scikit-learn)
**Researched:** 2026-12-26
**Confidence:** HIGH for accessibility/UX standards, scikit-learn behaviour, and codebase facts; MEDIUM for women's norm values and coach-facing explanation design; LOW for local user preference and pilot-cohort ML stability (see [Confidence & Gaps](#confidence--gaps))

> **Scope grounding.** This is a **v1 refinement of the existing app in `ms/`**, not a greenfield SaaS. "Table Stakes" below means *must be present for this refinement to ship credibly* (the 8 Active items in `.planning/PROJECT.md` + the minimum needed so those items are usable, accessible, and honest). Features already shipped (auth, records, share, print/PDF, compare, carousel results) are **assumed to exist** and are not re-listed except where this refinement touches them. "Differentiators" are v1.x/v2 candidates; "Anti-Features" are explicitly out.
>
> **Method.** 8 Firecrawl web searches + direct fetches of primary sources (W3C APG, Baymard, Smashing Magazine, scikit-learn 1.10 docs, Google PAIR Guidebook, Output Sports, PMC/coach-dashboard studies), cross-checked against `.planning/PROJECT.md`, `.planning/codebase/{ARCHITECTURE,CONCERNS}.md`, and `.planning/20261226-ideation-beranda-promo-slider.md`. Citations are `[S#]` → see [Sources](#sources).

---

## Table Stakes

### A. Beranda & Menu utama promotion surface (v1 scope)

| ID | Feature | What it is | Why it matters | Complexity | Depends on | Confidence |
|----|---------|------------|----------------|------------|------------|------------|
| TS-1 | **Typed media manifest + real MODSPORTS assets + branded fallback** | `src/media.ts` with `MediaItem { id, src, alt, titleKey, descKey, focalPoint, cta?, roles? }`; `public/media/modsports/` + `README.txt` (filename, ratio, size); seed with existing `/media/shuttlecock-loop.jpg`; `onError` → branded CSS/SVG poster; fixed `aspect-ratio`; first slide eager + `fetchPriority="high"`, rest `loading="lazy" decoding="async"`. Retire dead `gallery.ts` + `ImageDeck.tsx` and their CSS. | Today `public/` holds one image and the unused gallery points at missing `/images/card-*.jpg` (CONCERNS #21/#23). Every slide needs alt text and a guaranteed visual, and carousel content must load fast (<1 s; Baymard `[S3]`). One manifest feeds slideshow, glow slider, and (later) the login hero. | medium | — (build first) | HIGH `[S3]` |
| TS-2 | **`PromoSlideshow` MODSPORTS on beranda (above Menu utama) and in Menu utama** | Image-led slideshow between `dashboard-hero` and Menu utama: image + **real HTML** eyebrow/title/body + CTA that calls the existing `go(id)` (so the `needR` "ISI DATA." gate still applies). One slide per role; first slide chosen for broad appeal. | Direct v1 requirement ("menu utama memperkenalkan dan mempromosikan MODSPORTS melalui slideshow gambar"). The first slide gets vastly more exposure than the rest, so it must carry the product's core promise `[S3]`. Menu utama cards remain the primary navigation — promotional slides must never be the only route to features `[S3]`. | medium | TS-1, TS-4, TS-5 | HIGH `[S3][S4]` |
| TS-3 | **`GlowSlider` — scroll-snap rail with sticky stage and CSS `--glow-*` tokens** | Lightweight horizontal rail (`overflow-x: auto; scroll-snap-type: x mandatory`) of MODSPORTS images; active card gets the strongest glow via new CSS tokens (`--glow-color/--glow-blur/--glow-spread/--glow-strength`) bound to `--role-accent`; stage/heading uses `position: sticky` inside beranda (no scroll-jacking); collapses to plain rail on narrow screens; **no second WebGL layer**. | Direct v1 requirement ("slider gambar dengan konsep sticky dan efek glow"). CSS-only glow is cheap next to the existing full-viewport `Aurora` WebGL layer and degrades cleanly for reduced motion/contrast. | medium | TS-1, TS-5 | HIGH (requirement) / MEDIUM (visual result) |
| TS-4 | **Accessible, motion-safe carousel controls (manual-first)** | Native `<button>` prev/next/dots (+ Play/Pause only if autoplay is ever enabled); container `role="region"` + `aria-roledescription="carousel"` + accessible name; each slide `role="group"` + `aria-roledescription="slide"` + name; controls **before** slides in DOM; Left/Right keys; pointer swipe with horizontal threshold **in addition to** buttons; visible focus, contrast ≥3:1, ~44px targets; `aria-live="off"` when rotating, `"polite"` when manual; active dot `aria-current` / `aria-disabled` (not colour alone). **No autoplay by default.** If autoplay is enabled at all: it is desktop-only, 5–7 s interval, has a labelled Play/Pause control first in tab order, pauses on hover and `focus-within`, **never resumes after manual interaction**, starts paused under `prefers-reduced-motion`, and stops on `visibilitychange`. | PROJECT constraint: honour `prefers-reduced-motion` and work on all devices. APG requires stop/restart control, focus-stop without auto-resume, hover-stop `[S1]`; WCAG 2.2.2 Pause/Stop/Hide `[S2]`; Baymard: autorotation on mobile causes mis-taps because there is no hover, so mobile carousels must be manual `[S3]`. The retired `ImageDeck` used clickable `<div>`s with pointer-only tilt — the exact a11y failure to avoid. | medium | TS-2, TS-3 | HIGH `[S1][S2][S3]` |
| TS-5 | **Promo copy in `i18n.tsx` + `--glow-*` token layer with contrast fallback** | Add `promo.*`, `home.*`, `menu.*` keys for `id` and `en`; manifest stores `titleKey`/`descKey` so the topbar ID/EN toggle affects beranda. Define `--glow-*` in `:root`/`.app-shell` with per-role variants and a `prefers-contrast: more` fallback (solid border instead of glow). | Today beranda and Menu utama are hardcoded Indonesian while `i18n.tsx` already covers input/print/ML headings (CONCERNS #34). Glow is a decoration; it must never be the only way state or focus is conveyed. | small | TS-2, TS-3 | HIGH (codebase) / MEDIUM (contrast thresholds) |
| TS-6 | **Promo blocks excluded from print and read-only share view** | `@media print` hides slideshow/glow slider (extend existing rule that hides Aurora/wheel/topbar); `HomeShowcase` is not rendered when `ro === true` (`?s=<id>` public report). | Print layout and public share are separate existing render paths; a promo carousel would waste PDF pages and pollute shared scouting reports. | small | TS-2, TS-3 | HIGH (codebase) |

### B. ML results, modular representation, and sex-aware norms (v1 scope)

| ID | Feature | What it is | Why it matters | Complexity | Depends on | Confidence |
|----|---------|------------|----------------|------------|------------|------------|
| TS-7 | **`m3` modular representation end-to-end** | Add `"m3": 3` to `REPS` in `ms/backend/ml.py` using the same recipe as existing reps (`round(x·sc) % 3`, and `÷(m−1)` for feature input). Evaluate it in the LOO loop; return its accuracy and prediction. UI: `m3` column in the basis table, a bar in the accuracy chart, basis labels in ML panel, and in `PrintReport`/PDF where bases are listed. | Explicit v1 requirement. Supported bases become `orig, m2, m3, m5, m7`; coaches see all five compared and which one won (`best`). | small | — | HIGH (codebase + requirement) |
| TS-8 | **True Multinomial Logistic Regression for the 4 fixed levels** | Keep `StandardScaler → LogisticRegression(max_iter=2000)` per representation with the default solver (`lbfgs`/`auto`), which optimises the **multinomial loss** whenever `n_classes >= 3`. Do **not** use `liblinear`/OvR, and do **not** pass `multi_class=` (absent from the scikit-learn 1.10 signature — passing it raises on current versions). Must handle folds where a class is missing from `y_train`. | Core value + explicit requirement. Docs: every solver except `liblinear` is multinomial for ≥3 classes; `liblinear` raises for ≥3 classes `[S6]`. `requirements.txt` pins only floors (`>=`, CONCERNS #27), so verify installed `sklearn.__version__` before touching kwargs. | small | TS-7 | HIGH `[S6]` / MEDIUM (installed version) |
| TS-9 | **Per-athlete class probabilities (softmax) as n-best levels** | Return and render the 4-class probability vector from the same fold model used for `prediction` (`predict_proba` uses softmax in multinomial mode `[S6]`): 4 horizontal bars or a ranked "Elite 62% · Advance 28% · Intermediate 9% · Beginner 1%" list, top class highlighted; `recommended` derived from the predicted class as today. | Multinomial LR's actual output is a probability distribution; showing only the argmax hides whether "Elite" is 51% or 99%. Google PAIR recommends n-best alternatives + confidence displays to help users (coaches) calibrate trust, especially in low-confidence cases `[S9]`. | medium | TS-8 | HIGH `[S6][S9]` |
| TS-10 | **Honest evaluation panel** | Rename "accuracy" to **"LOO agreement with rule-based labels"**; show `n` athletes and per-class counts; add a 4×4 confusion matrix and per-class precision/recall/support; inline caveat when a class has 0–1 members or when a LOO fold lacks a class; show a short "what this measures / does not measure" line. | Labels are produced by the same weighted-score rules the model is trained on — LOO agreement measures self-consistency, not real-world validity (CONCERNS #16). Accuracy is misleading under class imbalance `[S8]`; per-class metrics and a confusion matrix are the standard corrective `[S7]`. Trustworthy claims are the product's core value. | medium | TS-8, TS-9 | HIGH `[S7][S8]` |
| TS-11 | **`sex` included in `/api/analyze` payload (bug fix)** | `api.analyze` maps rows to `{ name, values, sex: r.sex }`; backend validates/normalises `putra`/`putri` (fallback `putra` only when truly absent) and returns the sex used; UI shows a `putra`/`putri` chip on each result card. | v1 requirement + P0 bug: `sex` is dropped today, so every female athlete is scored against male VO2max (and future female) norms and returned as `sex: "putra"` (CONCERNS #2). Norms differ by sex (`[S12]`, PROJECT.md research notes). | small | TS-12 (to have visible effect) | HIGH (codebase) |
| TS-12 | **Women's elite norms for height & vertical jump (others retained)** | In `ms/backend/variables.py`: female norms for height (`mean 170, min 162, max 178` cm) and vertical jump (`mean 45, sd 4` cm); VO2max stays `55.2 ± 2.6` for putri; four-corner touch keeps the existing norm for both sexes (flagged as unvalidated for women). `norm_sex()` resolves per-variable gender norms; tunable defaults. | v1 requirement. Benchmarks are sex-specific in the domain: Output Sports reports percentiles "within their sex and age group" and only where sufficient population data exists `[S12]`; badminton VO2max/height differ by sex (PROJECT.md, Winata 2025 / Tai 2022, MEDIUM confidence). | small | TS-11 | HIGH (requirement) / MEDIUM (numbers) `[S12]` |
| TS-13 | **Norm provenance & tunable-default disclosure** | A small "ⓘ" popover/note next to norm-based scores: which norm set applied (putra/putri), source (e.g. Winata 2025; Tai 2022), confidence (MEDIUM/LOW), and "default yang dapat disesuaikan di `variables.py`"; a footnote that 9 of 13 variables are cohort-relative. | PAIR: articulate data sources and tell users when lack of data means they should use their own judgement `[S9]`. Norms and thresholds are self-declared assumptions (CONCERNS #17); four-corner touch has no validated women's norm (LOW). | small | TS-12 | MEDIUM-HIGH `[S9]` |
| TS-14 | **Fix Diskusi kind mismatch (`"Evaluasi Latihan"` → `"diskusi"`)** | `Evaluasi` in `Features.tsx` calls `useRecords("diskusi")`; keep "Evaluasi Latihan" as the visible panel/section label. Backend `RULES` already contains `"diskusi"`. | v1 requirement. Whole tab 404s for every role today because quoted kinds are case/space-sensitive (CONCERNS #1, fragile area). | small | — | HIGH (codebase) |

### C. Cross-cutting (v1 scope)

| ID | Feature | What it is | Why it matters | Complexity | Depends on | Confidence |
|----|---------|------------|----------------|------------|------------|------------|
| TS-15 | **Responsive layout on every screen (flex + container queries)** | Narrow screens: promo/slider sits **after** Menu utama cards (or as a compact peeking strip) so primary actions are not pushed below the fold; glow rail shows 3 cards >720px / 2 >480px / ~1.15 (peek) below; slideshow 16:9 wide → 4:3 narrow via `container-type: inline-size`; `clamp()` type with max ≤ 2.5× min; `svh/dvh` instead of `100vh`; labelled `<select>` ("Menu utama" + icon); ML tables/probability bars reflow as stacked cards or horizontal scroll; `srcset`/`sizes` for slide images. | v1 requirement ("semua komponen responsif (flex) dan fit di setiap device"). Container queries have been Baseline Widely available since Aug 2025 (92.6%); choose breakpoints where content breaks (≈30/48/64/90 rem), not per device `[S5]`. Duplicated desktop carousel art with baked-in text is illegible on mobile `[S3]`. | medium | TS-1, TS-2, TS-3, TS-9, TS-16 | HIGH `[S5][S3]` |
| TS-16 | **Results propagation & no-regression across result surfaces** | New fields (`m3`, probabilities, sex chip, norm set) flow through every consumer of `analyze()`: basis table, ML panel, `ProfileSlider`, `Compare`, `PrintReport`, server PDF template (`report.html` / ReportLab fallback), and `POST /api/share` snapshot + read-only view. Snapshot consumers must tolerate old shares lacking the new fields. | There are three separate report render paths plus a stored snapshot (CONCERNS fragile areas) and no test suite; `npm run build` is the only automated gate. Without this, the ML change is half-visible in print/share. | medium | TS-7, TS-8, TS-9, TS-11, TS-12 | HIGH (codebase) |

---

## Differentiators

> **Pick 2–3 to lead with.** Recommended focus for this domain: **DF-1** (why the model said it), **DF-2** (rule score vs model prediction, side by side), **DF-3** (elite candidate shortlist). Everything else is v1.x/v2 backlog.

| ID | Feature | What it is | Why it matters | Complexity | Depends on | Confidence |
|----|---------|------------|----------------|------------|------------|------------|
| ★ DF-1 | **Per-athlete feature contributions + plain-language "why"** | For the predicted class, compute each variable's contribution (`coef_[class, j] × standardized value_j`, or difference vs. the next class) and show the top 3 drivers for/against, e.g. "VO2max & vertical jump mendorong ke Elite; unforced error menahan di Advance". | Logistic regression is a transparent model — PAIR notes simple models like regressions can surface which data sources most influenced an output, as a specific-output explanation `[S9]`. Coaches need a reason to trust or override a recommendation; this turns the ML panel from a label printer into a coaching aid. | medium | TS-8, TS-9 | HIGH (feasibility) / MEDIUM (wording/UX) `[S9]` |
| ★ DF-2 | **Rule score vs. ML prediction side-by-side + disagreement flag** | Show weighted score (0–100) and rule label next to model label and P(top class), with a "tidak sepakat" chip when they differ; `recommended` still derives from the model prediction. List disagreement athletes first in ML panel. | Today the ML label only echoes the rule label, so the panel is decorative. Surfacing disagreements is diagnostic: it points coaches to boundary athletes and to thresholds/norms worth tuning, and is honest about what the model adds (circularity, CONCERNS #16). | small–medium | TS-9 | MEDIUM-HIGH |
| ★ DF-3 | **Elite candidate shortlist view + export** | Ranked list of recommended athletes (predicted level ∈ {Advance, Elite}), filterable by club and sex, showing level, P(Elite), score, sex, club; one-click print/PDF section "Kandidat Tim Elite". | "Merekomendasikan kandidat tim elite" is the product's job-to-be-done; athlete-management products centralise testing/selection in dashboards with permissions-based views `[S10][S11]`. A shortlist converts analysis into the coach's actual decision output. | medium | TS-9, TS-16 | MEDIUM `[S10][S11]` |
| DF-4 | **Role-aware slides + tuned first slide** | Slides filtered by role (admin → user/keuangan/club; pelatih → input → analisis → prediksi; atlet → jadwal/absensi/catatan); CTA calls `go(id)`; first slide = general MODSPORTS value story. | A pelatih and an atlet care about different things; per-role relevance avoids banner blindness and gives each role a one-tap entry into its main workflow. Cheap because the dashboard already filters cards by role. | small | TS-2 | MEDIUM `[S3]` |
| DF-5 | **Login hero (`.wild-pill`) as promo surface** | After the existing WAAPI reveal reaches its open state, crossfade slides from the same manifest inside `.wild-pill` (first frame stays `shuttlecock-loop.jpg`); replace dead nav labels with real anchors or remove them; `?rec=1` hook and timeline untouched; reduced motion shows a static first item. | The pre-login hero is the first showcase of MODSPORTS and currently shows one static image with dead nav labels `[ideation #5]`. Reuses TS-1 manifest so there is no second content source. | medium | TS-1 | MEDIUM |
| DF-6 | **Norm-band visualisation ("was that good?")** | For normed variables (height, vertical jump, VO2max, four-corner touch) draw the athlete's value on a banded scale showing the norm's min–mean–max for their sex, plus a plain-language verdict. | Output Sports answers "was that good?" on the same screen as the result using bands + percentile within sex/age and a banded scale `[S12]`; coaches rank a simple per-athlete summary highly `[S16]`. Makes the new women's norms visible and auditable. | medium | TS-12, TS-13 | MEDIUM `[S12][S16]` |
| DF-7 | **Dismissible/compact promo persisted in `localStorage`** | Collapse promo to a thin bar for returning users; "Tampilkan lagi" affordance. | Returning users (pelatih entering data weekly) may tire of the same slides; persistence respects that without hiding promo from first-time users. Deferred from ideation as marginal — add only on feedback. | small | TS-2 | LOW-MEDIUM |
| DF-8 | **Longitudinal athlete test history + personal baseline** | Persist each analysis per athlete (server-side, role-gated) and show change over time: value vs. own baseline ("+4 cm di atas biasanya"), test date list, level trajectory. | AMS-class products treat tracking over time as core: Output Sports switches from population norms to a personal baseline after three test days in six weeks `[S12]`; all analysis state currently lives in browser memory (ARCHITECTURE §7). | large | Persisted athlete/analysis data model (not in v1) | MEDIUM `[S12]` |
| DF-9 | **Age category & relative-age context (U15/U17, birth quarter)** | Use `birth` already captured on rows to display age group and birth quarter; flag when selection skews to early-year births; never auto-penalise. | The relative age effect is documented in youth badminton selection `[S15]`, and biological age affects anthropometry/physical tests `[S13]`. Gives selectors context so physical maturity is not mistaken for talent. | medium | TS-16 + persisted DOB/age data | MEDIUM `[S13][S15]` |
| DF-10 | **Revocable, expiring share links with PII minimisation** | Share links gain expiry, revoke endpoint (author/admin), longer token, and strip birth dates/notes by default. | Shared snapshots are public, unrevocable, non-expiring and carry names/DOB/clubs/notes — likely minors (CONCERNS #7). Scouts' trust depends on controlling who sees athletes' data (PAIR: communicate scope/reach/removal `[S9]`). | medium | existing `share.py` + UI | HIGH (risk) / MEDIUM (design) |

---

## Anti-Features

| ID | Anti-feature | Why requested (surface appeal) | Why problematic | Alternative (use instead) |
|----|--------------|-------------------------------|-----------------|---------------------------|
| AF-1 | **Autoplay-by-default carousel, especially on mobile** | "A slideshow should move by itself to show all slides." | WCAG 2.2.2 requires Pause/Stop for auto-moving content >5 s; APG requires a stop/restart control, pause on focus with **no auto-resume**, pause on hover `[S1][S2]`. On mobile there is no hover, so slides change right before a tap and send users to the wrong place; Baymard advises manual-only mobile carousels and ≥5–7 s intervals on desktop `[S3]`. | Manual-first slideshow with visible prev/next/dots. If autoplay is added, desktop-only, 5–7 s, labelled Play/Pause first in tab order, stop on hover/focus/manual interaction, paused for `prefers-reduced-motion`. |
| AF-2 | **Promo slides as the only route to features; promo text baked into images** | "Just export poster JPGs and rotate them." | Users often never see past slide 1, and ad-like banners trigger banner blindness `[S3][S4]`; text embedded in images is illegible when desktop art is reused on mobile and hurts a11y/SEO — Baymard requires real HTML text and swipe + buttons `[S3]`. | HTML title/body/CTA over an image with alt text; Menu utama cards stay as primary navigation; images sized/cropped via `focalPoint`. |
| AF-3 | **New carousel library or reusing `CircularCarousel` (976 lines) for landing** | "A carousel already exists — drop it in / npm install one." | `CircularCarousel` is heavy, autoplaying, and fragile; adding a dependency for a landing promo adds bundle weight and a new a11y surface. The codebase already has a scroll-snap `.slider/.slide` pattern (ideation #2). | Small React + CSS components (`PromoSlideshow`, `GlowSlider`) with the shared manifest and hooks (`usePrefersReducedMotion`). |
| AF-4 | **Second WebGL/canvas glow layer or pointer-tilt 3D cards** | "Glow via canvas/shader looks richer; tilt feels premium." | Full-viewport `Aurora` WebGL already runs on every app screen; a second layer costs GPU/battery on low-end phones and complicates reduced-motion. Pointer-only tilt on `<div>`s is keyboard-inaccessible — exactly why `ImageDeck` was unusable (ideation #4). | CSS radial/conic gradients + blur tokens `--glow-*`, `prefers-reduced-motion` off-switch, `prefers-contrast: more` solid-border fallback. |
| AF-5 | **Scroll-jacking / pinned scroll-story homepage** | "Sticky concept, taken to its logical extreme." | Hijacking scroll is complex, breaks mobile inertia/keyboard paging, and is hard to verify without a browser (no test suite). Rejected in ideation. | `position: sticky` on the glow-slider stage only; native scroll + scroll-snap throughout. |
| AF-6 | **Dismissible promo persisted in `localStorage` as part of v1** | "Returning users will want it gone." | Extra state/persistence and test surface for marginal benefit in a v1 that is already dense; ideation explicitly deferred it. | Keep promo compact and, on mobile, place it after Menu utama; adopt DF-7 only if feedback shows fatigue. |
| AF-7 | **Marketing LOO "accuracy" as real talent-prediction accuracy; auto-selecting the elite team** | "A single 'Akurasi Model 92%' sells the ML and makes selection objective." | Labels come from the same weighted-score rules used to train the model, so agreement is circular (CONCERNS #16); with ~12–30 athletes over 4 classes estimates are unstable and accuracy hides imbalance `[S8]`. Automating selection on this basis puts minors' futures on a circular metric. | Label it "LOO agreement with rule labels", show `n`, class counts, confusion matrix, probabilities (TS-9/TS-10); always present output as **rekomendasi** with the coach as decision-maker. |
| AF-8 | **Raw probabilities with high precision, or unexplained confidence bars** | "`0.9733` Elite — looks scientific." | PAIR warns numeric confidence presumes probability literacy and can mislead; granular numbers (85.8% vs 87%) add no decision value and can be over-trusted `[S9]`. Pseudo-precision on tiny folds is worse. | Rounded whole percentages + n-best list + a one-line "apa artinya" note; optionally a categorical label (yakin/ragu) with stated cutoffs `[S9]`. |
| AF-9 | **More model families (deep learning, boosting, AutoML) or extra levels/representations beyond `m3`** | "If logistic regression is good, XGBoost/neural nets are better; add m4, m6, m11 too." | Violates the fixed domain decisions (4 levels; bases `orig, m2, m3, m5, m7`; multinomial LR in scikit-learn). With n≈12–30 and 13 features, complex models overfit and are unexplainable; `liblinear`/OvR is likewise out for 4 classes `[S6]`. | Keep Multinomial LR with `lbfgs`; add only `m3`; use DF-1 contributions to add explanatory power without a new model. |
| AF-10 | **New absolute norms for the 9 cohort-relative variables, or age-adjusted norms, in v1** | "Make every score cohort-independent and age-fair." | Explicitly out of scope (PROJECT.md): no verified sources; a women's four-corner-touch norm is still LOW confidence; inventing numbers would manufacture false precision. Output Sports itself shows norms only where sufficient population data exists `[S12]`. | Keep relative scoring; disclose cohort dependence (TS-13); collect real test data first; revisit with threshold tuning in v2. |
| AF-11 | **Radar-chart-only comparisons / more chart types as the primary result view** | "Radar charts look impressive in demos." | Radar plots distort profiles via arbitrary axis geometry and hidden area scaling and are cramped on mobile `[S17]`. | Keep radar as a secondary visual; lead with sorted score tables, bar deltas, and probability bars (Compare already has a score table — keep it alongside). |
| AF-12 | **Out-of-scope platform add-ons in this refinement** | "While we're in the frontend: push notifications, mobile app, Instagram/Twitter login, production deploy, analytics, full i18n rewrite." | PROJECT.md lists these as out of scope; IG/TW providers return 501; there is no automated test suite, so each extra surface dilutes manual verification of the v1 items. | Add only `promo/home/menu` i18n keys; log the rest in a v2 backlog. |
| AF-13 | **Treating `?s=` public share links as secure athlete records or expanding what they expose** | "Share already works — put the new promo/shortlist inside it." | Share IDs are short (48-bit), unauthenticated, never expire, cannot be revoked, and the payload includes names, birth dates, clubs, notes (photos only stripped client-side) — CONCERNS #7. | Freeze share scope in v1 (TS-6); do not add promo or extra PII to snapshots; ship DF-10 before broadening sharing. |

---

## Feature Dependencies

```
TS-1 Media manifest + assets + fallback
    ├──requires──> (nothing — build first)
    ├──enhances──> TS-2 PromoSlideshow
    ├──enhances──> TS-3 GlowSlider
    └──enhances──> DF-5 Login hero promo (v1.x)

TS-2 ──requires──> TS-1, TS-4, TS-5
TS-3 ──requires──> TS-1, TS-5
TS-4 Accessible controls ──serves──> TS-2, TS-3
TS-6 Print/RO exclusion ──requires──> TS-2, TS-3
TS-15 Responsive ──enhances──> TS-1, TS-2, TS-3, TS-9, TS-16

TS-7 m3 representation
    └──feeds──> TS-8 Multinomial LR (4 classes)
                     ├──requires──> TS-9 Class probabilities (softmax)
                     │                  ├──enhances──> DF-1 Feature contributions
                     │                  ├──enhances──> DF-2 Rule-vs-ML comparison
                     │                  └──enhances──> DF-3 Elite shortlist
                     └──requires──> TS-10 Honest evaluation panel

TS-11 sex in /api/analyze payload
    └──required for──> TS-12 Women's elite norms (height, vertical jump)
                           └──feeds──> TS-13 Norm provenance disclosure
                           └──feeds──> DF-6 Norm-band visualisation

TS-14 Diskusi kind fix  (independent — do in any phase)

TS-16 Results propagation
    ├──requires──> TS-7, TS-8, TS-9, TS-11, TS-12
    └──enhances──> DF-3 Elite shortlist export

DF-8 Longitudinal history ──requires──> persisted athlete/analysis store (not in v1)
DF-9 Age category / RAE context ──requires──> persisted DOB + TS-16
DF-10 Share hardening ──enhances──> TS-6 (keeps share scope frozen meanwhile)

AF-1 Autoplay-by-default ──conflicts──> TS-4 Accessible controls
AF-4 WebGL/canvas glow ──conflicts──> TS-3 CSS glow + reduced-motion/contrast budget
AF-9 Extra models/levels ──conflicts──> TS-8 Multinomial LR + fixed 4 levels/5 bases
AF-12 Platform add-ons ──conflicts──> v1 verification budget (no test suite)
```

### Dependency Notes

- **TS-1 must precede TS-2/TS-3:** both surfaces read from one typed manifest; without real assets and a branded fallback, every slide is a broken image (only `shuttlecock-loop.jpg` exists).
- **TS-4 gates TS-2/TS-3 acceptance:** a promo slider is not "done" until keyboard, screen-reader, touch-swipe, reduced-motion, and mobile no-autoplay behaviours pass; do not split controls into a later polish phase.
- **TS-7 before TS-8:** `REPS` drives the LOO loop, accuracy map, basis table, and `best` selection; adding `m3` changes which representation wins, so probabilities (TS-9) must be computed against the `best` representation including `m3`.
- **TS-8 requires no `multi_class` kwarg:** scikit-learn 1.10's `LogisticRegression` optimises multinomial loss by default for ≥3 classes with `lbfgs`/`auto`; `liblinear` raises for ≥3 classes `[S6]`. Keep `max_iter=2000` (default is 100).
- **TS-9 before DF-1/DF-2:** contributions and rule-vs-model comparison need per-class coefficients and probabilities, not just the argmax label.
- **TS-10 depends on TS-8 only:** confusion matrix and per-class metrics are computed from LOO `y_true`/`y_pred`; they can land in the same phase as TS-9.
- **TS-11 → TS-12:** women's height/vertical-jump norms have zero effect until `sex` reaches `/api/analyze` (CONCERNS #2). Ship both in one phase so the fix is testable in one pass (demo data includes female athletes).
- **TS-16 spans everything ML:** `PrintReport`, `report.py` template + ReportLab fallback, `share.py` snapshots, and `Compare` each read `result` independently; changing one does not update the others (CONCERNS fragile areas).
- **TS-14 is independent:** can be done first as a quick win; do not rename backend kind or other kinds to "fix" it — align the frontend to `"diskusi"`.
- **AF-1 conflicts with TS-4:** any "let's just autoplay" change would violate APG focus/hover/stop rules and the reduced-motion constraint; decide autoplay policy in the TS-4 design, not during visual polish.

---

## MVP Definition

### Launch With (v1) — all P1 Table Stakes

- [ ] **TS-1** Media manifest + assets folder + branded fallback — nothing visual works reliably without it
- [ ] **TS-2** `PromoSlideshow` on beranda / Menu utama — explicit requirement
- [ ] **TS-3** `GlowSlider` sticky/scroll-snap/CSS glow — explicit requirement
- [ ] **TS-4** Accessible, motion-safe controls — required by PROJECT constraints; cheapest to build in from the start
- [ ] **TS-5** Promo i18n keys + `--glow-*` tokens with contrast fallback — small, closes partial-i18n gap on the new surface
- [ ] **TS-6** Print/read-only exclusion — one rule each; prevents regressions in existing share/PDF
- [ ] **TS-7** `m3` representation end-to-end — explicit requirement
- [ ] **TS-8** Multinomial LR for 4 levels — explicit requirement / core value
- [ ] **TS-9** Class probabilities (n-best levels) — the multinomial model's actual output; cheap once `predict_proba` is returned
- [ ] **TS-10** Honest evaluation panel (LOO agreement label, n, counts, confusion matrix) — protects trust; prevents "accuracy" being over-read
- [ ] **TS-11** `sex` in analyze payload — P0 bug fix; prerequisite for TS-12
- [ ] **TS-12** Women's elite norms (height 170 [162–178] cm; vertical jump 45 ± 4 cm; VO2max 55.2 ± 2.6; agility unchanged) — explicit requirement
- [ ] **TS-13** Norm provenance note — one small popover; keeps tunable defaults honest
- [ ] **TS-14** Diskusi → `"diskusi"` — P0 bug fix, minutes of work
- [ ] **TS-15** Responsive passes on all touched screens (phone / tablet / desktop) — explicit requirement
- [ ] **TS-16** Results propagation through basis table, ML panel, Compare, PrintReport, PDF, share — no half-visible fields

### Add After Validation (v1.x)

- [ ] **DF-1** Feature contributions + "why" sentences — trigger: TS-9 probabilities are in coaches' hands and they ask "why is this athlete Advance?"
- [ ] **DF-2** Rule score vs ML prediction + disagreement flag — trigger: thresholds/norms get tuned after first real test days
- [ ] **DF-3** Elite shortlist + export — trigger: coaches start bringing printed/shared results to selection meetings
- [ ] **DF-4** Role-aware slides + tuned first slide — trigger: usage shows one role ignores the slideshow
- [ ] **DF-6** Norm-band visualisation — trigger: women's norms are accepted as defaults after coach review
- [ ] **DF-5** Login hero promo surface — trigger: beranda slideshow ships and assets prove reusable; handle `?rec=1` timeline with care
- [ ] **DF-10** Share expiry/revocation + PII minimisation — trigger: any real athlete data is shared outside the pilot
- [ ] **DF-7** Dismissible promo — trigger: returning-user feedback that the promo is noisy

### Future Consideration (v2+)

- [ ] **DF-8** Longitudinal athlete test history + personal baseline — needs persisted analyses (data model, migrations, privacy); defer until real test data accumulates
- [ ] **DF-9** Age category + relative-age context — needs DOB/age-group data and research-backed age bands; defer until norms exist beyond elite open/women's defaults
- [ ] Persisted model artifact / retraining workflow (replace dependence on the separate unauthenticated FastAPI `logreg.py` demo) — defer until a real dataset exists; note `logreg.py` has no auth and wildcard CORS (CONCERNS #14)

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| TS-1 Media manifest + assets + fallback | HIGH | MEDIUM | P1 |
| TS-2 PromoSlideshow | HIGH | MEDIUM | P1 |
| TS-3 GlowSlider (sticky + glow tokens) | HIGH | MEDIUM | P1 |
| TS-4 Accessible, motion-safe controls | HIGH | MEDIUM | P1 |
| TS-5 Promo i18n + glow token layer | MEDIUM | SMALL | P1 |
| TS-6 Print/read-only exclusion | MEDIUM | SMALL | P1 |
| TS-7 `m3` representation end-to-end | HIGH | SMALL | P1 |
| TS-8 Multinomial LR (4 classes) | HIGH | SMALL | P1 |
| TS-9 Class probabilities / n-best levels | HIGH | MEDIUM | P1 |
| TS-10 Honest evaluation panel | HIGH | MEDIUM | P1 |
| TS-11 `sex` in analyze payload | HIGH | SMALL | P1 |
| TS-12 Women's elite norms (height, vertical jump) | HIGH | SMALL | P1 |
| TS-13 Norm provenance note | MEDIUM | SMALL | P1 |
| TS-14 Diskusi kind fix | HIGH | SMALL | P1 |
| TS-15 Responsive passes | HIGH | MEDIUM | P1 |
| TS-16 Results propagation / no regression | HIGH | MEDIUM | P1 |
| DF-1 Feature contributions + "why" | HIGH | MEDIUM | P2 |
| DF-2 Rule score vs ML comparison | HIGH | SMALL–MEDIUM | P2 |
| DF-3 Elite shortlist + export | HIGH | MEDIUM | P2 |
| DF-4 Role-aware slides | MEDIUM | SMALL | P2 |
| DF-6 Norm-band visualisation | MEDIUM | MEDIUM | P2 |
| DF-10 Share expiry/revocation + PII strip | MEDIUM | MEDIUM | P2 |
| DF-5 Login hero promo surface | MEDIUM | MEDIUM | P3 |
| DF-7 Dismissible promo | LOW | SMALL | P3 |
| DF-8 Longitudinal history + baseline | HIGH | LARGE | P3 |
| DF-9 Age category / RAE context | MEDIUM | MEDIUM | P3 |

**Priority key:**
- **P1** — must have for this v1 refinement (every Active item in PROJECT.md plus the minimum for it to be usable, honest, and accessible)
- **P2** — should have, add when possible (v1.x)
- **P3** — nice to have, future consideration (v2+)

---

## Sources

| ID | Source | Used for |
|----|--------|----------|
| S1 | W3C WAI-ARIA Authoring Practices Guide — Carousel (Slide Show or Image Rotator) Pattern. https://www.w3.org/WAI/ARIA/apg/patterns/carousel/ | Carousel roles/labels, prev/next/rotation controls, focus/hover stop rules, `aria-live` rules, tab order |
| S2 | Weckenmann, S. — "A Step-By-Step Guide To Building Accessible Carousels", Smashing Magazine, Feb 2023. https://www.smashingmagazine.com/2023/02/guide-building-accessible-carousels/ | WCAG 2.2.2 Pause/Stop/Hide, DOM order of controls before slides, contrast/target size, swipe alternatives |
| S3 | Scott, E. — "10 UX Requirements to Follow for a User-Friendly Homepage Carousel Design", Baymard Institute (updated Apr 2025). https://baymard.com/research-articles/homepage-carousel | First-slide exposure, slides not the only route, manual controls, 5–7 s desktop interval, no mobile autorotation, real HTML text, fast load, banner blindness |
| S4 | Andrade, I. — "Carousel UX: How and when to use them effectively", LogRocket, Feb 2025. https://blog.logrocket.com/ux-design/carousel-ux-designing-carousels-attract-users/ | Banner blindness; manual-control patterns (Airbnb/Netflix-style no-autoplay) |
| S5 | Scrimba — "Responsive Web Design: A Complete Guide [2026]", Mar 2026. https://scrimba.com/articles/responsive-web-design-a-complete-guide-2026-2/ | Container queries Baseline (Aug 2025, 92.6%), 30/48/64/90 rem breakpoints, `clamp()` ≤2.5× rule, `dvh`/`svh`, `sizes` on responsive images |
| S6 | scikit-learn 1.10.0 documentation — `LogisticRegression`. https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html | Multinomial loss for `n_classes >= 3` except `liblinear`; `predict_proba` softmax; `coef_` shape `(n_classes, n_features)`; no `multi_class` in 1.10 signature; `liblinear` raises for ≥3 classes; `C` deprecated in favour of `alpha`; `max_iter` default 100 |
| S7 | scikit-learn documentation — Metrics and scoring (3.4). https://scikit-learn.org/stable/modules/model_evaluation.html | Per-class metrics, log loss and Brier score for multiclass probability quality |
| S8 | Google Machine Learning Crash Course — Classification: Accuracy, recall, precision. https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall | Accuracy is misleading on imbalanced data; when to use precision/recall |
| S9 | Google PAIR — People + AI Guidebook, "Explainability + Trust". https://pair.withgoogle.com/chapter/explainability-trust/ | Calibrated trust, articulating data sources, partial/general/specific explanations, regression feature influence, model-confidence displays (categorical, n-best, numeric risks), scope/reach/removal |
| S10 | AthleteMonitoring.com — product overview. https://www.athletemonitoring.com/ | Testing & assessment incl. talent identification, customisable tests/benchmarks, dashboards |
| S11 | Teamworks AMS — product overview. https://teamworks.com/ams | Centralised athlete data, permissions-based views, performance testing dashboards |
| S12 | Output Sports — "Normative Data for Athlete Testing, Now in Output" (2026). https://www.outputsports.com/blog/normative-data-athlete-testing | Sex- and age-group percentiles, banded scales, norms shown only where sufficient data exist, personal baseline after repeated tests |
| S13 | "Mind, body, and shuttle: multidimensional benchmarks for talent identification in male youth badminton" (PMC8805363). https://pmc.ncbi.nlm.nih.gov/articles/PMC8805363/ | Multifactorial talent ID (anthropometry, physical performance, motor coordination, psychological); biological age affects test performance |
| S14 | Jo & Oh (2024), "Exploring decision indicators for selecting elite players in youth male singles badminton", JOMH. https://www.jomh.org/articles/10.22514/jomh.2024.161 | Anthropometric selection indicators via Delphi; domain use of expert-derived norms |
| S15 | de Oliveira Castro et al. (2025), Editorial: Relative age effect in sports: talent identification (PMC12719413). https://pmc.ncbi.nlm.nih.gov/articles/PMC12719413/ ; Bilgiç (2021), Gymnica — RAE in badminton | Relative age effect in youth badminton selection |
| S16 | "Co-Operative Design of a Coach Dashboard for Training Monitoring and Feedback" (PMC9737713). https://pmc.ncbi.nlm.nih.gov/articles/PMC9737713/ | Coach dashboard design principles: quick athlete entry (<5 min/day), simple per-athlete total score prominently displayed |
| S17 | PyMC Labs — "Radar Plots Must Die". https://www.pymc-labs.com/blog-posts/radar-plots-must-die | Radar chart distortion and hidden visual bias |
| S18 | Nielsen Norman Group — "Carousel Usability: Designing an Effective UI for Websites with Content Overload". https://www.nngroup.com/articles/designing-effective-carousels/ | Carousel benefits/drawbacks; auto-forwarding guidance |

---

## Confidence & Gaps

- **HIGH** — Carousel accessibility requirements, mobile no-autoplay guidance, responsive 2026 techniques, scikit-learn multinomial behaviour, and all codebase facts (bug locations, file sizes, constraints) are directly evidenced by primary sources or the repo.
- **MEDIUM** — Women's norm values are tunable defaults: Winata 2025 is junior Indonesian data, Tai 2022 supports VO2max range, and senior female elite height varies by source (~170 cm); four-corner-touch female norm has no validated source and stays on the existing default. Role-aware slide appeal, contribution wording, and the shortlist design are well-motivated but untested with Kota Semarang coaches.
- **LOW** — Stability of LOO agreement on the pilot cohort (demo uses 12 athletes across 4 classes; some folds may lack a class), whether mobile users want a promo slider at all, and first-slide conversion. These need a manual smoke test with real or demo data and quick feedback from 1–2 pelatih before any threshold/norm tuning.
- **Version caveat** — `requirements.txt` pins only floors; the scikit-learn behaviour described is from the 1.10.0 docs. Verify `sklearn.__version__` in `ms/backend` before relying on default-multinomial behaviour or adding/removing kwargs.
- **Not researched / out of scope** — deployment/hosting options, Instagram/Twitter OAuth, mobile app frameworks, or any new classification model family (deliberately excluded by PROJECT.md).

---

*Feature research for: MODSPORTS — badminton talent scouting, Kota Semarang*
*Researched: 2026-12-26*
