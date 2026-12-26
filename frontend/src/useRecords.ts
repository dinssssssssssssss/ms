import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { Rec } from "./types";

// Ambil & ubah data per jenis (jadwal, absensi, kas, dst) dari backend
export function useRecords(kind: string) {
  const [rows, setRows] = useState<Rec[]>([]);
  const [err, setErr] = useState("");
  const reload = useCallback(() => api.recs(kind).then((r) => { setRows(r); setErr(""); }).catch((e) => setErr(e.message)), [kind]);
  useEffect(() => { reload(); }, [reload]);
  return {
    rows, err, reload,
    add: async (b: object) => { await api.addRec(kind, b); await reload(); },
    remove: async (id: number) => { await api.delRec(kind, id); await reload(); },
  };
}
export type Records = ReturnType<typeof useRecords>;
