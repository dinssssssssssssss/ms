import type { Profile, Rec, Result, Role, Row, Session, Shared, Variable } from "./types";

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (res.status === 401 && token) { localStorage.clear(); location.reload(); } // sesi habis
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan");
  return data as T;
}

export interface UserRow { username: string; role: Role; name: string }

export const api = {
  variables: () => call<Variable[]>("/variables"),
  login: (u: string, p: string) => call<Session>("/login", "POST", { username: u, password: p }),
  changePassword: (password: string) => call<{ ok: boolean; isFirstLogin: boolean }>("/change-password", "POST", { password }),
  forgotPassword: (email: string) => call<{ ok: boolean; message: string }>("/forgot-password", "POST", { email }),
  resetPassword: (token: string, password: string) => call<{ ok: boolean }>("/reset-password", "POST", { token, password }),
  otpRequest: (phone: string) => call<{ ok: boolean; message: string; expiresIn: number; devCode?: string }>("/otp/request", "POST", { phone }),
  otpVerify: (phone: string, code: string) => call<Session>("/otp/verify", "POST", { phone, code }),
  oauth: (provider: string, token: string) => call<Session>("/oauth/" + provider, "POST", { token }),
  profile: () => call<Profile>("/profile"),
  updateProfile: (profile: Profile) => call<Profile>("/profile", "PUT", profile),
  users: () => call<UserRow[]>("/users"),
  addUser: (b: object) => call("/users", "POST", b),
  delUser: (u: string) => call("/users/" + u, "DELETE"),
  athletes: () => call<{ username: string; name: string }[]>("/athletes"),
  recs: (kind: string) => call<Rec[]>("/records/" + kind),
  addRec: (kind: string, b: object) => call("/records/" + kind, "POST", b),
  delRec: (kind: string, id: number) => call("/records/" + kind + "/" + id, "DELETE"),
  analyze: (rows: Row[]) => call<Result>("/analyze", "POST", { rows: rows.map((r) => ({ name: r.name, values: r.v })) }),
  share: (payload: Shared) => call<{ id: string }>("/share", "POST", payload),
  pdf: async (payload: object) => {
    const token = localStorage.getItem("token");
    const res = await fetch("/api/reports/pdf", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(payload) });
    if (!res.ok) throw new Error("Gagal membuat PDF.");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: "laporan-modsport.pdf" }).click();
    URL.revokeObjectURL(url);
  },
  shared: (id: string) => call<Shared>("/share/" + id),
};
