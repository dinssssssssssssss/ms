import { useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { ChartConfiguration } from "chart.js";
import { ChevronLeft, ChevronRight, RotateCw, Undo2 } from "lucide-react";
import { useLang } from "../i18n";
import type { Athlete, Bio, Notes, Result, Variable } from "../types";
import ChartCanvas from "./ChartCanvas";
import { levelColor } from "../levels";
import { avgScore } from "../util";

// Nilai 0-100 per variabel (variabel "makin kecil makin baik" dibalik)
const norm = (v: Variable, e: Result["eda"][number], x: number) => {
  const n = e.max === e.min ? 0.5 : (x - e.min) / (e.max - e.min);
  return Math.round((v.dir > 0 ? n : 1 - n) * 100);
};

interface CardProps { a: Athlete; i: number; V: Variable[]; R: Result; bio?: Bio; note: string; readOnly: boolean; onNote: (v: string) => void }

export function Card({ a, i, V, R, bio, note, readOnly, onNote }: CardProps) {
  const { t, lang } = useLang();
  const [flip, setFlip] = useState(false);
  const c = levelColor(a.label);

  const cfg = useMemo<ChartConfiguration>(() => ({
    type: "radar",
    data: {
      labels: V.map((v) => v.k.split(" (")[0]),
      datasets: [
        { label: a.name, data: V.map((v, j) => a.scores[j]), borderColor: c, backgroundColor: c + "44", pointBackgroundColor: c, borderWidth: 2 },
        { label: t("avg"), data: V.map((v, j) => avgScore(R, j)), borderColor: "#9aa89e", backgroundColor: "transparent", borderDash: [4, 4], pointRadius: 0, borderWidth: 1.5 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: { r: { min: 0, max: 100, ticks: { display: false, stepSize: 25 }, pointLabels: { font: { size: 10 } } } },
      plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } },
    },
  }), [a, V, R, c, t]);

  const birth = bio?.birth ? new Date(bio.birth).toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric" }) : "-";
  const rows = [[t("bio_full"), bio?.full || a.name], [t("bio_birth"), birth], [t("bio_club"), bio?.club || "-"]];

  return (
    <div className={`pcard ${flip ? "flip" : ""}`}>
      <div className="pface pfront">
        <div className="phead">
          <div><span className="eyebrow">#{i + 1}</span><h3>{a.name}</h3></div>
          <span className="badge" style={{ background: c }}>{a.label}</span>
        </div>
        <ChartCanvas config={cfg} />
        <div className="pstat"><b>{a.score}%</b><span className={a.recommended ? "" : "bad"}>{a.recommended ? "RECOMMENDED" : "NOT RECOMMENDED"}</span></div>
        {readOnly ? <p className="note-ro">{note || "-"}</p>
          : <textarea placeholder={t("notes_ph")} maxLength={200} value={note} onChange={(e) => onNote(e.target.value)} />}
        <button className="flipbtn" onClick={() => setFlip(true)}><RotateCw size={14} /> {t("bio")}</button>
      </div>
      <div className="pface pback">
        <div className={`avatar${bio?.photo ? " has-photo" : ""}`} style={{ "--c": c } as CSSProperties}>
          {bio?.photo ? <img src={bio.photo} alt={a.name} /> : <span>{a.name.slice(0, 2).toUpperCase()}</span>}
        </div>
        {rows.map(([k, v], n) => <div className="bio-row" style={{ "--i": n } as CSSProperties} key={k}><small>{k}</small><b>{v}</b></div>)}
        <button className="flipbtn" onClick={() => setFlip(false)}><Undo2 size={14} /> {t("back")}</button>
      </div>
    </div>
  );
}

interface Props { R: Result; V: Variable[]; bio: Bio[]; notes: Notes; readOnly: boolean; onNote: (i: number, v: string) => void }

// Slider horizontal: 1 kartu per atlet (geser dengan scroll/drag atau tombol panah)
export default function ProfileSlider({ R, V, bio, notes, readOnly, onNote }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * 340, behavior: "smooth" });
  return (
    <div className="slider-wrap">
      <button className="arrow l" onClick={() => go(-1)} aria-label="prev"><ChevronLeft /></button>
      <div className="slider" ref={ref}>
        {R.athletes.map((a, i) => (
          <div className="slide" key={i}><Card a={a} i={i} V={V} R={R} bio={bio[i]} note={notes[i] || ""} readOnly={readOnly} onNote={(v) => onNote(i, v)} /></div>
        ))}
      </div>
      <button className="arrow r" onClick={() => go(1)} aria-label="next"><ChevronRight /></button>
    </div>
  );
}
