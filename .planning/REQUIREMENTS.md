# Requirements: MODSPORTS — Ekosistem Talent Scouting Badminton Kota Semarang

**Defined:** 2026-12-26
**Core Value:** Klasifikasi talenta badminton yang akurat dan dapat dipercaya melalui Multinomial Logistic Regression atas representasi bilangan modular 2, 3, 5, 7, sehingga pelatih dapat membentuk tim elite berdasarkan data.

## v1 Requirements

Requirements for this refinement release. Each maps to exactly one roadmap phase.

### Beranda & Promo Media (HOME)

- [ ] **HOME-01**: Pengguna melihat slide promo/galeri dari manifest media bertipe (`src/media.ts`) dengan aset di `public/media/modsports/` + seed `/media/shuttlecock-loop.jpg`; seluruh URL root-absolute. *(TS-1)*
- [ ] **HOME-02**: Saat gambar hilang/gagal dimuat, pengguna melihat poster bermerek (bukan broken-image) pada frame ber-`aspect-ratio` tetap tanpa layout shift. *(TS-1)*
- [ ] **HOME-03**: Slide pertama dimuat eager + `fetchpriority="high"`; slide lain `loading="lazy"`, `decoding="async"`, `fetchpriority="low"`. *(TS-1)*
- [ ] **HOME-04**: Pengguna melihat `PromoSlideshow` MODSPORTS di beranda di atas Menu utama: gambar + teks HTML asli + CTA yang memanggil `go(id)` existing (gate `needR` tetap; kartu Menu utama tetap navigasi utama). *(TS-2)*
- [ ] **HOME-05**: Pengguna dapat menavigasi slideshow lewat tombol prev/next native, dot, keyboard kiri/kanan, dan swipe pointer; slide nonaktif `aria-hidden` dan CTA-nya tidak dapat difokus. *(TS-4)*
- [ ] **HOME-06**: Slideshow tidak berputar otomatis saat load (tanpa autoplay di v1); `prefers-reduced-motion` menonaktifkan transisi, smooth scroll, dan glow pulse; glow statis tetap ada. *(TS-4, TS-3)*
- [ ] **HOME-07**: Pengguna dapat memakai `GlowSlider`: rail horizontal scroll-snap berisi gambar MODSPORTS; kartu aktif paling terang via token `--glow-*` yang mengikuti `--role-accent` per peran. *(TS-3)*
- [ ] **HOME-08**: Stage glow `position: sticky` hanya pada layar lebar/cukup tinggi dan turun jadi rail biasa di layar sempit/pendek; tanpa scroll-jacking, tanpa layer WebGL kedua, tanpa `overflow: hidden` pada ancestor sticky. *(TS-3)*
- [ ] **HOME-09**: Carousel memakai semantik APG: container `role="region"` + `aria-roledescription="carousel"` + nama; slide `role="group"` + `aria-roledescription="slide"` + nama `"n dari m"`; kontrol native `<button>` sebelum slide; dot aktif `aria-disabled`; focus terlihat; target ≥44px; `aria-live` tepat. *(TS-4)*
- [ ] **HOME-10**: Teks slide, alt, label kontrol, dan CTA tersedia dalam ID dan EN via `i18n.tsx` (`promo.*`, `home.*`, `menu.*`); toggle bahasa memperbarui permukaan promo/glow. *(TS-5)*
- [ ] **HOME-11**: Token `--glow-*` berfallback kontras (`prefers-contrast: more`/`forced-colors` → border solid), teks di atas gambar kontras ≥4.5:1, dan glow bukan satu-satunya indikator state. *(TS-5)*
- [ ] **HOME-12**: Slideshow/glow slider disembunyikan di `@media print` dan tidak dirender pada share read-only `?s=` (`ro === true`). *(TS-6)*
- [ ] **HOME-13**: Kode media mati dipensiunkan setelah replacement live: `gallery.ts`, `ImageDeck.tsx`, CSS `.deck-*`/`.dcard`/`.dtilt`/`.dflip`, import tak terpakai, `public/images/README.txt`. *(TS-1)*

### ML & Hasil Analisis (ML)

