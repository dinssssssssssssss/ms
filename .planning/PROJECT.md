# MODSPORTS — Ekosistem Talent Scouting Badminton Kota Semarang

## What This Is

Aplikasi web full-stack untuk talent scouting atlet badminton Kota Semarang: pelatih dan admin memasukkan data tes atlet, lalu sistem mengklasifikasikan atlet ke level Beginner, Intermediate, Advance, atau Elite dan merekomendasikan kandidat tim elite. Ini adalah pengembangan dan penyempurnaan dari aplikasi yang sudah ada di `ms/` (Flask + React SPA), bukan proyek dari nol.

## Core Value

Klasifikasi talenta badminton yang akurat dan dapat dipercaya melalui Multinomial Logistic Regression atas representasi bilangan modular 2, 3, 5, 7, sehingga pelatih dapat membentuk tim elite berdasarkan data.

## Requirements

### Validated

<!-- Shipped and confirmed valuable — inferred from existing code in ms/ (brownfield). -->

- ✓ Input data atlet (manual, unggah CSV, data contoh 12 atlet) dan alur analisis klasifikasi 4 level — existing app
- ✓ Representasi bilangan modular `orig`, `m2`, `m5`, `m7` untuk analisis Machine Learning — existing app
- ✓ Scoring berbobot + norma elite di `ms/backend/variables.py` / `ml.py` (4 level: Beginner, Intermediate, Advance, Elite) — existing app
- ✓ Autentikasi multi-metode (password, OTP telepon, Google/Facebook, reset password) dan role `admin` / `pelatih` / `atlet` — existing app
- ✓ Fitur records generik: `jadwal`, `absensi`, `catatan`, `periode`, `diskusi`, `kas`, `club`; profil pengguna; share laporan publik; cetak/PDF; panel Logreg FastAPI terpisah — existing app

### Active

<!-- Current scope for this refinement. -->

- [ ] Beranda menampilkan slider gambar dengan konsep sticky dan efek glow
- [ ] Menu utama memperkenalkan dan mempromosikan MODSPORTS melalui slideshow gambar
- [ ] Analisis hasil menambahkan representasi bilangan modular 3 (`m3`) di samping `orig`, `m2`, `m5`, `m7`
- [ ] Klasifikasi Machine Learning menggunakan Multinomial Logistic Regression untuk 4 kelas level
- [ ] Norma penilaian elite putri ditambahkan untuk variabel yang belum punya norma putri (tinggi, vertical jump), dengan acuan riset; VO2max putri tetap
- [ ] Perbaiki bug Evaluasi Latihan / Diskusi (frontend memanggil kind `"Evaluasi Latihan"`, backend hanya mengenal `"diskusi"` → 404)
- [ ] Perbaiki bug `sex` atlet tidak terkirim ke `/api/analyze` (atlet putri dinilai dengan norma putra)
- [ ] Semua komponen responsif (flex) dan UI/UX pas di setiap ukuran layar/device

### Out of Scope

- Membangun ulang dari nol atau mengganti stack (Flask/React/TypeScript/Vite dipertahankan) — ini penyempurnaan aplikasi yang ada di `ms/`
- Menambah login Instagram/Twitter — belum ada aplikasi terdaftar di provider; tetap 501
- Membuat norma absolut baru untuk 9 variabel yang saat ini dinilai relatif terhadap kelompok (`norm: None`) — tetap relatif sampai ada data/norma terverifikasi
- Menambah fitur baru di luar lingkup di atas (mis. notifikasi, aplikasi mobile, migrasi framework) — tidak diminta
- Deployment produksi / publikasi ke hosting — di luar lingkup pengembangan lokal saat ini

## Context

**Kondisi codebase (brownfield).** Satu-satunya source code aplikasi ada di `ms/` (nested git repo): backend Flask di `ms/backend/` dan frontend React 18 + TypeScript + Vite di `ms/frontend/`. Database default SQLite (`scouting_v3.db`), opsional PostgreSQL via `DATABASE_URL`. Ada layanan FastAPI terpisah `ms/backend/logreg.py` (:8000) untuk panel regresi logistik. Peta lengkap ada di `.planning/codebase/` (7 dokumen: STACK, ARCHITECTURE, STRUCTURE, CONVENTIONS, TESTING, INTEGRATIONS, CONCERNS).

