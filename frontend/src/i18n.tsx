import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

export type Lang = "id" | "en";

// Tambah/ubah teks di sini. Pakai t("key") di komponen.
const D: Record<Lang, Record<string, string>> = {
  id: {
    home: "Beranda", input: "Input Data", result: "hasil", ml: "Performa atlet", print: "Print", download: "Download CSV", share: "Share",
    hero_title: "Temukan atlet elite badminton Semarang", hero_sub: "Cari atlet badminton elite.",
    start: "Mulai Input Data", my_sched: "Lihat Jadwal Latihan", s_var: "Variabel tes", s_cat: "Kategori", s_rep: "Representasi",
    data_title: "Data Atlet & Variabel Tes", name: "Nama", bio_full: "Nama Lengkap", bio_birth: "Tanggal Lahir", bio_club: "Asal Club", photo: "Foto",
    add: "Tambah Atlet", demo: "Data Contoh", process: "Proses & Klasifikasi", profiling: "Performance Profiling", items: "Item Tes",
    avg: "Rata-rata", best: "Terbaik", bio: "Biodata", back: "Kembali", notes_ph: "Catatan singkat pelatih…",
    rp_no: "No. Laporan", rp_title: "Laporan Hasil Talent Scouting", rp_sub: "Performance profiling atlet badminton Kota Semarang berbasis Machine Learning",
    rp_profile: "Profil atlet", rp_score: "Skor performa", rp_radar: "Profil performa", rp_tests: "Hasil tes (nilai & skor 0–100)", rp_acc: "Gambaran data per representasi",
    rp_notes: "Catatan pelatih", rp_coach: "Pelatih", rp_coach_name: "Nama Pelatih", rp_photo: "FOTO ATLET", rp_footer: "Dicetak oleh Sistem Talent Scouting Badminton Kota Semarang",
    ml_acc: "Gambaran Data", ml_eda: "EDA & Preprocessing", ml_pred: "Klasifikasi Atlet",
  },
  en: {
    home: "Homepage", input: "Data Input", result: "Results & Profiling", ml: "Athlete performance", print: "Print", download: "Download", share: "Share",
    hero_title: "Search", hero_sub: "Search for elite badminton players.",
    start: "Start input data", my_sched: "View training schedule", s_var: "Test variables", s_cat: "Categories", s_rep: "Representations",
    data_title: "Data & Testing", name: "Name", bio_full: "Full Name", bio_birth: "Date of Birth", bio_club: "Club", photo: "Photo",
    add: "Add athlete", demo: "Example", process: "Classify", profiling: "Performance Profiling", items: "Test Items",
    avg: "Average", best: "Best", bio: "Biodata", back: "Back", notes_ph: "Short coach note…",
    rp_no: "Report No.", rp_title: "Talent Scouting Report", rp_sub: "Machine Learning based performance profiling of Semarang badminton athletes",
    rp_profile: "Athlete profile", rp_score: "Performance score", rp_radar: "Performance profile", rp_tests: "Test results (value & score 0–100)", rp_acc: "Data overview per representation",
    rp_notes: "Coach notes", rp_coach: "Coach", rp_coach_name: "Coach Name", rp_photo: "ATHLETE PHOTO", rp_footer: "Printed by the Semarang Badminton Talent Scouting System",
    ml_acc: "Data Overview", ml_eda: "EDA & Preprocessing", ml_pred: "Athlete Classification",
  },
};

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string }>({ lang: "id", setLang: () => {}, t: (k) => k });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>((localStorage.getItem("lang") as Lang) || "id");
  const setLang = (l: Lang) => { localStorage.setItem("lang", l); set(l); };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => D[lang][k] ?? k }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
