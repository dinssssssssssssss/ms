// Empat level klasifikasi atlet beserta warnanya (urut dari terendah ke tertinggi)
export const LEVELS = ["Beginner", "Intermediate", "Advance", "Elite"] as const;
export const LEVEL_COLOR: Record<string, string> = { Beginner: "#8a948d", Intermediate: "#3b7fe0", Advance: "#1c9a70", Elite: "#d9a21b" };
export const levelColor = (level: string) => LEVEL_COLOR[level] ?? "#8a948d";
