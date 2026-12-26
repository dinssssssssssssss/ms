import { useState } from "react";
import type { PointerEvent } from "react";
import { ArrowLeft, ArrowRight, RotateCw } from "lucide-react";
import { SLOTS } from "../gallery";
import type { Slot } from "../gallery";
import Btn from "./Btn";

// Tumpukan kartu 3D: miring mengikuti kursor, klik = kartu berikutnya, tombol Flip = balik kartu
export default function ImageDeck({ slots = SLOTS }: { slots?: Slot[] }) {
  const [order, setOrder] = useState(slots.map((_, i) => i));
  const [flip, setFlip] = useState(false);

  const next = () => { setFlip(false); setOrder((o) => [...o.slice(1), o[0]]); };
  const prev = () => { setFlip(false); setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]); };

  // Posisi kursor -> sudut kemiringan (--rx, --ry) dan posisi kilau (--gx, --gy)
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    const s = e.currentTarget.style;
    s.setProperty("--ry", `${x * 26}deg`); s.setProperty("--rx", `${-y * 26}deg`);
    s.setProperty("--gx", `${(x + 0.5) * 100}%`); s.setProperty("--gy", `${(y + 0.5) * 100}%`);
  };
  const leave = (e: PointerEvent<HTMLDivElement>) => {
    const s = e.currentTarget.style; 
    ["--rx", "--ry"].forEach((k) => s.setProperty(k, "0deg"));
  };

  return (
    <div className="deck-wrap">
      <div className="deck" onPointerMove={move} onPointerLeave={leave}>
        {slots.map((s, i) => {
          const p = order.indexOf(i), top = p === 0;
          return (
            <div key={i} className="dcard" onClick={() => top && next()} style={{
              transform: `translate3d(${p * 18}px, ${p * -14}px, ${-p * 50}px) rotate(${p * 3}deg) scale(${1 - p * 0.04})`,
              opacity: p > 3 ? 0 : 1, zIndex: slots.length - p, pointerEvents: top ? "auto" : "none",
            }}>
              <div className="dtilt" style={top ? { transform: "rotateX(var(--rx)) rotateY(var(--ry))" } : undefined}>
                <div className={`dflip ${top && flip ? "on" : ""}`}>
                  <div className="face front">
                    <div className="ph">Taruh gambar di<br /><code>public{s.src}</code></div>
                    <img src={s.src} alt={s.title} onError={(e) => (e.currentTarget.style.display = "none")} />
                    <div className="cap"><b>{s.title}</b></div>
                    <i className="glare" />
                  </div>
                  <div className="face back"><h3>{s.title}</h3><p>{s.desc}</p></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="act">
        <Btn icon={ArrowLeft} title="Sebelumnya" onClick={prev} />
        <Btn variant="dark" icon={RotateCw} title="Flip" sub="balik kartu" onClick={() => setFlip(!flip)} />
        <Btn icon={ArrowRight} title="Berikutnya" onClick={next} />
      </div>
    </div>
  );
}
