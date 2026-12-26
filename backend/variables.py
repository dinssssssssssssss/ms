# Variabel tes sesuai tabel CATEGORY BASE.
# dir  : 1 = makin besar makin baik, -1 = makin kecil makin baik
# sc   : faktor skala sebelum pembulatan (untuk operasi modulo)
# r    : [terburuk, terbaik], hanya dipakai untuk data contoh
# w    : bobot dalam skor gabungan (default 1)
# norm : standar atlet ELITE (acuan klasifikasi). None = belum ada norma -> dinilai relatif terhadap kelompok.
#        mean + (min,max) -> simpangan baku diperkirakan (max-min)/3 ;  atau mean + sd bila tersedia.
#        Bisa dibedakan per jenis kelamin: {"putra": {...}, "putri": {...}}
VARIABLES = [
    {"k": "Antropometri (tinggi)", "u": "cm", "dir": 1, "kind": "measure", "sc": 1, "r": [155, 190], "w": 0.5,
     "norm": {"mean": 182, "min": 175, "max": 193}},  # elite tunggal putra Tiongkok, Ye et al.
    {"k": "Speed (sprint 20m)", "u": "detik", "dir": -1, "kind": "sprint", "sc": 10, "r": [4.2, 3.3],
     "norm": None},  # belum ditemukan norma sepadan; jangan memakai norma 30 m sebagai batas 20 m
    {"k": "Agility (four-corner touch)", "u": "detik", "dir": -1, "kind": "shuffle", "sc": 10, "r": [42, 29],
     "norm": {"mean": 30.84, "min": 29, "max": 32.68}},  # four-corner touch drill, bukan sembarang shuttle run
    {"k": "Power (vertical jump)", "u": "cm", "dir": 1, "kind": "jump", "sc": 1, "r": [35, 70],
     "norm": {"mean": 65.75, "min": 59, "max": 71}},  # elite tunggal putra Tiongkok
    {"k": "Endurance (VO2max)", "u": "ml/kg/mnt", "dir": 1, "kind": "endure", "sc": 1, "r": [38, 65],
     "norm": {"putra": {"mean": 63.2, "sd": 3.7}, "putri": {"mean": 55.2, "sd": 2.6}}},  # senior tim nasional Ceko
    {"k": "Reaction time", "u": "ms", "dir": -1, "kind": "react", "sc": 1, "r": [320, 210], "norm": None},
    {"k": "Serve accuracy", "u": "%", "dir": 1, "kind": "serve", "sc": 1, "r": [50, 90], "norm": None},
    {"k": "Return accuracy", "u": "%", "dir": 1, "kind": "return", "sc": 1, "r": [45, 88], "norm": None},
    {"k": "Rally", "u": "x", "dir": 1, "kind": "rally", "sc": 1, "r": [6, 22], "norm": None},
    {"k": "Attack", "u": "%", "dir": 1, "kind": "smash", "sc": 1, "r": [40, 80], "norm": None},
    {"k": "Defense", "u": "%", "dir": 1, "kind": "defend", "sc": 1, "r": [40, 80], "norm": None},
    {"k": "Match result", "u": "% menang", "dir": 1, "kind": "cheer", "sc": 1, "r": [20, 85], "norm": None},
    {"k": "Unforced error", "u": "x", "dir": -1, "kind": "error", "sc": 1, "r": [18, 5], "norm": None},
]
