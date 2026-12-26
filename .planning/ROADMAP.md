# Roadmap: MODSPORTS — Ekosistem Talent Scouting Badminton Kota Semarang

**Created:** 2026-12-26
**Milestone:** v1.0 — Refinement beranda promo/glow + m3 & Multinomial LR + norma putri
**Granularity:** coarse (4 phases)

## Overview

Dua track fitur yang independen setelah perbaikan correctness:

- **Track A — Beranda & promo:** `PromoSlideshow` + `GlowSlider` dengan manifest media, fallback, i18n, aksesibilitas, dan motion-safety.
- **Track B — ML & norma:** fix `sex` + norma putri, `m3`, Multinomial Logistic Regression, probabilitas softmax, panel evaluasi jujur, dan propagasi hasil.

Urutan eksekusi: Phase 1 (correctness) → Phase 2 (ML/norma) dan Phase 3 (home showcase) dapat dikerjakan paralel setelah Phase 1 → Phase 4 (responsif, aksesibilitas, verifikasi akhir). Roadmap linear di bawah menempatkan Phase 2 sebelum Phase 3; tidak ada dependency Phase 3 terhadap Phase 2.

**Prinsip yang mengikat semua phase:**
- Tetap Flask + React 18 + TypeScript + Vite 5 + scikit-learn; **tanpa dependency runtime baru**.
- Tidak ada autoplay slideshow di v1; manual-first dan `prefers-reduced-motion` aman.
- Norma/threshold adalah default tunable; LOO "accuracy" adalah kesesuaian dengan label aturan, bukan validitas talenta.
- Verifikasi via `npm run build`, `py_compile`, smoke check dependency-free, dan matriks smoke manual (tidak ada test suite existing).

---

## Phases

### Phase 1: Perbaikan correctness, payload `sex`, & norma putri

**Goal:** Pelatih dapat membuka panel Evaluasi Latihan/Diskusi tanpa 404 dan menganalisis atlet putri dengan norma putri, sementara skor atlet putra tidak berubah.

**Requirements:** FIX-01, NORM-01, NORM-02, NORM-03, NORM-04, NORM-05, QA-01 (7 requirements)

**Depends on:** None

**Success criteria:**
- [ ] Panel Evaluasi Latihan/Diskusi memuat data (200) untuk peran yang berhak; `Features.tsx` memanggil `useRecords("diskusi")`; `RULES` backend tidak berubah dan scoping role tetap.
- [ ] `/api/analyze` mengirim/menerima `sex` per baris; data demo campuran mengembalikan atlet putri dengan `sex: "putri"` dan skor yang memakai norma tinggi `{mean:170,min:162,max:178}` cm + vertical jump `{mean:45,sd:4}` cm; VO2max putri tetap `55.2 ± 2.6`; four-corner touch tetap norma existing.
- [ ] Untuk semua variabel bernorma × `putra`/`putri`, `norm_score` tidak melempar `KeyError`; `sd` eksplisit atau fallback `(max-min)/3`; input tanpa sex fallback ke `putra`; skor putra identik dengan baseline sebelum perubahan.
- [ ] Kartu hasil menampilkan chip `putra`/`putri` dan catatan provenance norma (set norma, sumber, confidence, "default dapat disesuaikan di `variables.py`", footnote 9/13 variabel relatif cohort).
- [ ] `python -m py_compile` backend dan `npm run build` (`tsc --noEmit && vite build`) lulus.

**Research needed:** No — bug dan nilai norma sudah terverifikasi di `.planning/research/`; verifikasi versi scikit-learn terpasang saat planning.

---

### Phase 2: Multinomial LR, `m3`, probabilitas & evaluasi jujur

**Goal:** Analisis menampilkan lima representasi (`orig`, `m2`, `m3`, `m5`, `m7`), model multinomial eksplisit, probabilitas softmax per atlet, dan panel evaluasi yang jujur, konsisten di seluruh permukaan hasil termasuk share lama.

**Requirements:** ML-01, ML-02, ML-03, ML-04, ML-05, ML-06, QA-03 (7 requirements)

**Depends on:** Phase 1

