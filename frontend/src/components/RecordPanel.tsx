import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Records } from "../useRecords";
import type { Role } from "../types";
import Btn from "./Btn";

export interface Field { key: string; label: string; type?: "text" | "number" | "date" | "time" | "select" | "textarea"; options?: string[]; optional?: boolean }
interface Props { title: string; eyebrow?: string; fields: Field[]; rec: Records; canWrite: boolean; me: string; role: Role }


export default function RecordPanel({ title, eyebrow, fields, rec, canWrite, me, role }: Props) {
  const [f, setF] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const val = (x: Field) => f[x.key] ?? (x.type === "select" ? x.options?.[0] ?? "" : "");
  const set = (k: string, v: string) => setF({ ...f, [k]: v });

  const submit = async () => {
    try {
      const body: Record<string, string | number> = {};
      for (const x of fields) {
        const v = val(x);
        if (!v && !x.optional) throw new Error(`${x.label} wajib diisi`);
        body[x.key] = x.type === "number" && v ? Number(v) : v;
      }
      await rec.add(body); setF({}); setErr("");
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div className="glass">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2>
      {canWrite && (
        <div className="rform">
          {fields.map((x) => (
            <label key={x.key}>{x.label}
              {x.type === "select"
                ? <select value={val(x)} onChange={(e) => set(x.key, e.target.value)}>{(x.options ?? []).map((o) => <option key={o}>{o}</option>)}</select>
                : x.type === "textarea"
                ? <textarea value={val(x)} onChange={(e) => set(x.key, e.target.value)} />
                : <input type={x.type ?? "text"} value={val(x)} onChange={(e) => set(x.key, e.target.value)} />}
            </label>
          ))}
          <Btn icon={Plus} title="Simpan" onClick={submit} />
        </div>
      )}
      {(err || rec.err) && <div className="msg">{err || rec.err}</div>}
      <div className="scroll"><table>
        <thead><tr><th>Waktu</th><th>Oleh</th>{fields.map((x) => <th key={x.key}>{x.label}</th>)}<th /></tr></thead>
        <tbody>{rec.rows.map((r) => (
          <tr key={r.id}><td>{r.created}</td><td>{r.author}</td>
            {fields.map((x) => <td key={x.key} className={x.type === "textarea" ? "wrap" : ""}>{String(r[x.key] ?? "")}</td>)}
            <td>{canWrite && (role === "admin" || r.author === me) && <button className="icon" onClick={() => rec.remove(r.id)}><Trash2 size={16} /></button>}</td></tr>
        ))}</tbody>
      </table></div>
      {!rec.rows.length && <p className="mut">Belum ada data.</p>}
    </div>
  );
}
