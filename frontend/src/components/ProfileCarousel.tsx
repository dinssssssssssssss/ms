import { useEffect, useMemo, useState } from "react";
import { useLang } from "../i18n";
import { LEVELS, levelColor } from "../levels";
import type { Athlete, Bio, Notes, Result, Variable } from "../types";
import { Card } from "./ProfileSlider";
import CircularCarousel from "./ui/CircularCarousel";
import type { CircularCarouselItem } from "./ui/CircularCarousel";

// Menggambar kartu profiling (radar + skor) menjadi gambar agar bisa diputar di carousel 3D
function drawCard(a: Athlete, i: number): string {
  const W = 660, H = 880, c = levelColor(a.label);
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  if (!g) return "";
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0c2a21"); bg.addColorStop(1, "#16483a");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * 0.85, 0, 10, W * 0.85, 0, 520);
  glow.addColorStop(0, c + "88"); glow.addColorStop(1, "transparent");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);

  g.fillStyle = "#cfe9dd"; g.font = "600 26px Inter, sans-serif"; g.fillText(`ATLET #${String(i + 1).padStart(2, "0")}`, 44, 70);
  g.fillStyle = "#ffffff"; g.font = "700 54px Inter, sans-serif";
  g.fillText(a.name.length > 14 ? a.name.slice(0, 13) + "…" : a.name, 44, 140);
  g.fillStyle = c; g.beginPath(); g.roundRect(44, 166, 24 + a.label.length * 17, 46, 23); g.fill();
  g.fillStyle = "#08201a"; g.font = "700 24px Inter, sans-serif"; g.fillText(a.label.toUpperCase(), 62, 198);

  // radar
  const cx = W / 2, cy = 520, R = 230, n = a.scores.length;
  const pt = (k: number, r: number): [number, number] => [cx + Math.sin((2 * Math.PI * k) / n) * r, cy - Math.cos((2 * Math.PI * k) / n) * r];
  g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 2;
  for (let ring = 1; ring <= 4; ring++) {
    g.beginPath();
    for (let k = 0; k < n; k++) { const [x, y] = pt(k, (R * ring) / 4); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.stroke();
  }
  for (let k = 0; k < n; k++) { const [x, y] = pt(k, R); g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke(); }
  g.beginPath();
  a.scores.forEach((s, k) => { const [x, y] = pt(k, (R * Math.max(s, 3)) / 100); k ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.closePath(); g.fillStyle = c + "66"; g.fill(); g.strokeStyle = c; g.lineWidth = 5; g.stroke();
  g.fillStyle = c;
  a.scores.forEach((s, k) => { const [x, y] = pt(k, (R * Math.max(s, 3)) / 100); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });

  g.fillStyle = "#ffffff"; g.font = "700 84px Inter, sans-serif"; g.fillText(`${a.score}`, 44, 820);
  g.fillStyle = "#cfe9dd"; g.font = "600 30px Inter, sans-serif"; g.fillText("%  skor performa", 44 + String(a.score).length * 48 + 8, 820);
  return canvas.toDataURL("image/png");
}

interface Props { R: Result; V: Variable[]; bio: Bio[]; notes: Notes; readOnly: boolean; onNote: (i: number, v: string) => void }

// Carousel melingkar: putar untuk melihat profil tiap atlet; kartu yang menghadap depan tampil lengkap (bisa di-flip) di bawahnya.
export default function ProfileCarousel({ R, V, bio, notes, readOnly, onNote }: Props) {
  const { t } = useLang();
  const [sel, setSel] = useState(0);
  const [items, setItems] = useState<CircularCarouselItem[]>([]);
  const key = R.athletes.map((a) => `${a.name}${a.score}${a.label}`).join("|");
  useEffect(() => {
    setItems(R.athletes.map((a, i) => ({ src: drawCard(a, i), alt: a.name, title: a.name, subtitle: a.label })));
    setSel(0);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => LEVELS.map((l) => [l, R.athletes.filter((a) => a.label === l).length] as const), [R]);
  const a = R.athletes[Math.min(sel, R.athletes.length - 1)];

  return (
    <div className="pcar">
      <div className="pcar-levels">{counts.map(([l, n]) => <span key={l} style={{ "--c": levelColor(l) } as React.CSSProperties}>{l} <b>{n}</b></span>)}</div>
      <div className="pcar-stage">
        {items.length > 0 && (
          <CircularCarousel items={items} preset="cylinder" intro="assemble" cardWidth={220} aspectRatio={0.75} speed={14} captions={false}
            gap={25} tilt={-5} curve={1} perspective={2500} autoplay="drift" interval={3} direction="left" momentum={0.6} snap pauseOnHover
            focusOnClick draggable parallax={0.3} stretch={0.5} fadeColor="#cfe6dc" depthFade={0.55} innerShade={0.6} cornerRadius={12}
            onChange={setSel} onItemClick={(_, i) => setSel(i)} />
        )}
      </div>
      <p className="mut pcar-hint">Putar atau geser carousel, klik kartu untuk memilih atlet.</p>
      {a && <div className="pcar-detail"><Card key={sel} a={a} i={sel} V={V} R={R} bio={bio[sel]} note={notes[sel] || ""} readOnly={readOnly} onNote={(v) => onNote(sel, v)} /></div>}
      <span hidden>{t("bio")}</span>
    </div>
  );
}