**Success criteria:**
- [ ] Response `/api/analyze` memuat key `orig,m2,m3,m5,m7` di `reps`, `logreg`, `accuracy`; metadata `model {type:"multinomial_logistic_regression", solver:"lbfgs", classes:[Beginner,Intermediate,Advance,Elite]}`; `predict_proba` softmax 4 kelas per atlet; tidak ada `TypeError`/warning `multi_class` atau `liblinear`.
- [ ] UI menampilkan `m3` di tabel basis, chart akurasi, panel ML, tabel prediksi, serta `PrintReport`/PDF — bersama empat representasi lain.
- [ ] Pengguna melihat n-best/probability bars terurut dari probabilitas tertinggi dan panel evaluasi jujur: label "LOO agreement with rule-based labels", `n`, counts per kelas, confusion matrix 4×4, precision/recall/support, caveat kelas kecil/fold tanpa kelas, dan "apa yang diukur / tidak diukur".
- [ ] Field baru (`m3`, probabilitas, chip sex, provenance) tampil konsisten di basis table, panel ML, `ProfileSlider`, `Compare`, `PrintReport`, PDF server, dan share read-only; share lama tanpa `m3`/field baru tetap terbuka tanpa error karena representasi difilter berdasarkan key yang tersedia.
- [ ] Smoke check Python stdlib (QA-03) lulus untuk 5 rep, metadata model, shape probabilitas 4, norma putri/putra, payload `sex`, dan `/api/records/diskusi` 200; `npm run build` lulus.

**Research needed:** No — API scikit-learn 1.10 sudah diverifikasi; keputusan desain dikunci di discuss-phase: pertahankan label full-cohort + rename metrik (bukan rework fold-contained) dan tampilkan probabilitas dibulatkan.

---

### Phase 3: Beranda promo slideshow & glow slider

**Goal:** Pengguna melihat slideshow promo MODSPORTS di beranda dan slider gambar berefek glow dengan fallback aman, dukungan ID/EN, kontrol aksesibel, dan kode media lama dipensiunkan.

**Requirements:** HOME-01, HOME-02, HOME-03, HOME-04, HOME-05, HOME-06, HOME-07, HOME-08, HOME-09, HOME-10, HOME-11, HOME-12, HOME-13 (13 requirements)

**Depends on:** Phase 1 (tidak bergantung pada Phase 2; boleh dikerjakan paralel setelah Phase 1)

**Success criteria:**
- [ ] Beranda menampilkan `PromoSlideshow` MODSPORTS di atas judul Menu utama dengan gambar dari `src/media.ts` + teks HTML asli ID/EN + CTA yang memanggil `go(id)`; gate `needR` tetap menampilkan "ISI DATA." bila belum ada hasil; kartu Menu utama tetap navigasi utama.
- [ ] `GlowSlider` tampil sebagai rail horizontal scroll-snap dengan glow CSS `--glow-*` mengikuti `--role-accent` per peran; stage `position: sticky` di layar lebar/cukup tinggi dan turun jadi rail biasa di layar sempit/pendek; tanpa scroll-jacking, tanpa layer WebGL kedua, tanpa `overflow: hidden` pada ancestor sticky.
- [ ] Navigasi manual slideshow/rail (tombol native, dot, keyboard, swipe) bekerja sesuai semantik APG carousel; tidak ada autoplay saat load; slide nonaktif `aria-hidden` dan CTA-nya tidak dapat difokus; `prefers-reduced-motion` menghilangkan transisi/smooth scroll/glow pulse dengan glow statis tetap ada.
- [ ] Slide pertama eager + `fetchpriority="high"`, slide lain lazy + `decoding="async"` + `fetchpriority="low"`; gambar gagal muat menampilkan poster bermerek pada frame `aspect-ratio` tetap tanpa layout shift; copy/alt/label mengikuti toggle ID/EN; `prefers-contrast: more`/`forced-colors` memakai border solid dan teks tetap kontras; slideshow/glow tersembunyi di print dan tidak dirender pada share read-only `?s=`.
- [ ] `gallery.ts`, `ImageDeck.tsx`, CSS `.deck-*`/`.dcard`/`.dtilt`/`.dflip`, import tak terpakai, dan `public/images/README.txt` dihapus setelah tidak ada referensi; `npm run build` lulus dan aset manifest ada di `public/media/modsports/`/`dist/media/`.

**Research needed:** No — pola CSS/APG sudah diverifikasi; discuss-phase perlu memeriksa rantai ancestor sticky aktual dan ketersediaan foto MODSPORTS nyata (seed + fallback sampai foto tersedia).

---

### Phase 4: Responsif semua perangkat, aksesibilitas & verifikasi akhir

**Goal:** Seluruh komponen baru dan hasil ML nyaman dipakai di semua ukuran layar/device, memenuhi kontrol aksesibel, dan terverifikasi dengan bukti build, check-media, smoke Python, serta matriks manual.

**Requirements:** UI-01, UI-02, UI-03, QA-02, QA-04 (5 requirements)

