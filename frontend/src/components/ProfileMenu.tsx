import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Dices, LogOut, Save } from "lucide-react";
import type { Profile } from "../types";

async function loadPhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Pilih foto berformat JPEG, PNG, atau WebP.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Ukuran file foto maksimal 10 MB.");
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) { image.close(); throw new Error("Browser tidak dapat memproses foto."); }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!blob) throw new Error("Foto gagal diproses.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Foto gagal dibaca.")));
    reader.onerror = () => reject(new Error("Foto gagal dibaca."));
    reader.readAsDataURL(blob);
  });
}

const randomSeed = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

function Avatar({ profile, name }: { profile: Profile | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const src = profile ? profile.photo || `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(profile.avatarSeed)}` : "";
  useEffect(() => setFailed(false), [src]);
  return !failed && src
    ? <img src={src} alt={`Foto profil ${name}`} onError={() => setFailed(true)} />
    : <span aria-label="Avatar profil">{(name.trim().slice(0, 1) || "U").toUpperCase()}</span>;
}

interface Props { profile: Profile | null; userName: string; roleTitle: string; onSave: (p: Profile) => Promise<void>; onLogout: () => void }

// Avatar kecil di pojok kanan atas. Saat diklik, melebar menjadi editor profil (nama, foto, biodata).
export default function ProfileMenu({ profile, userName, roleTitle, onSave, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Profile | null>(profile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!open) setDraft(profile); }, [profile, open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const outside = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key);
    document.addEventListener("mousedown", outside);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("mousedown", outside); };
  }, [open]);

  const set = (k: keyof Profile, v: string) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const save = async () => {
    if (!draft) return;
    setSaving(true); setError("");
    try { await onSave(draft); setOpen(false); } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };
  const choosePhoto = async (f?: File) => {
    if (!f || !draft) return;
    setError("");
    try { set("photo", await loadPhoto(f)); } catch (e) { setError((e as Error).message); }
  };
  const shown = open ? draft : profile;

  return (
    <div className="pm" ref={box}>
      <motion.div className="pm-box" layout animate={{ width: open ? 336 : 46, borderRadius: open ? 24 : 23 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
        <button className="pm-avatar" type="button" aria-expanded={open} aria-label="Profil" onClick={() => setOpen(!open)}>
          <Avatar profile={shown} name={shown?.name || userName} />
        </button>
        <AnimatePresence initial={false}>
          {open && draft && (
            <motion.div className="pm-body" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22 }}>
              <div className="pm-id"><strong>{draft.name || userName}</strong><small>{roleTitle}{draft.club ? ` · ${draft.club}` : ""}</small></div>
              <label>Nama tampilan<input maxLength={80} value={draft.name} onChange={(e) => set("name", e.target.value)} /></label>
              <label>Club<input maxLength={120} placeholder="Nama club" value={draft.club} onChange={(e) => set("club", e.target.value)} /></label>
              <label>Nomor telepon<input type="tel" placeholder="0812xxxxxxx" value={draft.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></label>
              <div className="pm-row">
                <label>Tanggal lahir<input type="date" value={draft.birth ?? ""} onChange={(e) => set("birth", e.target.value)} /></label>
                <label>Jenis kelamin<select value={draft.sex ?? ""} onChange={(e) => set("sex", e.target.value)}><option value="">-</option><option value="putra">Putra</option><option value="putri">Putri</option></select></label>
              </div>
              <input ref={file} className="profile-file" type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { void choosePhoto(e.target.files?.[0]); e.currentTarget.value = ""; }} />
              <div className="pm-actions">
                <button type="button" onClick={() => file.current?.click()}><Camera size={15} /> Upload foto</button>
                <button type="button" onClick={() => setDraft({ ...draft, photo: "", avatarSeed: randomSeed() })}><Dices size={15} /> Avatar acak</button>
              </div>
              {error && <p className="pm-error">{error}</p>}
              <div className="pm-save">
                <button type="button" className="pm-logout" onClick={onLogout}><LogOut size={15} /> Keluar</button>
                <button type="button" className="pm-primary" disabled={saving} onClick={() => void save()}><Save size={15} /> {saving ? "Menyimpan…" : "Simpan"}</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
