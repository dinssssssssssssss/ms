# Ekosistem Talent Scouting Badminton Kota Semarang (berbasis bilangan modular)

## Struktur
- backend/  : Flask API (login & role, data per fitur, share) + ML scikit-learn (ml.py = representasi real & mod 2/5/7)
- frontend/ : React + TSX (hasil build sudah ada di frontend/dist)

## Menjalankan (Mac / Linux)
    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    python app.py
Buka http://localhost:5001

Login awal: admin / admin123  -> buat user pelatih & atlet di menu "Manajemen User", lalu
buat admin baru dan hapus admin awal. Ganti kunci sesi dengan: export SECRET_KEY="isi-rahasia"
(opsional: export ADMIN_PASSWORD="..." sebelum pertama kali menjalankan).

Panel Logistic Regression (terminal ke-2):  uvicorn logreg:app --port 8000

## Hak akses
- Admin   : semua menu pelatih + Manajemen User, Keuangan (cashflow), Rating Club
- Pelatih : Input data, Hasil & Profiling (spiderweb), Bandingkan Atlet, Analisis ML/Regresi,
            Periodesasi, Catatan Latihan, Jadwal, Absensi (rekap), Diskusi, Print/Download/Share
- Atlet   : Jadwal, Absensi (isi sendiri), Catatan Latihan (miliknya), Periodesasi, Diskusi

## Berbagi laporan
Tombol **Share** membuat link laporan baca-saja melalui backend. Pilih WhatsApp, X, Facebook,
Telegram, LinkedIn, atau email untuk membuka share intent masing-masing. Instagram dan TikTok
tidak menyediakan intent web umum untuk membagikan URL; aplikasi menyalin link dan membuka
platform supaya link dapat ditempel manual. Ini bukan publikasi langsung melalui API OAuth.

## Profil pengguna
Buka **Menu → Edit profil** untuk mengubah nama dan club, mengunggah foto (PNG/JPEG/WebP),
atau memilih avatar acak. Foto dioptimalkan di browser dan disimpan pada database aplikasi.
Avatar acak memakai API publik DiceBear dengan seed acak; Meta/Instagram tidak menyediakan
API publik untuk membuat avatar acak.

## Menambah fitur data baru
Backend: tambah satu baris di RULES (backend/records.py). Frontend: tambah komponen
dengan <RecordPanel> (frontend/src/components/Features.tsx) dan satu ikon di dock (App.tsx).

## Mengedit frontend (butuh Node.js)
    cd frontend && npm install && npm run build