**Depends on:** Phase 2, Phase 3

**Success criteria:**
- [ ] Pada layar sempit (360–768 px), promo/glider tampil setelah kartu Menu utama tanpa CSS `order`; `scrollWidth <= innerWidth` (tanpa overflow horizontal); `<select>` menu berlabel "Menu utama" + ikon.
- [ ] Container query bekerja: slideshow 16:9 lebar → 4:3 sempit; rail glow 3 kartu >720px / 2 >480px / ~1.15 kartu peek di bawahnya; teks memakai `clamp()`; tabel ML dan probability bars reflow di layar sempit tanpa overlap/terpotong.
- [ ] Semua kontrol interaktif di beranda/Menu utama dapat dicapai keyboard-only, focus terlihat, target ≥44px, kontras memadai; perilaku reduced-motion dan prefers-contrast terverifikasi di komponen nyata.
- [ ] `scripts/check-media.mjs` lulus — memverifikasi manifest dan seluruh file aset yang direferensikan ada, termasuk hasil build di `dist/media/...` — dan exit non-zero bila ada yang hilang; `npm run build` + `py_compile` lulus.
- [ ] Smoke manual terdokumentasi untuk 360 / 768 / 1280 / 1440 px, landscape phone, zoom 200%, keyboard-only, `prefers-reduced-motion: reduce`, `prefers-contrast: more`, print preview, read-only share `?s=`, dan share lama; tidak ada regresi kritis pada alur login → beranda → CTA → analisis → Diskusi → print/share.

**Research needed:** No — verifikasi manual dan QA; tidak ada fitur baru.

---

## Dependency Graph

```
Phase 1 (correctness + norma)
   ├──► Phase 2 (ML: m3 + Multinomial LR + results) ──┐
   └──► Phase 3 (home promo + glow showcase) ──────────┼──► Phase 4 (responsive + QA)
                                                        │
                       Phase 2 & 3 dapat paralel ───────┘
```

- Phase 1 tidak punya unmet dependency.
- Phase 2 dan Phase 3 hanya bergantung pada Phase 1 dan independen satu sama lain.
- Phase 4 bergantung pada Phase 2 dan Phase 3.
- Tidak ada circular dependency.

## Requirement Coverage

| Requirement | Phase | Status |
|-------------|-------|--------|
| FIX-01 | Phase 1 | Pending |
| NORM-01 | Phase 1 | Pending |
| NORM-02 | Phase 1 | Pending |
| NORM-03 | Phase 1 | Pending |
| NORM-04 | Phase 1 | Pending |
| NORM-05 | Phase 1 | Pending |
| QA-01 | Phase 1 | Pending |
| ML-01 | Phase 2 | Pending |
| ML-02 | Phase 2 | Pending |
| ML-03 | Phase 2 | Pending |
| ML-04 | Phase 2 | Pending |
| ML-05 | Phase 2 | Pending |
| ML-06 | Phase 2 | Pending |
| QA-03 | Phase 2 | Pending |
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
| UI-01 | Phase 4 | Pending |
| UI-02 | Phase 4 | Pending |
| UI-03 | Phase 4 | Pending |
| QA-02 | Phase 4 | Pending |
| QA-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 32 total
- Mapped to phases: 32
- Unmapped: 0 ✓
- Phases: 4

## Phase Ordering Rationale

1. **Phase 1 first:** `sex` fix harus mendahului norma putri agar efeknya terlihat; fix Diskusi adalah perubahan frontend-only yang langsung menghilangkan 404. Gate build/syntax dipasang di sini.
2. **Phase 2 & 3 can run in parallel after Phase 1:** kontrak backend ML (`ml.py`, `variables.py`) tidak menyentuh komponen beranda, dan komponen beranda tidak membutuhkan hasil ML. Jika dikerjakan berurutan, Phase 2 didahulukan karena menyentuh correctness inti dan share/print.
3. **Phase 4 last:** polish responsif/aksesibilitas membutuhkan komponen nyata dari Phase 3 dan tampilan hasil nyata dari Phase 2; check-media dan smoke manual menjadi gerbang akhir.
4. **Risiko utama yang di-gate:** circular "accuracy" dan cohort kecil (Phase 2); `m3` drift di konsumen hard-coded (Phase 2); norma putri setengah terpasang (Phase 1); sticky/asset/autoplay/a11y (Phase 3); kurangnya test suite (Phase 1 & 4).

---

*Roadmap created: 2026-12-26*
*Last updated: 2026-12-26 after initial phase derivation*
