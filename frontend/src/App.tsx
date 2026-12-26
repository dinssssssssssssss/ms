import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { BarChart3, Brain, Cpu, Copy, FileUp, Plus, Printer, Share2, Sparkles, Home as HomeIcon, Table2, Trash2, TrendingUp, CalendarDays, CalendarRange, ClipboardCheck, GitCompare, LogOut, MessagesSquare, NotebookPen, Star, Users, Wallet, ShieldCheck } from "lucide-react";
import { api } from "./api";
import PrintReport from "./components/PrintReport";
import ProfileCarousel from "./components/ProfileCarousel";
import ProfileMenu from "./components/ProfileMenu";
import WheelNav from "./components/WheelNav";
import type { WheelEntry } from "./components/WheelNav";
import Aurora from "./components/ui/Aurora";
import Stickman from "./components/Stickman";
import { useLang } from "./i18n";
import Login from "./components/Login";
import { Absensi, Catatan, ClubRating, Compare, Evaluasi, Jadwal, Keuangan, Periodesasi, Users as UsersPanel } from "./components/Features";
import Btn from "./components/Btn";
import LogregPanel from "./components/LogregPanel";
import type { Bio, Notes, Profile, RepKey, Result, Row, Session, Variable } from "./types";

const REPS: [RepKey, string][] = [["orig", "baseline"], ["m2", "Mod 2"], ["m5", "Mod 5"], ["m7", "Mod 7"]];
type Tab = "home" | "in" | "out" | "ml" | "lr" | "periode" | "catatan" | "compare" | "jadwal" | "absensi" | "diskusi" | "users" | "kas" | "club";
type SocialTarget = "WhatsApp" | "X" | "Facebook" | "Telegram" | "LinkedIn" | "Email" | "Instagram" | "TikTok";
const SOCIAL_TARGETS: SocialTarget[] = ["WhatsApp", "X", "Facebook", "Telegram", "LinkedIn", "Email", "Instagram", "TikTok"];
const Badge = ({ l }: { l: string }) => <span className={`badge ${l.replace(" ", "")}`}>{l}</span>;

function socialShareUrl(target: SocialTarget, url: string): string {
  const text = "Hasil scouting badminton:";
  const params = new URLSearchParams();
  if (target === "WhatsApp") {
    params.set("text", `${text} ${url}`);
    return `https://wa.me/?${params}`;
  }
  if (target === "X") {
    params.set("text", text);
    params.set("url", url);
    return `https://twitter.com/intent/tweet?${params}`;
  }
  if (target === "Facebook") {
    params.set("u", url);
    return `https://www.facebook.com/sharer/sharer.php?${params}`;
  }
  if (target === "Telegram") {
    params.set("url", url);
    params.set("text", text);
    return `https://t.me/share/url?${params}`;
  }
  if (target === "LinkedIn") {
    params.set("url", url);
    return `https://www.linkedin.com/sharing/share-offsite/?${params}`;
  }
  if (target === "Email") {
    params.set("subject", "Hasil scouting badminton");
    params.set("body", `${text}\n${url}`);
    return `mailto:?${params}`;
  }
  return target === "Instagram" ? "https://www.instagram.com/" : "https://www.tiktok.com/";
}