**Machine Learning saat ini (`ms/backend/ml.py`).**
- `REPS = {"orig": 0, "m2": 2, "m5": 5, "m7": 7}`; `orig` memakai nilai mentah + normalisasi, sisanya `round(x * sc) % m`.
- `analyze(names, values, sexes)` menghitung skor 0–100 per variabel, skor total berbobot, label rule-based via `THRESHOLDS = ((80,"Elite"),(65,"Advance"),(45,"Intermediate"))`, lalu evaluasi Leave-One-Out `StandardScaler → LogisticRegression(max_iter=2000)` untuk tiap representasi; akurasi tertinggi menjadi `best`.
- Perubahan yang diminta: tambahkan representasi modular 3 (`m3`) ke `REPS` dan pastikan model klasifikasi yang dipakai adalah **Multinomial Logistic Regression** (`LogisticRegression` multinomial untuk 4 kelas), termasuk tampilan hasilnya di UI (tabel basis, chart akurasi, prediksi).
- `ms/backend/variables.py`: 13 variabel. Saat ini norma elite per gender hanya ada untuk VO2max (`putra` 63.2 ± 3.7; `putri` 55.2 ± 2.6). Tinggi, agility (four-corner touch), dan vertical jump memakai satu norma yang sama untuk semua gender (angka berasal dari atlet putra).

**Temuan riset norma elite putri (Desember 2026).**
- Winata et al. 2025, *Frontiers in Sports and Active Living* (PMC12695819) — atlet badminton junior terlatih Indonesia: putri U17 tinggi 159.9 ± 3.1 cm, CMJ 45.2 ± 4.1 cm, VO2max 51.5 ± 5.7 mL/kg/min; U15 tinggi 156.7 ± 6.5 cm, CMJ 46.0 ± 3.1 cm, VO2max 50.6 ± 7.6. (Confidence: MEDIUM — studi Indonesia, level junior/elite nasional.)
- Tai et al. 2022, *PubMed 35328902* — pemain badminton elite: VO2max putri 48.13 ± 7.72 mL/kg/min, putra 60.38 ± 8.98 mL/kg/min. (Confidence: MEDIUM — mendukung kisaran VO2max putri; norma `55.2 ± 2.6` yang sudah ada tetap dipertahankan sebagai default.)
- Studi profil fisiologis badminton elit: rata-rata tinggi pemain elite putri sekitar 170 cm (vs putra ~183 cm). (Confidence: MEDIUM — angka tinggi senior sedikit bervariasi antar-sumber dan level pemain.)
- Four-corner touch putri: belum ditemukan norma khusus putri yang tervalidasi. (Confidence: LOW — tetap pakai norma eksisting 30.84 dtk / range 29–32.68 dtk sebagai default yang bisa disesuaikan.)
- **Usulan norma putri (default awal, tunable di `variables.py`):** tinggi `mean 170, min 162, max 178` cm; vertical jump `mean 45, sd 4` cm; VO2max tetap `mean 55.2, sd 2.6`; agility four-corner touch tetap norma eksisting.

**Bug yang diketahui.**
- Evaluasi Latihan / Diskusi: `ms/frontend/src/components/Features.tsx` memanggil `useRecords("Evaluasi Latihan")`, sedangkan `RULES` di `ms/backend/records.py` hanya punya `"diskusi"` → 404.
- `ms/frontend/src/api.ts` `analyze` mengirim `{name, values}` saja; `sex` hilang sehingga `ml.norm_sex(None)` selalu `putra`.

**UI/UX saat ini.** Beranda/dashboard ada di `ms/frontend/src/App.tsx`; login hero di `components/Login.tsx`; komponen UI/animasi di `components/ui/` (`Aurora`, `SpecularButton`, `OptionWheel`, `CircularCarousel`, `auth-switch`); gaya global di `src/styles.css`. Navigasi menu utama memakai `WheelNav` dan kartu dashboard per role.

