import { useEffect, useMemo, useState } from "react";
import type { ChartConfiguration } from "chart.js";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, UsersRound } from "lucide-react";
import { api } from "../api";
import type { UserRow } from "../api";
import { useRecords } from "../useRecords";
import { levelColor } from "../levels";
import type { Bio, Rec, Result, Role, Variable } from "../types";
import Btn from "./Btn";
import ChartCanvas from "./ChartCanvas";
import RecordPanel from "./RecordPanel";
import type { Field } from "./RecordPanel";

interface P { me: string; role: Role }
const isStaff = (r: Role) => r !== "atlet";
const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");
const COLORS = ["#4fc3a1", "#4b8bf5", "#f0b04f", "#e26d5c"];
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

function Simple({ kind, title, eyebrow, fields, canWrite, me, role }: { kind: string; title: string; eyebrow: string; fields: Field[]; canWrite: boolean } & P) {
  const rec = useRecords(kind);
  return <RecordPanel title={title} eyebrow={eyebrow} fields={fields} rec={rec} canWrite={canWrite} me={me} role={role} />;
}


export const Jadwal = ({ me, role }: P) => (
  <Simple kind="jadwal" eyebrow="Atlet · Pelatih" title="Jadwal Latihan" canWrite={isStaff(role)} me={me} role={role}
    fields={[{ key: "hari", label: "Hari", type: "select", options: HARI }, { key: "jam", label: "Jam", type: "time" }, { key: "lokasi", label: "Lokasi" }, { key: "materi", label: "Materi latihan" }]} />
);
export const Absensi = ({ me, role }: P) => (
  <Simple kind="absensi" eyebrow="Kehadiran" title={isStaff(role) ? "Rekap Absensi" : "Absensi Saya"} canWrite me={me} role={role}
    fields={[{ key: "tanggal", label: "Tanggal", type: "date" }, { key: "status", label: "Status", type: "select", options: ["Hadir", "Izin", "Sakit", "Alpa"] }, { key: "ket", label: "Keterangan", optional: true }]} />
);
export const Evaluasi = ({ me, role }: P) => (
  <Simple kind="Evaluasi Latihan" eyebrow="Komunitas" title="Evaluasi latihan" canWrite me={me} role={role}
    fields={[{ key: "judul", label: "Judul" }, { key: "pesan", label: "Pesan", type: "textarea" }]} />
);


export function Catatan({ me, role }: P) {
  const [ath, setAth] = useState<string[]>([]);
  const rec = useRecords("catatan");
  useEffect(() => { if (isStaff(role)) api.athletes().then((a) => setAth(a.map((x) => x.username))).catch(() => {}); }, [role]);
  return (
    <RecordPanel title="Evaluasi Latihan" eyebrow="Pelatih" rec={rec} canWrite={isStaff(role)} me={me} role={role}
      fields={[{ key: "atlet", label: "Atlet", type: "select", options: ath }, { key: "tanggal", label: "Tanggal", type: "date" },
        { key: "rpe", label: "Beban latihan (Repetisi)", type: "number", optional: true }, { key: "catatan", label: "Catatan latihan", type: "textarea" }]} />
  );
}


const FASE: Record<string, string> = { "Persiapan Umum": "#4fc3a1", "Persiapan Khusus": "#4b8bf5", "Pra-Kompetisi": "#f0b04f", Kompetisi: "#e26d5c", Transisi: "#9aa89e" };

function Gantt({ rows }: { rows: Rec[] }) {
  const rs = rows.filter((r) => r.mulai && r.selesai).sort((a, b) => String(a.mulai).localeCompare(String(b.mulai)));
  if (!rs.length) return null;
  const ts = (d: unknown) => +new Date(String(d));
  const t0 = Math.min(...rs.map((r) => ts(r.mulai)));
  const t1 = Math.max(...rs.map((r) => ts(r.selesai)));
  const span = Math.max(t1 - t0, 864e5);
  const pos = (t: number) => ((t - t0) / span) * 100;
  const ticks: number[] = [];
  const d = new Date(t0); d.setDate(1);
  while (+d <= t1 && ticks.length < 18) { if (+d >= t0) ticks.push(+d); d.setMonth(d.getMonth() + 1); }
  return (
    <div className="ganti">
      <div className="gantt-axis">{ticks.map((t) => <span key={t} style={{ left: `${pos(t)}%` }}>{new Date(t).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}</span>)}</div>
      {rs.map((r) => (
        <div className="gantt-row" key={r.id}><div className="gantt-track">
          <i title={`${r.fase}: ${r.mulai} → ${r.selesai}\n${r.fokus ?? ""}`}
            style={{ left: `${pos(ts(r.mulai))}%`, width: `${Math.max(pos(ts(r.selesai)) - pos(ts(r.mulai)), 3)}%`, background: FASE[String(r.fase)] ?? "#888", opacity: 0.55 + Number(r.intensitas || 5) / 25 }}>
            {String(r.fase)}{r.fokus ? ` · ${r.fokus}` : ""}
          </i></div></div>
      ))}
      <div className="legend">{Object.entries(FASE).map(([k, c]) => <span key={k} style={{ "--c": c } as React.CSSProperties}>{k}</span>)}</div>
    </div>
  );
}