function Table({ head, body }: { head: string[]; body: ReactNode[][] }) {
  return (
    <div className="scroll"><table>
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{body.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table></div>
  );
}

export default function App() {
    const [V, setV] = useState<Variable[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [R, setR] = useState<Result | null>(null);
  const [notes, setNotes] = useState<Notes>({});
  const [tab, setTab] = useState<Tab>("home");
  const [view, setView] = useState<RepKey | "prof" | "items">("prof");
  const [showBasis, setShowBasis] = useState(false);
  const [basis, setBasis] = useState(0);
  const [msg, setMsg] = useState("");
  const [ro, setRo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareBusy, setShareBusy] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const resetToken = new URLSearchParams(location.search).get("token") || "";
  const file = useRef<HTMLInputElement>(null);
  const { t, lang, setLang } = useLang();
  const [bio, setBio] = useState<Bio[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(() => { try { return JSON.parse(localStorage.getItem("session") || "null"); } catch { return null; } });
  const role = session?.role ?? "atlet";
  const me = session?.user ?? "";
  const staff = role !== "atlet";
  const roleTitle = role === "admin" ? "Administrator" : role === "pelatih" ? "Pelatih" : "Atlet";
  const logout = () => { localStorage.clear(); setSession(null); setProfile(null); setR(null); setTab("home"); };

  useEffect(() => {
    api.variables().then((v) => { setV(v); setRows([{ name: "", v: v.map(() => null) }]); });
    const s = new URLSearchParams(location.search).get("s");
    if (s) api.shared(s).then((d) => { setR(d.result); setNotes(d.notes); setBio(d.bio || []); setRo(true); setTab("out"); }).catch(() => setMsg("Link tidak valid."));
  }, []);

  useEffect(() => {
    if (session) api.profile().then(setProfile).catch((e) => setMsg((e as Error).message));
  }, [session]);

  const setCell = (i: number, j: number, val: string) =>
    setRows(rows.map((r, k) => k !== i ? r : j < 0 ? { ...r, name: val } : { ...r, v: r.v.map((x, m) => m === j ? (val === "" ? null : parseFloat(val)) : x) }));

  const setField = (i: number, k: "full" | "birth" | "club" | "photo", val: string) => setRows((rs) => rs.map((r, n) => (n === i ? { ...r, [k]: val } : r)));
  const setPhoto = (i: number, f?: File) => { if (!f) return; const fr = new FileReader(); fr.onload = () => setField(i, "photo", String(fr.result)); fr.readAsDataURL(f); };

  const demo = () => {
    let s = 11;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    setRows(["ugi", "laurent", "dimas", "shaquille", "saudale", "rangga", "arkan", "isan", "jaquuen", "Galih", "Intan", "Yoga"].map((name) => {
      const q = rnd();
      return { name, sex: Math.floor(q * 10) % 3 === 0 ? "putri" : "putra", full: `${name} Aditya Pratama`, birth: `${2005 + (q > 0.5 ? 1 : 0)}-0${1 + Math.floor(q * 8)}-1${Math.floor(q * 9)}`, club: ["PB Tugu Muda", "PB Smash Semarang", "PB Garuda Jateng"][Math.floor(q * 3)], v: V.map((v) => +(v.r[0] + (v.r[1] - v.r[0]) * q + (rnd() - 0.5) * Math.abs(v.r[1] - v.r[0]) * 0.25).toFixed(v.sc > 1 ? 1 : 0)) };
    }));
  };

  
  const upload = async (f: File) => {
    const n = V.length;
    const parsed = (await f.text()).trim().split(/\r?\n/).map((l) => l.split(/[;,]/).map((x) => x.trim()))
      .filter((c) => c.length > n && c.slice(1, n + 1).every((x) => x !== "" && !isNaN(+x)))
      .map((c) => ({ name: c[0], v: c.slice(1, n + 1).map(Number) }));
    if (!parsed.length) return setMsg(`CSV not valid: enter name + ${n} kolom angka.`);
    setRows(parsed); setMsg(`${parsed.length} atlet load.`);
  };

  const run = async () => {
    if (rows.some((r) => r.v.some((x) => x === null || isNaN(x as number)))) return setMsg("Masukan data dengan benar.");
    setBusy(true);
    try { setR(await api.analyze(rows)); setNotes({}); setBio(rows.map((r) => ({ full: r.full || r.name, birth: r.birth || "", club: r.club || "", photo: r.photo || "" }))); setMsg(""); setTab("out"); setView("prof"); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };

  const exportPdf = async () => {
    if (!R) return;
    try {
      await api.pdf({ nama_user: me, skor_ml: R.athletes.map((a) => a.score).join(", "), kesimpulan: R.athletes.map((a) => `${a.name}: ${a.prediction}`).join("; "), athletes: R.athletes });
    } catch (e) { setMsg((e as Error).message); }
  };

  const share = async () => {
    if (!R || shareBusy) return;
    setShareBusy(true);
    try {
      const { id } = await api.share({ result: R, notes, bio: bio.map((b) => ({ ...b, photo: "" })) });
      setShareUrl(`${location.origin}/?s=${encodeURIComponent(id)}`);
    } catch (e) { setMsg((e as Error).message); }
    finally { setShareBusy(false); }
  };

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMsg("Link berhasil disalin.");
    } catch {
      setMsg("Salin link.");
    }
  };

  const shareTo = (target: SocialTarget) => {
    if (target === "Instagram" || target === "TikTok") {
      void copyShareUrl();
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8) return setMsg("Password baru minimal 8 karakter.");
    setPasswordBusy(true);
    try {
      await api.changePassword(newPassword);
      if (session) {
        const updated = { ...session, isFirstLogin: false };
        localStorage.setItem("session", JSON.stringify(updated));
        setSession(updated);
        setNewPassword("");
        setMsg("Password sudah diganti.");
      }
    } catch (e) {
      setMsg((e as Error).message);
    }
    setPasswordBusy(false);
  };

  if (location.pathname === "/reset-password" && resetToken) return (
    <main className="wild-page">
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="reset-password-title">
        <h1 id="reset-password-title">Buat password baru</h1>
        <form onSubmit={async (event) => {
          event.preventDefault();
          if (resetPassword.length < 8) return setMsg("Password baru minimal 8 karakter.");
          setResetBusy(true);
          try {
            await api.resetPassword(resetToken, resetPassword);
            setMsg("Password berhasil diganti. Silakan login kembali.");
            history.replaceState({}, "", "/");
          } catch (e) {
            setMsg((e as Error).message);
          }
          setResetBusy(false);
        }}>
          <label htmlFor="reset-password">Password baru</label>
          <input id="reset-password" type="password" minLength={8} autoComplete="new-password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} required />
          {msg && <div className="msg" role="alert">{msg}</div>}
          <button type="submit" className="auth-submit" disabled={resetBusy}>{resetBusy ? "Menyimpan…" : "Ganti password"}</button>
        </form>
      </section>
    </main>
  );

    if (!session && !ro) return <Login onDone={setSession} />;

  if (session?.isFirstLogin) return (
    <main className="wild-page">
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="change-password-title">
        <h1 id="change-password-title">Ganti password pertama</h1>
        <p className="auth-copy">Anda harus mengganti password sebelum membuka dashboard.</p>
        <form onSubmit={changePassword}>
          <label htmlFor="new-password">Password baru</label>
          <input id="new-password" type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          {msg && <div className="msg" role="alert">{msg}</div>}
          <button type="submit" className="auth-submit" disabled={passwordBusy}>{passwordBusy ? "Menyimpan…" : "Ganti password"}</button>
        </form>
      </section>
    </main>
  );

  const needR = ["out", "ml", "compare"];
  const go = (id: Tab) => (needR.includes(id) && !R ? setMsg("ISI DATA.") : setTab(id));
  const T = (id: Tab, label: string, icon: typeof Table2) => ({ id, label, icon, onClick: () => go(id), active: tab === id });
  const saveProfile = async (next: Profile) => {
    const saved = await api.updateProfile(next);
    setProfile(saved);
    if (session) {
      const updated = { ...session, name: saved.name };
      localStorage.setItem("session", JSON.stringify(updated));
      setSession(updated);
    }
    setMsg("berhasil disimpan.");
  };
  const dashboardCards: { id: Tab; label: string; description: string; icon: typeof Table2 }[] = role === "atlet"
    ? [
      { id: "jadwal", label: "Jadwal", description: "Jadwal latihan.", icon: CalendarDays },
      { id: "absensi", label: "Absensi", description: "Kehadiran dan lihat riwayat absensi.", icon: ClipboardCheck,},
      { id: "catatan", label: "Catatan latihan", description: "Perkembangan latihan.", icon: NotebookPen },
      { id: "periode", label: "Periodesasi", description: "Lihat fase dan fokus latihan.", icon: CalendarRange },
      { id: "diskusi", label: "Diskusi", description: "Ikuti komunikasi bersama tim.", icon: MessagesSquare },
    ]
    : role === "admin"
    ? [
      { id: "users", label: "Manajemen user", description: "Kelola akun atlet, pelatih, dan admin.", icon: Users },
      { id: "kas", label: "Keuangan", description: "Pantau cashflow dan catat transaksi.", icon: Wallet },
      { id: "club", label: "Rating club", description: "Kelola dan tinjau penilaian club.", icon: Star },
      { id: "in", label: "Input data atlet", description: "Masukkan data untuk analisis scouting.", icon: Table2 },
      { id: "out", label: "Hasil analisis", description: "Buka profil dan hasil klasifikasi atlet.", icon: BarChart3 },
      { id: "compare", label: "Bandingkan atlet", description: "Bandingkan profil beberapa atlet.", icon: GitCompare },
      { id: "ml", label: "Performa atlet", description: "Tinjau gambaran data dan klasifikasi atlet.", icon: Brain },
      { id: "lr", label: "Prediksi", description: "Jalankan model prediksi level atlet.", icon: TrendingUp },
      { id: "jadwal", label: "Jadwal latihan", description: "Atur jadwal latihan tim.", icon: CalendarDays },
      { id: "absensi", label: "Absensi", description: "Lihat rekap kehadiran atlet.", icon: ClipboardCheck },
      { id: "periode", label: "Periodesasi", description: "Atur fase dan fokus latihan.", icon: CalendarRange },
      { id: "catatan", label: "Catatan latihan", description: "Kelola catatan perkembangan atlet.", icon: NotebookPen },
      { id: "diskusi", label: "Diskusi", description: "Ikuti komunikasi bersama tim.", icon: MessagesSquare },
    ]
    : [
      { id: "in", label: "Input data atlet", description: "Masukkan data atlet untuk dianalisis.", icon: Table2 },
      { id: "out", label: "Hasil analisis", description: "Lihat profil dan hasil klasifikasi atlet.", icon: BarChart3 },
      { id: "compare", label: "Bandingkan atlet", description: "Bandingkan profil beberapa atlet.", icon: GitCompare },
      { id: "ml", label: "Performa atlet", description: "Tinjau gambaran data dan klasifikasi atlet.", icon: Brain },
      { id: "lr", label: "Prediksi", description: "Jalankan model prediksi level atlet.", icon: TrendingUp },
      { id: "periode", label: "Periodesasi", description: "Atur fase dan fokus latihan.", icon: CalendarRange },
      { id: "catatan", label: "Catatan latihan", description: "Kelola catatan perkembangan atlet.", icon: NotebookPen },
      { id: "jadwal", label: "Jadwal latihan", description: "Atur jadwal latihan tim.", icon: CalendarDays },
      { id: "absensi", label: "Absensi", description: "Lihat rekap kehadiran atlet.", icon: ClipboardCheck },
      { id: "diskusi", label: "Diskusi", description: "Ikuti komunikasi bersama tim.", icon: MessagesSquare },
    ];
  const entry = (id: string, label: string, action = false): WheelEntry => ({ id, label, action });
  const wheelItems: WheelEntry[] = [
    entry("home", "beranda"),
    ...(role === "atlet"
      ? [entry("jadwal", "jadwal latihan"), entry("absensi", "absensi"), entry("catatan", "catatan latihan"), entry("periode", "periodesasi latihan"), entry("diskusi", "diskusi")]
      : [entry("in", "input data"), entry("out", "hasil"), entry("compare", "perbandingan atlet"), entry("ml", "performa atlet"), entry("lr", "prediksi"),
         entry("periode", "periodesasi latihan"), entry("catatan", "catatan latihan"), entry("jadwal", "jadwal latihan"), entry("absensi", "absensi"), entry("diskusi", "diskusi"),
         ...(role === "admin" ? [entry("users", "manajemen user"), entry("kas", "keuangan"), entry("club", "rating club")] : []),
         entry("print", "print", true), entry("share", "share", true)]),
  ];
  const wheelAction = (id: string) => { if (id === "print") { if (R) void exportPdf(); else setMsg("Proses data dulu."); } else void share(); };

  return (
    <div className={`app-shell role-${ro ? "shared" : role}${ro ? "" : " has-wheel"}`}>
      <div className="aurora-bg" aria-hidden="true">
        <Aurora colorStops={["#3fcf9b", "#6ad7e8", "#b9ef7a"]} amplitude={1} blend={0.5} height={0.45} speed={1} glow={0.6} scale={1}
          brightness={1} layers={1} direction="top" opacity={0.85} mouseInteraction intro lightMode />
      </div>
      <div className="topbar">
        <h1 className="title brand-mark">M O D S P O R T S</h1>
        <div className="topbar-right">
          {ro && <button type="button" className="langsw-print" onClick={() => window.print()}>Print</button>}
          <div className="langsw">{(["id", "en"] as const).map((l) => <button key={l} className={lang === l ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>
          {!ro && <ProfileMenu profile={profile} userName={session?.name ?? ""} roleTitle={roleTitle} onSave={saveProfile} onLogout={logout} />}
        </div>
      </div>
      {!ro && (
        <>
          <aside className="wheel-rail" aria-label="Navigasi"><WheelNav items={wheelItems} active={tab} onTab={(id) => go(id as Tab)} onAction={wheelAction} /></aside>
          <select className="wheel-select" aria-label="Navigasi" value={tab} onChange={(e) => go(e.target.value as Tab)}>
            {wheelItems.filter((i) => !i.action).map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </>
      )}
      <main className="page">
        {msg && <div className="toast" onClick={() => setMsg("")}>{msg}</div>}

      {tab === "home" && !ro && (
        <section className="role-dashboard">
          <header className="dashboard-hero">
            <div className="dashboard-symbol">{role === "admin" ? <ShieldCheck size={26} /> : role === "pelatih" ? <Cpu size={26} /> : <HomeIcon size={26} />}</div>
            <div>
              <span className="eyebrow">{roleTitle} · Modsports</span>
              <h2>{role === "admin" ? "Kelola ekosistem scouting" : role === "pelatih" ? "Pusat kerja kepelatihan" : "Ruang latihan saya"}</h2>
              <p>{role === "admin"
                ? "Akses administrasi, keuangan, rating club, dan seluruh fitur scouting."
                : role === "pelatih"
                ? "Kelola data dan pantau perkembangan atlet dari satu tempat."
                : "Temukan jadwal, absensi, catatan, dan informasi latihanmu."}</p>
            </div>
          </header>
          <div className="dashboard-section-title">
            <div><span className="eyebrow">Menu utama</span><h2>{role === "atlet" ? "Aktivitas saya" : role === "pelatih" ? "Alat kepelatihan" : "Pusat administrasi"}</h2></div>
            {role !== "atlet" && <Btn variant="dark" icon={role === "admin" ? ShieldCheck : Table2}
              title={role === "admin" ? "Input data atlet" : "Mulai analisis"} onClick={() => setTab("in")} />}
          </div>
          <div className="dashboard-grid">
            {dashboardCards.map(({ id, label, description, icon: Icon }) => (
              <button className="dashboard-card" key={id} onClick={() => go(id)}>
                <span className="dashboard-card-icon"><Icon size={20} /></span>
                <span className="dashboard-card-copy"><b>{label}</b><small>{description}</small></span>
                <span className="dashboard-card-arrow" aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === "in" && !ro && (
        <section className="glass">
          <span className="eyebrow">01</span><h2>{t("data_title")}</h2>
          <div className="scroll"><table>
            <thead><tr><th>#</th><th>{t("name")}</th><th>{t("bio_full")}</th><th>{t("bio_birth")}</th><th>{t("bio_club")}</th><th>Jenis kelamin</th><th>{t("photo")}</th>{V.map((v) => <th key={v.k}>{v.k}<small>{v.u}</small></th>)}<th /></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i}><td>{i + 1}</td>
                <td><input className="nm" value={r.name} onChange={(e) => setCell(i, -1, e.target.value)} /></td>
                <td><input className="nm" value={r.full ?? ""} onChange={(e) => setField(i, "full", e.target.value)} /></td>
                <td><input className="date" type="date" value={r.birth ?? ""} onChange={(e) => setField(i, "birth", e.target.value)} /></td>
                <td><input className="nm" value={r.club ?? ""} onChange={(e) => setField(i, "club", e.target.value)} /></td>
                <td><select value={r.sex ?? "putra"} onChange={(e) => setRows(rows.map((x, n) => (n === i ? { ...x, sex: e.target.value } : x)))}><option value="putra">Putra</option><option value="putri">Putri</option></select></td>
                <td><input className="fileinp" type="file" accept="image/*" onChange={(e) => setPhoto(i, e.target.files?.[0])} /></td>
                {V.map((_, j) => <td key={j}><input type="number" step="any" value={r.v[j] ?? ""} onChange={(e) => setCell(i, j, e.target.value)} /></td>)}
                <td><button className="icon" onClick={() => setRows(rows.filter((_, k) => k !== i))}><Trash2 size={16} /></button></td></tr>
            ))}</tbody>
          </table></div>
          <div className="act">
            <Btn icon={Plus} title={t("add")} onClick={() => setRows([...rows, { name: "", v: V.map(() => null) }])} />
            <Btn icon={Sparkles} title={t("demo")} onClick={demo} />
            <Btn icon={FileUp} title="Upload CSV" sub=".csv" onClick={() => file.current?.click()} />
            <Btn variant="dark" icon={Cpu} title={t("process")} sub={busy ? "Memproses…" : `${rows.length} atlet`} onClick={run} disabled={busy} />
            <input ref={file} type="file" accept=".csv" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </div>
        </section>
      )}

      {tab === "out" && R && (
        <section>
          <div className="seg">
            <button className={view === "prof" ? "on" : ""} onClick={() => setView("prof")}>{t("profiling")}</button>
            <button className={view === "items" ? "on" : ""} onClick={() => setView("items")}>{t("items")}</button>
          </div>
          {view === "items" ? (
            <div className="grid">{V.map((v, j) => { const e = R.eda[j]; return (
              <div className="tcard" key={v.k}><Stickman kind={v.kind} /><h3>{v.k}</h3><p>{t("avg")} {e.mean.toFixed(1)} {v.u} · {t("best")} {v.dir > 0 ? e.max : e.min} {v.u}</p></div>); })}</div>
          ) : (
            <>
              <ProfileCarousel R={R} V={V} bio={bio} notes={notes} readOnly={ro} onNote={(i, v) => setNotes({ ...notes, [i]: v })} />
              <div className="glass basis">
                <div className="basis-head">
                  <div><span className="eyebrow">Nilai basis</span><h2>Representasi modular</h2></div>
                  <button type="button" className="basis-toggle" onClick={() => setShowBasis(!showBasis)}>{showBasis ? "Sembunyikan" : "Tampilkan"}</button>
                </div>
                {showBasis && (
                  <>
                    <input className="basis-slider" type="range" min={0} max={3} step={1} value={basis} onChange={(e) => setBasis(Number(e.target.value))} aria-label="Pilih basis" />
                    <div className="basis-marks">{REPS.map(([id, n], k) => <span key={id} className={basis === k ? "on" : ""}>{n}</span>)}</div>
                    <Table head={["#", "Nama", ...V.map((v) => v.k), "Level"]}
                      body={R.athletes.map((a, i) => [i + 1, a.name, ...a.reps[REPS[basis][0]], <Badge l={a.label} />])} />
                  </>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {tab === "ml" && R && (
        <section>
          <div className="glass"><h2>{t("ml_acc")}</h2>
            {REPS.map(([id, n]) => <div className="bar" key={id}><b>{n}</b><div className="t"><i style={{ width: `${R.accuracy[id]}%` }} /></div><span>{R.accuracy[id].toFixed(1)}%</span></div>)}</div>
          <div className="glass"><h2>{t("ml_eda")}</h2>
            <Table head={["Variabel", "Rata-rata", "Std", "Min", "Maks"]} body={R.eda.map((e) => [e.name, e.mean.toFixed(2), e.std.toFixed(2), e.min, e.max])} /></div>
          <div className="glass"><h2>{t("ml_pred")}</h2>
            <Table head={["Nama", "Level", ...REPS.map(([, n]) => n)]}
              body={R.athletes.map((a) => [a.name, <Badge l={a.label} />, ...REPS.map(([id]) => <span className={a.logreg[id] !== a.label ? "bad" : ""}>{a.logreg[id]}</span>)])} /></div>
        </section>
      )}

      {tab === "compare" && staff && !ro && <Compare R={R} V={V} bio={bio} />}
      {tab === "periode" && <Periodesasi me={me} role={role} />}
      {tab === "catatan" && <Catatan me={me} role={role} />}
      {tab === "jadwal" && <Jadwal me={me} role={role} />}
      {tab === "absensi" && <Absensi me={me} role={role} />}
      {tab === "diskusi" && <Evaluasi me={me} role={role} />}
      {tab === "users" && role === "admin" && <UsersPanel me={me} />}
      {tab === "kas" && role === "admin" && <Keuangan me={me} role={role} />}
      {tab === "club" && role === "admin" && <ClubRating me={me} role={role} />}
      {tab === "lr" && !ro && <LogregPanel />}
      {R && <PrintReport R={R} V={V} bio={bio} notes={notes} />}
      </main>
      {shareUrl && (
        <div className="share-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShareUrl("");
        }}>
          <section className="share-dialog" role="dialog" aria-modal="true" aria-labelledby="share-title">
            <header>
              <div><span className="eyebrow">Bagikan laporan</span><h2 id="share-title">Pilih platform</h2></div>
              <button className="share-close" onClick={() => setShareUrl("")} aria-label="Tutup">×</button>
            </header>
            <p className="share-hint">Link publik ini hanya bisa dibaca. Instagram dan TikTok tidak menyediakan share link langsung dari web; link akan disalin untuk ditempel di aplikasi.</p>
            <div className="share-url-row">
              <input className="share-url" aria-label="Link laporan" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} />
              <button className="share-copy" onClick={() => void copyShareUrl()}><Copy size={17} /> Salin</button>
            </div>
            <div className="share-targets">
              {SOCIAL_TARGETS.map((target) => (
                <a
                  key={target}
                  className="share-target"
                  href={socialShareUrl(target, shareUrl)}
                  target={target === "Email" ? undefined : "_blank"}
                  rel={target === "Email" ? undefined : "noopener noreferrer"}
                  onClick={() => shareTo(target)}
                >
                  {target}
                  {(target === "Instagram" || target === "TikTok") && <small>salin link & buka app</small>}
                </a>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
