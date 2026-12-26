import type { Result, Variable } from "./types";

// Nilai 0-100 per variabel (variabel "makin kecil makin baik" dibalik)
export const norm = (v: Variable, e: Result["eda"][number], x: number) => {
  const n = e.max === e.min ? 0.5 : (x - e.min) / (e.max - e.min);
  return Math.round((v.dir > 0 ? n : 1 - n) * 100);
};

// Rata-rata skor kelompok untuk satu variabel (garis pembanding di radar)
export const avgScore = (R: Result, j: number) => R.athletes.reduce((s, a) => s + a.scores[j], 0) / Math.max(R.athletes.length, 1);