- [ ] **ML-01**: Pengguna melihat representasi `m3` di seluruh hasil: tabel basis, chart akurasi, panel ML, tabel prediksi, `PrintReport`/PDF — bersama `orig`, `m2`, `m3`, `m5`, `m7`. *(TS-7)*
- [ ] **ML-02**: Klasifikasi memakai Multinomial Logistic Regression 4 kelas via `StandardScaler → LogisticRegression(max_iter=2000, solver="lbfgs")` tanpa `multi_class`/`liblinear`; response menyertakan metadata `model {type, solver, classes}`; tanpa error/deprecation warning. *(TS-8)*
- [ ] **ML-03**: Pengguna melihat probabilitas softmax 4 kelas per atlet sebagai n-best/probability bars (persen dibulatkan), diurutkan dari probabilitas tertinggi. *(TS-9)*
- [ ] **ML-04**: Pengguna melihat panel evaluasi jujur: label "LOO agreement with rule-based labels", `n`, jumlah per kelas, confusion matrix 4×4, precision/recall/support per kelas, caveat kelas kecil/fold tanpa kelas, dan catatan "apa yang diukur / tidak diukur". *(TS-10)*
- [ ] **ML-05**: Field baru (`m3`, probabilitas, chip sex, provenance norma) tampil konsisten di basis table, panel ML, `ProfileSlider`, `Compare`, `PrintReport`, PDF server, dan share read-only. *(TS-16)*
- [ ] **ML-06**: Share lama tanpa `m3`/field baru tetap terbuka tanpa error; konsumen memfilter representasi berdasarkan key yang ada di `R.accuracy`/payload. *(TS-16)*

### Norma & Sex (NORM)

- [ ] **NORM-01**: `/api/analyze` menerima `sex` per baris (`r.sex ?? "putra"`); backend menormalisasi `putra`/`putri`, fallback hanya bila benar-benar absen, dan atlet putri dinilai memakai norma putri. *(TS-11)*
- [ ] **NORM-02**: Pengguna melihat chip `putra`/`putri` pada kartu hasil atlet. *(TS-11)*
- [ ] **NORM-03**: Atlet putri memakai norma tinggi `{mean:170, min:162, max:178}` cm dan vertical jump `{mean:45, sd:4}` cm; VO2max putri tetap `55.2 ± 2.6`; four-corner touch tetap norma existing; skor putra tidak berubah. *(TS-12)*
- [ ] **NORM-04**: Semua variabel bernorma dapat di-resolve untuk kedua sex tanpa `KeyError` (dict per sex wajib punya key `putra` dan `putri`, `sd` eksplisit/fallback `(max-min)/3`). *(TS-12)*
- [ ] **NORM-05**: Pengguna melihat catatan provenance: set norma yang dipakai, sumber (Winata 2025/Tai 2022), confidence, "default dapat disesuaikan di `variables.py`", serta footnote 9/13 variabel relatif cohort. *(TS-13)*

### Bug Fixes (FIX)

- [ ] **FIX-01**: Pengguna dapat membuka panel Evaluasi Latihan/Diskusi tanpa 404: `Features.tsx` memanggil `useRecords("diskusi")`; label UI tetap "Evaluasi Latihan"; `RULES` backend tidak diubah; scoping role tetap. *(TS-14)*

### Responsif & Aksesibilitas (UI)

- [ ] **UI-01**: Di layar sempit promo/slider tampil setelah kartu Menu utama (tanpa CSS `order`), tanpa overflow horizontal; `<select>` menu berlabel "Menu utama" + ikon. *(TS-15)*
- [ ] **UI-02**: Slideshow 16:9 lebar → 4:3 sempit via container query; rail glow 3 kartu >720px / 2 >480px / ~1.15 peek di bawahnya; teks `clamp()`; tabel/probability bar ML reflow di layar sempit. *(TS-15)*
- [ ] **UI-03**: Semua kontrol interaktif di beranda/Menu utama dapat dicapai keyboard, punya focus visible, target ≥44px, dan kontras memadai di semua breakpoint. *(TS-15, TS-4)*

### Verifikasi (QA)

- [ ] **QA-01**: `npm run build` (`tsc --noEmit && vite build`) di `ms/frontend/` dan `python -m py_compile` backend lulus. *(Gate dasar)*
- [ ] **QA-02**: `scripts/check-media.mjs` memverifikasi manifest dan seluruh file aset yang direferensikan ada (termasuk setelah build di `dist/media/...`); exit non-zero bila ada yang hilang. *(Smoke check)*
- [ ] **QA-03**: Smoke check Python stdlib (tanpa dependency baru) memverifikasi `ml.analyze`: 5 rep (`orig,m2,m3,m5,m7`), metadata model multinomial, shape probabilitas 4, norma putri/putra, payload `sex`, dan `/api/records/diskusi` 200. *(Smoke check)*
- [ ] **QA-04**: Smoke manual terdokumentasi: 360/768/1280/1440 px, keyboard-only, reduced-motion, prefers-contrast, print preview, read-only share, dan share lama. *(Smoke check)*

## v2 Requirements

Tidak ada. Seluruh 16 table stakes (TS-1–TS-16) masuk v1; smoke checks ringan ikut v1. Differentiator yang tidak dipilih pada v1 tidak ditambahkan ke v2 dan dicatat di Out of Scope.

## Out of Scope

