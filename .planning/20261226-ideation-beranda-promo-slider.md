# Ideation — Beranda & Menu utama: Slideshow promosi MODSPORTS + Slider glow

- **Date:** 2026-12-26
- **Mode:** Scan mode (4 parallel ideation agents, one per thinking frame)
- **Focus:** perbaikan beranda dan menu utama — slideshow image promosi MODSPORTS + slider dengan efek glow untuk gambar MODSPORTS
- **Scanned:** 50 source files (~6,951 lines), 0 TODO/FIXME, 3 commits in `ms/` (hotspots: frontend components + `Aurora.tsx`)
- **Generated:** 32 ideas (4 frames × 8) → merged/eliminated: 25 → **7 survivors**
- **Context docs read:** `.planning/PROJECT.md`, `.planning/codebase/ARCHITECTURE.md`, `CONCERNS.md`, `TESTING.md`

## Grounding facts from the scan

- `ms/frontend/src/App.tsx:320-349` — beranda (`tab === "home"`) is a text-only `dashboard-hero` + "Menu utama" section title + `dashboard-grid` of role-filtered cards (`dashboardCards`, lines 247-282). No imagery, no slider, no slideshow.
- `ms/frontend/src/components/Login.tsx:263-290` — pre-login landing hero shows one static image (`/media/shuttlecock-loop.jpg`) inside `.wild-pill`; nav has dead placeholder labels (`Features`, `Templates`, `Contact Us`, `Journal`, `Community`). WAAPI reveal timeline is intentionally fragile (`CONCERNS.md` #36).
- `ms/frontend/public/` — only image is `media/shuttlecock-loop.jpg` (29 KB). `images/README.txt` references `card-1..4.jpg` that do not exist.
- `ms/frontend/src/gallery.ts` + `components/ImageDeck.tsx` — unused, reference missing `/images/card-*.jpg`, and render a literal "Taruh gambar di…" placeholder.
- `ms/frontend/src/styles.css:194-199` — existing scroll-snap `.slider`/`.slide` pattern; `:342-351` — role accent tokens (`--role-accent`, `--role-tint`); `:498-561` — dashboard styles + responsive; `:733-737`, `:801-803` — reduced-motion rules scoped per component; `:870` — print rules hide Aurora/wheel/topbar.
- `ms/frontend/src/App.tsx:234-236` — `go()` / `needR` gate ("ISI DATA.") for `out`, `ml`, `compare`; `:297-300` — full-viewport WebGL `Aurora` background already on every app screen.
- `ms/frontend/src/i18n.tsx` — ID/EN dictionary covers input/print/ML headings; beranda, Menu utama, and feature panels are hardcoded Indonesian.
- Stack: React 18 + TypeScript + Vite, plain CSS, framer-motion + lucide-react already available. No test suite; `npm run build` (`tsc --noEmit && vite build`) is the only automated gate.

## Top Ideas

### 1. PromoSlideshow MODSPORTS di beranda, tepat di atas Menu utama
**Impact:** high
**Evidence:** `ms/frontend/src/App.tsx:320-349` (beranda hanya teks + kartu), `:247-282` (kartu per peran), `:234-236` (`go()` + gate `needR`), `:305` (toggle bahasa tidak menyentuh beranda); `styles.css:498-521`; requirement PROJECT.md "menu utama memperkenalkan dan mempromosikan MODSPORTS melalui slideshow gambar".
**Summary:** Komponen `PromoSlideshow` baru (React state + CSS, tanpa dependency baru) dirender di dalam `section.role-dashboard` antara `header.dashboard-hero` dan `.dashboard-section-title` (atau menjadikan `dashboard-hero` sebagai stage slideshow dengan overlay eyebrow/judul/deskripsi peran yang sudah ada). Slide berisi gambar, judul, salinan singkat, dan CTA yang memanggil `go(id)` yang sudah ada sehingga gate "ISI DATA." tetap berlaku; slide difilter per peran (admin → manajemen user/keuangan/club; pelatih → input → analisis → prediksi; atlet → jadwal/absensi/catatan). Teks slide disimpan sebagai key i18n (ID/EN).
**Scope:** medium

### 2. GlowSlider horizontal scroll-snap dengan efek glow dari token CSS peran (termasuk konsep sticky)
**Impact:** high
**Evidence:** `ms/frontend/src/styles.css:194-199` (pola `.slider`/`.slide` scroll-snap sudah ada), `:342-351` (`--role-accent`/`--role-tint` per peran), `:525-546` (hover kartu sudah pakai `color-mix` + `--role-accent`), `:498-507` (gradien hero per peran); `ProfileCarousel.tsx` memanggil `CircularCarousel.tsx` 976 baris yang berat; `App.tsx:297-300` (Aurora WebGL full-viewport sudah ada); PROJECT.md "slider gambar dengan konsep sticky lalu diberikan effect glow".
**Summary:** `GlowSlider` ringan (komponen React kecil + CSS `overflow-x: auto; scroll-snap-type: x mandatory`) berisi gambar-gambar MODSPORTS dengan bingkai glow dari token baru `--glow-color/--glow-blur/--glow-spread/--glow-strength` yang diikat ke `--role-accent` (otomatis ungu untuk admin, hijau pelatih, biru atlet). Kartu aktif (IntersectionObserver / scroll) mendapat glow terkuat, kartu lain redup; panah + swipe native untuk sentuh. Konsep sticky diwujudkan dengan `position: sticky` pada stage/heading slider di dalam beranda (bukan scroll-jacking), dan turun menjadi rail horizontal biasa di layar sempit. Glow murni CSS (gradien radial/conic + blur), **bukan** layer WebGL kedua. Diletakkan setelah `dashboard-grid` di beranda sebagai "Galeri MODSPORTS" (atau di dalam Menu utama) dengan frame rasio tetap.
**Scope:** medium

### 3. Manifest media bertipe + aset MODSPORTS nyata + fallback bermerek; pensiunkan `gallery.ts`/`ImageDeck`
**Impact:** high
**Evidence:** `ms/frontend/src/gallery.ts:2-9` (menunjuk `/images/card-1..4.jpg` yang tidak ada), `components/ImageDeck.tsx:4,43-44` (tidak diimpor siapa pun, placeholder "Taruh gambar di…"), `public/images/README.txt`, `public/media/` hanya berisi `shuttlecock-loop.jpg` (29 KB); `CONCERNS.md` #21/#23.
**Summary:** Buat `ms/frontend/src/media.ts` berisi `MediaItem { id, src, alt, titleKey, descKey, focalPoint, cta?, roles? }` dengan array `PROMO` dan `GLOW` yang dipakai bersama oleh slideshow beranda, glow slider, dan hero login. Sediakan folder `ms/frontend/public/media/modsports/` + `README.txt` (nama file, rasio, ukuran) dan seed `/media/shuttlecock-loop.jpg` agar UI langsung berfungsi; setiap slide punya fallback poster CSS/SVG bermerek saat `onError`; slide pertama eager/`fetchPriority="high"`, sisanya `loading="lazy"` + `decoding="async"`, semua frame ber-`aspect-ratio` tetap. Hapus `gallery.ts`, `ImageDeck.tsx`, `public/images/README.txt`, CSS `.deck-*`/`.dcard`/`.dtilt`/`.dflip` (`styles.css:155-172`), dan impor mati `Printer`/`Share2`/`LogOut` di `App.tsx:3`. Opsional: skrip cek aset tanpa dependensi (`node scripts/check-media.mjs`) sebelum build.
**Scope:** medium

### 4. Kontrol slideshow/slider yang aksesibel dan motion-safe (manual-first)
**Impact:** high
**Evidence:** `components/ImageDeck.tsx:17-24,36-52` (klik pada `<div>`, pointer-events dinamis, tilt kursor — tidak terjangkau keyboard), `App.tsx:340-346` (kartu menu sudah `<button>`), `styles.css:733-737` (reduced-motion hanya di `.wild-page`), `CircularCarousel.tsx:241-252,294,377-389` / `Login.tsx:53,167-175` / `Aurora.tsx:336` (implementasi `matchMedia` berulang); `CircularCarousel` autoplay.
**Summary:** Semua kontrol berupa `<button>` asli: prev/next, dot dengan `aria-label` + `aria-current`, region `aria-roledescription="carousel"`, `aria-live="polite"` untuk caption, panah keyboard kiri/kanan, swipe pointer dengan ambang horizontal. Autoplay manual-first: default bisa manual, bila autoplay dipakai ada tombol Pause/Play yang terlihat, mulai pause saat `prefers-reduced-motion`, berhenti saat hover/focus-within/tab tidak terlihat (`visibilitychange`), dan tidak pernah menyembunyikan CTA di balik transisi. Ekstrak `usePrefersReducedMotion` + `useCarouselAutoplay` sebagai hook bersama; di CSS, reduced-motion mematikan pulse/drift/transition dan hanya menyisakan opacity/final state. Tambahkan aturan `@media print` agar slideshow/slider tidak tercetak.
**Scope:** medium

### 5. Hero login (`.wild-pill`) menjadi permukaan promo MODSPORTS bermanifest + bereskan nav placeholder
**Impact:** medium
**Evidence:** `components/Login.tsx:7-9` (`SCENE_IMAGE`, `SCENE_DURATION`), `:266-282` (satu `<img className="wild-scene">` di dalam pill + `<span>Features/Templates/Contact Us</span>`), `:53-246` (timeline WAAPI; `CONCERNS.md` #36), `styles.css:615-645,676-688,712-731` (pill/scene/responsif).
**Summary:** Biarkan timeline reveal WAAPI dan hook `?rec=1` utuh. Setelah state `is-open` tercapai, ganti isi `.wild-pill` dengan crossfade slide `PROMO` dari manifest (frame pertama tetap `shuttlecock-loop.jpg`); pada `prefers-reduced-motion` tampilkan item pertama statis. Ganti label nav mati dengan anchor nyata ke section promo/galeri/login (atau hapus). Ini menjawab "beranda" pra-login sebagai etalase pertama MODSPORTS.
**Scope:** medium

### 6. Beranda & Menu utama tetap rapi di semua ukuran layar (urutan mobile, label navigasi, container query)
**Impact:** medium
**Evidence:** `App.tsx:309-315` (rail + `<select className="wheel-select">` polos, label lowercase dari `wheelItems`), `App.tsx:320-348`; `styles.css:547-561` (grid kartu 1 kolom ≤760px), `:712-737` (hero mobile), `:822-829` (rail disembunyikan ≤900px, select ganti navigasi); `styles.css:870` (print); requirement PROJECT.md "semua komponen responsif/flex dan fit di setiap device".
**Summary:** Pada layar sempit, letakkan blok promo/slider **setelah** kartu Menu utama (atau jadikan strip mengintip/compact) supaya aksi utama tidak terdorong ke bawah fold; beri label "Menu utama" + ikon pada `<select className="wheel-select">`. Bangun `HomeShowcase` dengan `container-type: inline-size` (slideshow 16:9 di lebar, 4:3 di sempit; glow slider 3 kartu >720px, 2 kartu >480px, 1.15 kartu mengintip di bawahnya) dan pastikan blok promo tidak dirender di tampilan read-only (`ro`) maupun `@media print`.
**Scope:** medium

### 7. Token glow `--glow-*`, DNA brand hero login, dan teks promo dwibahasa via `i18n.tsx`
**Impact:** medium
**Evidence:** `styles.css:10-17` (`:root`), `:342-351` (role accent), `:570-736` (DNA visual wild: paper off-white, garis rute SVG, pill gambar, wordmark MOD/SPORT), `:806` (palet v2); `i18n.tsx:7-39` (dictionary ID/EN; key `hero_*`, `home` ada); `App.tsx:247-292,325-337` (teks Menu utama/hero hardcoded + label wheel); `Login.tsx:267-269` (nav Inggris hardcoded).
**Summary:** Tambahkan lapisan token `--glow-*` di `:root`/`.app-shell` (dengan varian per peran dan fallback `prefers-contrast: more` berupa border solid) agar glow konsisten di semua permukaan baru. Bawa elemen brand dari hero login (wordmark, crop pill, paper/route-line) sebagai token/komponen kecil bersama, tanpa menyentuh timeline-nya. Tambahkan key `promo.*`, `home.*`, `menu.*` ke `D` untuk `id` dan `en`; manifest menyimpan `titleKey`/`descKey`, sehingga setiap slide baru otomatis dwibahasa dan toggle ID/EN di topbar memengaruhi beranda.
**Scope:** medium

## Merged / eliminated ideas (with reasons)

- **Membangun ulang Menu utama menjadi launcher berkelompok yang menggantikan grid kartu** (assumption-breaking) — restrukturisasi besar; kartu menu sudah terfilter per peran dan menjadi jalur kerja harian. Gabungkan hanya slider-nya (#2), bukan membongkar grid.
- **Pinned scroll-story di seluruh beranda (scroll-jacking)** (assumption-breaking) — kompleks dan berisiko di mobile; konsep sticky cukup diwujudkan lewat `position: sticky` pada stage glow slider (#2).
- **Layer WebGL kedua untuk glow** (ditolak dari beberapa frame) — `Aurora` sudah satu-satunya full-viewport WebGL; glow CSS lebih murah dan aman di perangkat lemah (#2, #7).
- **`HomeShowcase` dengan container query sebagai ide terpisah** — mekanisme, bukan nilai pengguna; dilipat ke #6.
- **Promo yang bisa di-collapse/dismiss dengan `localStorage`** — state + persistensi tambahan untuk manfaat marginal; tunda sampai ada kebutuhan nyata (cukup buat promo ringkas dan tidak menghalangi).
- **Karousel/gallery dependency baru atau adaptasi `CircularCarousel` (976 baris)** — overkill untuk landing; pola scroll-snap + komponen kecil lebih ringan (#2).
- **Menerjemahkan seluruh kartu dashboard + label wheel sebagai ide tersendiri** — scope creep; cukup key `promo/home/menu` untuk permukaan baru (#7).
- **Hapus impor/CSS mati sebagai ide tersendiri** — kebersihan kecil, dilipat ke pembersihan manifest (#3).
- **Perf hygiene (lazy load, aspect-ratio, exclude print/read-only) sebagai ide tersendiri** — dilipat ke #3, #4, #6.
- **Reuse DNA visual login sebagai ide tersendiri** — dilipat ke #2/#7.
- **Anggapan "slider harus auto-advance" dan "glow harus canvas"** — sudah ditangani sebagai keputusan desain di #2/#4.

## Frame coverage (32 raw ideas)

| Frame | Agent session | Raw ideas | Survivors contributed |
|---|---|---|---|
| User/operator pain | ses_d4da3d1a1ffe3TddFzhVmrMAs0 | 8 | #1, #2, #3, #4, #5, #6 |
| Inversion/removal | ses_d4da3d1a0ffedtIKscVi1Lt6n5 | 8 | #1, #2, #3, #4, #5, #7 |
| Assumption-breaking | ses_d4da3d19effeMp186Cp4Wl0HkJ | 8 | #1, #2, #4, #5 |
| Leverage/compounding | ses_d4da3d19bffeWOzBotv0JwYm4d | 8 | #1, #2, #3, #4, #5, #6, #7 |

## Suggested first cut

#1 + #2 + #3 + #4 — slideshow promo di beranda, glow slider, manifest+aset+fallback, kontrol aksesibel/motion-safe. Lalu #5 (hero login), #6 (responsif), #7 (token/i18n/brand) sebagai kelanjutan.
