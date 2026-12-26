import { useEffect, useMemo, useRef, useState } from "react";
import OptionWheel from "./ui/OptionWheel";

export interface WheelEntry { id: string; label: string; action?: boolean }

interface Props { items: WheelEntry[]; active: string; onTab: (id: string) => void; onAction: (id: string) => void }

// Navigasi option wheel. Pindah halaman ditunda sebentar agar halaman yang hanya "dilewati" saat scroll tidak dimuat;
// item aksi (print/share) hanya berjalan jika wheel berhenti di item itu.
export default function WheelNav({ items, active, onTab, onAction }: Props) {
  const timer = useRef<number | undefined>(undefined);
  const fromWheel = useRef(active);
  const [nonce, setNonce] = useState(0);
  const labels = useMemo(() => items.map((i) => i.label), [items]);
  const start = Math.max(0, items.findIndex((i) => i.id === active));

  useEffect(() => {
    if (active !== fromWheel.current) { fromWheel.current = active; setNonce((n) => n + 1); } // pindah halaman dari luar wheel
  }, [active]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const change = (index: number) => {
    const item = items[index];
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (item.action) onAction(item.id);
      else { fromWheel.current = item.id; onTab(item.id); }
    }, item.action ? 700 : 260);
  };

  return (
    <OptionWheel key={`${nonce}-${items.length}`} items={labels} defaultSelected={start} onChange={change}
      textColor="#86a093" activeColor="#17241d" side="left" fontSize={1.9} spacing={1.5} curve={1} tilt={6}
      blur={2} fade={0.25} smoothing={200} inset={28} loop={false} draggable soundUrl="" soundVolume={0.5} />
  );
}
