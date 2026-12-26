import type { CSSProperties } from "react";

// aL/aR = lengan kiri/kanan, lL/lR = kaki kiri/kanan: [sudut awal, sudut akhir] (derajat), d = durasi detik
interface Pose { aL: [number, number]; aR: [number, number]; lL: [number, number]; lR: [number, number]; d: number; body?: string; racket?: boolean; extra?: string }

// Animasi per jenis tes. Ubah sudut/durasi di sini untuk mengatur gerakan.
const P: Record<string, Pose> = {
  sprint:  { aL: [-55, 55], aR: [55, -55], lL: [40, -40], lR: [-40, 40], d: 0.28, body: "bob" },
  endure:  { aL: [-30, 30], aR: [30, -30], lL: [25, -25], lR: [-25, 25], d: 0.6, body: "bob" },
  shuffle: { aL: [-20, 20], aR: [20, -20], lL: [30, -30], lR: [-30, 30], d: 0.35, body: "slide" },
  jump:    { aL: [0, 160], aR: [0, -160], lL: [0, 15], lR: [0, -15], d: 0.55, body: "jump" },
  react:   { aL: [0, 70], aR: [0, -70], lL: [8, 8], lR: [-8, -8], d: 0.45, extra: "alert" },
  serve:   { aL: [150, 150], aR: [-20, 70], lL: [5, 5], lR: [-5, -5], d: 0.7, racket: true, extra: "shuttle" },
  return:  { aL: [40, 40], aR: [-80, 30], lL: [20, 20], lR: [-20, -20], d: 0.5, racket: true, extra: "shuttle" },
  rally:   { aL: [40, 40], aR: [-100, 20], lL: [15, 15], lR: [-15, -15], d: 0.3, racket: true, extra: "shuttle" },
  smash:   { aL: [150, 150], aR: [-170, 60], lL: [0, 12], lR: [0, -12], d: 0.4, racket: true, body: "jump" },
  defend:  { aL: [60, 60], aR: [-60, -20], lL: [35, 35], lR: [-35, -35], d: 0.5, racket: true, body: "dip" },
  cheer:   { aL: [150, 175], aR: [-150, -175], lL: [5, 5], lR: [-5, -5], d: 0.4, body: "bob" },
  error:   { aL: [10, 10], aR: [-10, -10], lL: [4, 4], lR: [-4, -4], d: 0.9, extra: "x" },
  measure: { aL: [8, 8], aR: [-8, -8], lL: [3, 3], lR: [-3, -3], d: 1, extra: "ruler" },
};

const limb = (a: [number, number], ox: number, oy: number, d: number) =>
  ({ transformOrigin: `${ox}px ${oy}px`, animation: `sw ${d}s ease-in-out infinite alternate`, "--a0": `${a[0]}deg`, "--a1": `${a[1]}deg` }) as CSSProperties;

export default function Stickman({ kind }: { kind: string }) {
  const p = P[kind] ?? P.measure;
  return (
    <svg viewBox="0 0 100 120" className="stick" aria-hidden>
      <line className="gnd" x1="10" y1="108" x2="90" y2="108" />
      <g className={p.body ? `b-${p.body}` : ""} style={{ "--d": `${p.d}s` } as CSSProperties}>
        <g style={limb(p.lL, 50, 68, p.d)}><line x1="50" y1="68" x2="50" y2="104" /></g>
        <g style={limb(p.lR, 50, 68, p.d)}><line x1="50" y1="68" x2="50" y2="104" /></g>
        <line x1="50" y1="26" x2="50" y2="68" />
        <circle cx="50" cy="17" r="9" />
        <g style={limb(p.aL, 50, 34, p.d)}><line x1="50" y1="34" x2="50" y2="62" /></g>
        <g style={limb(p.aR, 50, 34, p.d)}>
          <line x1="50" y1="34" x2="50" y2="62" />
          {p.racket && <><line x1="50" y1="62" x2="50" y2="78" /><ellipse cx="50" cy="88" rx="6" ry="10" /></>}
        </g>
      </g>
      {p.extra === "shuttle" && <circle className="sh fly" cx="88" cy="36" r="3.5" style={{ animationDuration: `${p.d * 2}s` }} />}
      {p.extra === "alert" && <text className="blink" x="72" y="22">!</text>}
      {p.extra === "x" && <text className="blink" x="68" y="30">✕</text>}
      {p.extra === "ruler" && <><line x1="84" y1="6" x2="84" y2="108" /><line className="mark" x1="76" y1="8" x2="92" y2="8" /></>}
    </svg>
  );
}