**Ideation beranda & menu utama (2026-12-26).** 7 ide terpilih dari `/ideate` — detail di `.planning/20261226-ideation-beranda-promo-slider.md`:
1. `PromoSlideshow` MODSPORTS di beranda (di atas Menu utama, CTA lewat `go()` yang ada, slide per peran)
2. `GlowSlider` scroll-snap ringan dengan glow token CSS `--glow-*` per peran + stage `position: sticky` (turun ke rail biasa di layar sempit; tanpa layer WebGL baru)
3. Manifest media bertipe (`src/media.ts`) + folder `public/media/modsports/` + fallback poster bermerek; pensiunkan `gallery.ts`/`ImageDeck.tsx` yang mati
4. Kontrol aksesibel & motion-safe (button asli, ARIA carousel, keyboard/swipe, autoplay manual-first, hook `usePrefersReducedMotion`)
5. Hero login `.wild-pill` menjadi permukaan promo + nav placeholder dibereskan (timeline WAAPI utuh)
6. Beranda/Menu utama responsif di semua device (urutan mobile, label select, container query, exclude print/read-only)
7. Token glow, DNA brand hero login, dan teks promo dwibahasa via `i18n.tsx`

Saran first cut: #1 + #2 + #3 + #4.

## Constraints

- **Tech stack**: tetap Flask (Python) + React 18 + TypeScript + Vite di `ms/`; ML memakai scikit-learn yang sudah ada — tidak menambah framework/stack baru.
- **Kompatibilitas database**: perubahan SQL harus bekerja di SQLite (default) dan PostgreSQL (opsional) — keduanya punya jalur berbeda di `ms/backend/db.py`.
- **Kompatibilitas perangkat**: semua tampilan dan komponen harus fleksibel/responsif di ponsel, tablet, dan desktop; hormati `prefers-reduced-motion` untuk animasi/efek.
- **Domain ML**: empat nama level tetap `Beginner`, `Intermediate`, `Advance`, `Elite`; representasi modular yang didukung menjadi `orig`, `m2`, `m3`, `m5`, `m7`; model klasifikasi multinomial logistic regression.
- **Norma penilaian**: angka norma (termasuk temuan putri) adalah default yang dapat disesuaikan di `ms/backend/variables.py`, bukan kebenaran mutlak — sumber riset dan confidence dicatat di `PROJECT.md`.
- **Keamanan**: pertahankan gate `@login_required` dan `RULES` role yang ada; jangan commit `.env`/rahasia; perbaikan bug tidak boleh melonggarkan kontrol akses.
- **Tanpa test suite**: belum ada test otomatis; verifikasi mengandalkan `npm run build` (tsc + vite) dan smoke-test manual.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Tetap mengembangkan aplikasi di `ms/` (Flask + React) | Pengguna menyatakan ini pengembangan & penyempurnaan dari yang sudah ada | — Pending |
| Tambah `m3` ke `REPS` di `ml.py` dan ke UI hasil | Permintaan pengguna: analisis bilangan modular 3 belum ada | — Pending |
| Gunakan Multinomial Logistic Regression untuk klasifikasi 4 kelas | Permintaan pengguna; model harus multinomial, bukan sekadar binary/OVA | — Pending |
| Perbaiki Diskusi dengan menyelaraskan kind frontend ke `"diskusi"` | Backend `RULES` sudah benar memiliki `"diskusi"`; frontend memakai kind salah | — Pending |
| Sertakan `sex` pada payload `/api/analyze` | Memperbaiki atlet putri yang dinilai dengan norma putra | — Pending |
| Tambah norma putri: tinggi 170 cm (162–178), vertical jump 45 ± 4 cm; VO2max tetap 55.2 ± 2.6; four-corner touch tetap eksisting | Berdasarkan Winata 2025, Tai 2022, dan studi profil elit; four-corner putri belum ada sumber tervalidasi | — Pending |
| Beranda memakai slider gambar sticky dengan efek glow; menu utama memakai slideshow promosi | Permintaan pengguna untuk memperkenalkan & mempromosikan MODSPORTS | — Pending |
| Semua komponen dibuat responsif/flex di semua device | Permintaan pengguna: UI/UX harus fit di setiap layar | — Pending |

---
*Last updated: 2026-12-26 after ideation + PROJECT.md confirmation*
