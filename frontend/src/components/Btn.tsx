import type { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  title: string;
  sub?: string;
  variant?: "dark" | "light";
  onClick?: () => void;
  disabled?: boolean;
}

// Tombol bergaya referensi: ikon + judul + subjudul kecil
export default function Btn({ icon: Icon, title, sub, variant = "light", onClick, disabled }: Props) {
  return (
    <button className={`btn ${variant}`} onClick={onClick} disabled={disabled}>
      <Icon size={22} />
      <span><b>{title}</b>{sub && <small>{sub}</small>}</span>
    </button>
  );
}