export function Periodesasi({ me, role }: P) {
  const rec = useRecords("periode");
  return (
    <>
      <div className="glass"><span className="eyebrow">Pelatih · Atlet</span><h2>Visual Periodesasi Latihan</h2>
        <Gantt rows={rec.rows} />{!rec.rows.length && <p className="mut">Belum ada fase. Pelatih dapat menambahkan di bawah.</p>}
        <p className="mut">Makin pekat warna bar = makin tinggi intensitas.</p></div>
      <RecordPanel title="Atur Fase Periodesasi" rec={rec} canWrite={isStaff(role)} me={me} role={role}
        fields={[{ key: "fase", label: "Fase", type: "select", options: Object.keys(FASE) }, { key: "mulai", label: "Mulai", type: "date" }, { key: "selesai", label: "Selesai", type: "date" },
          { key: "fokus", label: "Fokus latihan", optional: true }, { key: "intensitas", label: "Intensitas (1-10)", type: "number", optional: true }]} />
    </>
  );
}

/* ---------- PELATIH: perbandingan atlet (radar tumpuk) ---------- */
export function Compare({ R, V, bio = [] }: { R: Result | null; V: Variable[]; bio?: Bio[] }) {
  const [sel, setSel] = useState<number[]>([]);
  const [club, setClub] = useState("Semua klub");
  const clubs = useMemo(
    () => [...new Set(bio.map((item) => item.club.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "id")),
    [bio],
  );
  const visibleAthletes = useMemo(
    () => (R?.athletes ?? []).map((athlete, index) => ({ athlete, index, club: bio[index]?.club.trim() || "" }))
      .filter((item) => club === "Semua klub" || (club === "Tanpa klub" ? !item.club : item.club === club)),
    [R, bio, club],
  );
  const wheel = useMemo(() => {
    // Lingkaran terdalam = Elite, terluar = Beginner
    const order = ["Elite", "Advance", "Intermediate", "Beginner"];
    const radiusOf = (level: string) => 88 + Math.max(order.indexOf(level), 0) * 68;
    const half = radiusOf("Beginner") + 70;
    const items: { index: number; left: number; top: number; athlete: typeof visibleAthletes[number]["athlete"]; club: string }[] = [];
    order.forEach((level, ringIndex) => {
      const group = visibleAthletes.filter((item) => item.athlete.label === level);
      const capacity = Math.max(4, Math.floor((2 * Math.PI * radiusOf(level)) / 130));
      group.forEach((entry, position) => {
        const angle = -Math.PI / 2 + 0.55 + (2 * Math.PI * position) / group.length + ringIndex * 0.4;
        const radius = radiusOf(level) + (group.length > capacity ? (position % 2 ? 20 : -20) : 0);
        items.push({ index: entry.index, athlete: entry.athlete, club: entry.club, left: half + Math.cos(angle) * radius, top: half + Math.sin(angle) * radius });
      });
    });
    const rings = order.map((level) => ({ level, radius: radiusOf(level), count: visibleAthletes.filter((item) => item.athlete.label === level).length }));
    return { items, size: half * 2, half, rings };
  }, [visibleAthletes]);
  const selectionKey = sel.join("-");
  const cfg = useMemo<ChartConfiguration | null>(() => (R && sel.length ? {
    type: "radar",
    data: { labels: V.map((v) => v.k.split(" (")[0]), datasets: sel.map((i, n) => ({
      label: R.athletes[i].name, data: V.map((v, j) => R.athletes[i].scores[j]),
      borderColor: COLORS[n], backgroundColor: COLORS[n] + "33", borderWidth: 2, pointBackgroundColor: COLORS[n] })) },
    options: { responsive: true, maintainAspectRatio: false, scales: { r: { min: 0, max: 100, ticks: { display: false, stepSize: 25 } } } },
  } : null), [R, V, sel]);

  if (!R) return <div className="glass"><h2>Bandingkan Atlet</h2><p className="mut">Proses data atlet dulu di menu Input Data.</p></div>;
  const toggle = (i: number) => setSel((current) => current.includes(i)
    ? current.filter((x) => x !== i)
    : current.length < 4 ? [...current, i] : current);
  const sc = (i: number, j: number) => R.athletes[i].scores[j];
  return (
    <div className="glass compare-page">
      <header className="compare-header">
        <div className="compare-sidebar-heading">
          <span className="compare-sidebar-icon"><UsersRound size={17} /></span>
          <div><span className="eyebrow">Pelatih</span><h2>Perbandingan Atlet</h2></div>
        </div>
        <div className="compare-club-filter">
        <label className="compare-club-label" htmlFor="compare-club">Klub atlet</label>
        <select id="compare-club" className="compare-club-select" value={club} onChange={(event) => {
          setClub(event.target.value);
          setSel([]);
        }}>
          <option>Semua klub</option>
          {clubs.map((name) => <option key={name}>{name}</option>)}
          <option>Tanpa klub</option>
        </select>
        </div>
      </header>
      <div className="compare-showcase">
        <section className="compare-wheel-panel" aria-label="Pilih atlet untuk dibandingkan">
          <p className="compare-sidebar-hint">Pilih hingga 4 atlet. Lingkaran terluar = Beginner, terdalam = Elite.</p>
          <div className="compare-wheel-scroll">
            <div className="compare-wheel" style={{ width: wheel.size, height: wheel.size }}>
              {wheel.rings.map((ring) => (
                <span key={ring.level} className="cw-ring" style={{ width: ring.radius * 2, height: ring.radius * 2, left: wheel.half - ring.radius, top: wheel.half - ring.radius, "--ring": levelColor(ring.level) } as React.CSSProperties}>
                  <em>{ring.level} · {ring.count}</em>
                </span>
              ))}
              <div className="compare-wheel-center">
                <UsersRound size={22} />
                <b>{sel.length}<small>/4</small></b>
                <span>atlet dipilih</span>
              </div>
              {wheel.items.map(({ athlete, index, club: athleteClub, left, top }) => (
            <motion.button
              key={`${index}-${athlete.name}`}
              type="button"
              className={`compare-radial-item ${sel.includes(index) ? "on" : ""}`}
              style={{ left, top, "--athlete-color": COLORS[sel.includes(index) ? sel.indexOf(index) : index % COLORS.length] } as React.CSSProperties}
              onClick={() => toggle(index)}
              aria-pressed={sel.includes(index)}
              title={`${athlete.name}${athleteClub ? ` · ${athleteClub}` : ""}`}
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.96 }}
            >
              <span className="compare-radial-dot">{athlete.name.trim().charAt(0).toUpperCase()}</span>
              <span className="compare-radial-name">{athlete.name}</span>
              <span className="compare-radial-club">{athleteClub || "Tanpa klub"}</span>
              {sel.includes(index) && <span className="compare-radial-number">{sel.indexOf(index) + 1}</span>}
            </motion.button>
          ))}
              {!visibleAthletes.length && <p className="mut compare-wheel-empty">Tidak ada atlet di klub ini.</p>}
            </div>
          </div>
        </section>
        <section className="compare-radar-panel">
          <h3>Radar Perbandingan</h3>
          <p className="mut">Profil kemampuan atlet pada setiap variabel.</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selectionKey || "empty"}
              className="compare-animated-content"
              initial={{ opacity: 0, filter: "blur(8px)", scale: 0.98 }}
              animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
              exit={{ opacity: 0, filter: "blur(8px)", scale: 0.98 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              {cfg ? <ChartCanvas config={cfg} /> : <p className="mut compare-empty">Pilih 2–4 atlet dari lingkaran untuk melihat radar.</p>}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
      {cfg && <section className="compare-score-panel">
        <h3>Rincian Skor</h3>
        <div className="scroll"><table>
          <thead><tr><th>Variabel</th>{sel.map((i) => <th key={i}>{R.athletes[i].name}</th>)}</tr></thead>
          <tbody>{V.map((v, j) => { const best = Math.max(...sel.map((i) => sc(i, j))); return (
            <tr key={v.k}><td>{v.k}</td>{sel.map((i) => <td key={i} className={sc(i, j) === best && sel.length > 1 ? "topv" : ""}>{sc(i, j)}</td>)}</tr>); })}
            <tr><td><b>Skor total</b></td>{sel.map((i) => <td key={i}><b>{R.athletes[i].score}%</b></td>)}</tr></tbody>
        </table></div>
      </section>}
    </div>
  );
}

