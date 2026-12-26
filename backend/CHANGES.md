# Revisi backend MODSPORTS

## Klasifikasi 4 level (ml.py, variables.py)
- Level: Beginner, Intermediate, Advance, Elite. Rekomendasi talenta: Advance & Elite.
- Standar elite ada di variables.py (field "norm"): tinggi 175-193 cm (rata-rata 182), four-corner touch
  29-32,68 dtk, vertical jump 59-71 cm (rata-rata 65,75), VO2max putra 63,2 +/- 3,7 dan putri 55,2 +/- 2,6.
- Sprint 20 m: belum ada norma, dinilai relatif terhadap kelompok (norma 30 m tidak dipakai).
- Variabel "Agility (shuttle)" diganti "Agility (four-corner touch)" agar sesuai norma.
- Skor variabel bernorma: tepat di rata-rata elite = 90; tiap 1 simpangan baku di bawahnya = -15.
  Ambang level (ml.py: THRESHOLDS): Elite >= 80, Advance >= 65, Intermediate >= 45. INI ASUMSI, sesuaikan.
- Jenis kelamin atlet ("sex": "putra"/"putri") dikirim di tiap baris /api/analyze (untuk norma VO2max).
- Respons /api/analyze: ditambah "scores" (skor 0-100 per variabel, untuk radar), "levels", "counts".
  DIHAPUS: "condition" (Real vs Modular) dan "cluster" (K-Means).

## Prediksi (logreg.py, data_atlet.csv)
- 4 kelas, urutan mengikuti level. data_atlet.csv = DATA SINTETIS, ganti dengan data asli.

## Login (login_methods.py, db.py)
- OTP nomor telepon: POST /api/otp/request {phone}, POST /api/otp/verify {phone, code}.
- Login sosial: POST /api/oauth/google|facebook {token}. Instagram & Twitter/X -> 501 (butuh app terdaftar).
- Profil: GET/PUT /api/profile kini juga phone, birth (YYYY-MM-DD), sex (putra/putri).
- Variabel .env baru: lihat .env.example (SMS_WEBHOOK_URL, GOOGLE_CLIENT_ID, FACEBOOK_APP_ID, dst).

## Perbaikan
- records.py: rating club sebelumnya tidak bisa diakses siapa pun (({"ALL"}, ...) bukan role); sekarang ALL.
- report.py & templates/report.html: kolom "Prediksi" -> "Performa".
- Ditambah requirements.txt dan .gitignore.