Explicitly excluded for this v1 refinement. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| DF-1 Kontribusi fitur per atlet + "why" | Differentiator; ditunda sampai TS-9/TS-10 stabil di tangan pelatih |
| DF-2 Rule score vs ML prediction + flag disagreement | Differentiator; ditunda sampai threshold/norma mulai dituning |
| DF-3 Elite shortlist view + export | Differentiator; ditunda ke v1.x |
| DF-4 Slide sadar-peran + tuning slide pertama | Tidak dipilih untuk v1; slideshow v1 sama untuk semua peran |
| DF-5 Hero login `.wild-pill` promo + pembersihan nav placeholder | Ditunda; timeline WAAPI dan hook `?rec=1` tidak disentuh di v1 |
| DF-6 Norm-band visualisation | Differentiator; ditunda sampai norma putri ditinjau pelatih |
| DF-7 Promo dismissible via `localStorage` | Ditunda; state/persistensi tambahan untuk manfaat marginal di v1 |
| DF-8 Riwayat tes longitudinal + personal baseline | Butuh persistensi data/skema baru; di luar v1 |
| DF-9 Kategori umur / relative-age context | Butuh DOB/age-band tervalidasi; di luar v1 |
| DF-10 Share expiry/revocation + minimisasi PII | Hardening keamanan share terpisah; v1 hanya membekukan/mengecualikan promo dari share |
| Autoplay-by-default (terutama mobile) | Melanggar WCAG 2.2.2/APG; menyebabkan salah tap di mobile; v1 manual-only |
| Teks promo di-bake ke dalam gambar | Tidak responsif, buruk untuk a11y/SEO, tidak bisa diterjemahkan; v1 teks HTML asli |
| Library carousel baru / `CircularCarousel` untuk landing | Dependency baru/berat; pola scroll-snap + native buttons sudah cukup |
| Layer WebGL/canvas kedua atau kartu tilt 3D pointer-only | Biaya GPU di atas `Aurora`, reduced-motion rumit, tidak keyboard-accessible |
| Scroll-jacking / pinned scroll-story | Kompleks, merusak keyboard/AT dan scroll-snap; v1 hanya `position: sticky` |
| Model selain Multinomial Logistic Regression, level tambahan, atau representasi di luar `m3` | Melanggar keputusan domain; overfit pada n kecil; tidak explainable |
| Norma absolut baru untuk 9 variabel relatif (`norm: None`) / age-adjusted norms | Tidak ada sumber tervalidasi; tetap relatif di v1 |
| Mengklaim LOO "accuracy" sebagai validitas prediksi talenta / auto-select tim elite | Label circular dari aturan berbobot; selalu rekomendasi dengan pelatih sebagai pengambil keputusan |
| Menganggap share `?s=` aman atau memperluas isinya | ID pendek, tanpa auth, tak kedaluwarsa, tak bisa dicabut; v1 tidak menambah data ke share |
| Add-on platform: notifikasi, mobile app, login IG/TW, analytics, deployment produksi | Di luar scope PROJECT.md |
| Ganti stack / upgrade major React-Vite-TS-Flask / framework CSS | Melanggar constraint PROJECT.md; modernisasi dipisah ke milestone lain |

## Traceability

Populated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| HOME-01 | Phase 3 | Pending |
| HOME-02 | Phase 3 | Pending |
| HOME-03 | Phase 3 | Pending |
| HOME-04 | Phase 3 | Pending |
| HOME-05 | Phase 3 | Pending |
| HOME-06 | Phase 3 | Pending |
| HOME-07 | Phase 3 | Pending |
| HOME-08 | Phase 3 | Pending |
| HOME-09 | Phase 3 | Pending |
| HOME-10 | Phase 3 | Pending |
| HOME-11 | Phase 3 | Pending |
| HOME-12 | Phase 3 | Pending |
| HOME-13 | Phase 3 | Pending |
| ML-01 | Phase 2 | Pending |
| ML-02 | Phase 2 | Pending |
| ML-03 | Phase 2 | Pending |
| ML-04 | Phase 2 | Pending |
| ML-05 | Phase 2 | Pending |
| ML-06 | Phase 2 | Pending |
| NORM-01 | Phase 1 | Pending |
| NORM-02 | Phase 1 | Pending |
| NORM-03 | Phase 1 | Pending |
| NORM-04 | Phase 1 | Pending |
| NORM-05 | Phase 1 | Pending |
| FIX-01 | Phase 1 | Pending |
| UI-01 | Phase 4 | Pending |
| UI-02 | Phase 4 | Pending |
| UI-03 | Phase 4 | Pending |
| QA-01 | Phase 1 | Pending |
| QA-02 | Phase 4 | Pending |
| QA-03 | Phase 2 | Pending |
| QA-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 32 total
- Mapped to phases: 32
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-26*
*Last updated: 2026-12-26 after roadmap mapping*