/* ---------- ADMIN ---------- */
export function Keuangan({ me, role }: P) {
  const rec = useRecords("kas");
  const sum = (t: string) => rec.rows.filter((r) => r.tipe === t).reduce((s, r) => s + Number(r.jumlah), 0);
  const inc = sum("Pemasukan"), out = sum("Pengeluaran");
  const cfg = useMemo(() => {
    const m: Record<string, [number, number]> = {};
    rec.rows.forEach((r) => { const k = String(r.tanggal).slice(0, 7); if (!m[k]) m[k] = [0, 0]; m[k][r.tipe === "Pemasukan" ? 0 : 1] += Number(r.jumlah); });
    const ks = Object.keys(m).sort(); let run = 0;
    return { type: "bar", data: { labels: ks, datasets: [
      { label: "Pemasukan", data: ks.map((k) => m[k][0]), backgroundColor: "#4fc3a1", borderRadius: 6 },
      { label: "Pengeluaran", data: ks.map((k) => m[k][1]), backgroundColor: "#e26d5c", borderRadius: 6 },
      { type: "line", label: "Saldo kumulatif", data: ks.map((k) => (run += m[k][0] - m[k][1])), borderColor: "#17241d", tension: 0.3 }] },
      options: { responsive: true, maintainAspectRatio: false } } as unknown as ChartConfiguration;
  }, [rec.rows]);
  return (
    <>
      <div className="glass"><span className="eyebrow">Admin</span><h2>Dashboard Keuangan</h2>
        <div className="tiles"><div className="tile"><small>Pemasukan</small><b>{rupiah(inc)}</b></div><div className="tile"><small>Pengeluaran</small><b>{rupiah(out)}</b></div><div className="tile"><small>Saldo</small><b style={{ color: inc - out < 0 ? "#c2410c" : "#1c7a58" }}>{rupiah(inc - out)}</b></div></div>
        {rec.rows.length > 0 && <ChartCanvas config={cfg} />}
      </div>
      <RecordPanel title="Detail Cashflow" rec={rec} canWrite me={me} role={role}
        fields={[{ key: "tanggal", label: "Tanggal", type: "date" }, { key: "tipe", label: "Tipe", type: "select", options: ["Pemasukan", "Pengeluaran"] },
          { key: "kategori", label: "Kategori" }, { key: "jumlah", label: "Jumlah (Rp)", type: "number" }, { key: "ket", label: "Keterangan", optional: true }]} />
    </>
  );
}

