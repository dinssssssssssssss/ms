export type RepKey = "orig" | "m2" | "m5" | "m7";
export interface Variable { k: string; u: string; dir: number; sc: number; kind: string; r: [number, number] }
export interface Row { name: string; sex?: string; v: (number | null)[]; full?: string; birth?: string; club?: string; photo?: string }
export interface Bio { full: string; birth: string; club: string; photo: string }
export interface Athlete {
  name: string; sex?: string; score: number; label: string; scores: number[];
  reps: Record<RepKey, number[]>; logreg: Record<RepKey, string>;
  prediction: string; recommended: boolean; support: string;
}
export interface Result {
  athletes: Athlete[]; accuracy: Record<RepKey, number>; best: RepKey;
  eda: { name: string; mean: number; std: number; min: number; max: number }[];
  levels?: string[]; counts?: Record<string, number>;
}
export type Notes = Record<number, string>;
export interface Shared { result: Result; notes: Notes; bio?: Bio[] }

export type Role = "admin" | "pelatih" | "atlet";
export interface Session { token: string; user: string; role: Role; name: string; isFirstLogin?: boolean }
export interface Profile { name: string; club: string; photo: string; avatarSeed: string; phone?: string; birth?: string; sex?: string }
export type Rec = { id: number; author: string; created: string } & Record<string, string | number>;