export function ClubRating({ me, role }: P) {
  const rec = useRecords("club");
  const cfg = useMemo<ChartConfiguration>(() => {
    const m: Record<string, number[]> = {};
    rec.rows.forEach((r) => { (m[String(r.club)] ||= []).push(Number(r.rating)); });
    const rows = Object.entries(m).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length] as const).sort((a, b) => b[1] - a[1]);
    return { type: "bar", data: { labels: rows.map((r) => r[0]), datasets: [{ label: "Rating rata-rata", data: rows.map((r) => +r[1].toFixed(2)), backgroundColor: "#4b8bf5", borderRadius: 6 }] },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, scales: { x: { min: 0, max: 5 } }, plugins: { legend: { display: false } } } };
  }, [rec.rows]);
  return (
    <>
      <div className="glass"><span className="eyebrow">Admin</span><h2>Rating Club</h2>{rec.rows.length > 0 ? <ChartCanvas config={cfg} /> : <p className="mut">Belum ada penilaian.</p>}</div>
      <RecordPanel title="Input Penilaian Club" rec={rec} canWrite me={me} role={role}
        fields={[{ key: "club", label: "Nama club" }, { key: "rating", label: "Rating (1-5)", type: "number" }, { key: "periode", label: "Periode", optional: true }, { key: "catatan", label: "Catatan", optional: true }]} />
    </>
  );
}

export function Users({ me }: { me: string }) {
  const [list, setList] = useState<UserRow[]>([]);
  const [f, setF] = useState({ username: "", password: "", name: "", role: "atlet" });
  const [err, setErr] = useState("");
  const load = () => api.users().then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const add = async () => { try { await api.addUser(f); setF({ ...f, username: "", password: "", name: "" }); setErr(""); load(); } catch (e) { setErr((e as Error).message); } };
  return (
    <div className="glass">
      <span className="eyebrow">Admin</span><h2>Manajemen User</h2>
      <div className="rform">
        <label>Username<input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
        <label>Password<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label>Nama lengkap<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Role<select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option>atlet</option><option>pelatih</option><option>admin</option></select></label>
        <Btn icon={Plus} title="Tambah User" onClick={add} />
      </div>
      {err && <div className="msg">{err}</div>}
      <div className="scroll"><table>
        <thead><tr><th>Username</th><th>Nama</th><th>Role</th><th /></tr></thead>
        <tbody>{list.map((u) => (<tr key={u.username}><td>{u.username}</td><td>{u.name}</td><td>{u.role}</td>
          <td>{u.username !== me && <button className="icon" onClick={async () => { await api.delUser(u.username); load(); }}><Trash2 size={16} /></button>}</td></tr>))}</tbody>
      </table></div>
    </div>
  );
}
