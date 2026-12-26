import { useEffect, useMemo, useRef, useState } from "react";
import Chart from "chart.js/auto";
import type { ChartConfiguration } from "chart.js";
import { Cpu, Send } from "lucide-react";
import Btn from "./Btn";

const API = "http://127.0.0.1:8000"; // jalankan: uvicorn logreg:app --port 8000
const COLORS = ["#4941b7", "#4b8bf5", "#f0b04f", "#e26d5c"];

interface Train {
  classes: string[]; features: string[]; n_train: number; n_test: number;
  accuracy: number; macro_f1: number; confusion_matrix: number[][];
  classification_report: Record<string, { precision: number; recall: number; "f1-score": number }>;
  coefficients: Record<string, Record<string, number>>;
}
interface Pred { predicted_class: string; probabilities: Record<string, number> }

// Hook: membuat chart & otomatis destroy saat data berubah (mencegah error "Canvas already in use")
function useChart(config: ChartConfiguration | null) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!config || !ref.current) return;
    const chart = new Chart(ref.current, config);
    return () => chart.destroy();
  }, [config]);
  return ref;
}

// Canvas + chart dalam satu komponen, aman dipakai di dalam kondisi (aturan hooks React)
const ChartCanvas = ({ config }: { config: ChartConfiguration | null }) => {
  const ref = useChart(config);
  return <div className="canvas-box"><canvas ref={ref} /></div>;
};

const ChartBox = ({ title, config }: { title: string; config: ChartConfiguration | null }) => (
  <div className="glass"><h2>{title}</h2><ChartCanvas config={config} /></div>
);

const pct = { ticks: { callback: (v: string | number) => v + "%" }, min: 0, max: 100 };

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Input tidak valid");
  return data as T;
}

export default function LogregPanel() {
  const [t, setT] = useState<Train | null>(null);
  const [cls, setCls] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [vals, setVals] = useState<Record<string, string>>({});
  const [pred, setPred] = useState<Pred | null>(null);

  const train = async () => {
    setBusy(true); setErr("");
    try { const r = await post<Train>("/train"); setT(r); setCls(r.classes[0]); setPred(null); }
    catch (e) { setErr(e instanceof TypeError ? "Server regresi tidak aktif. Jalankan: uvicorn logreg:app --port 8000" : (e as Error).message); }
    setBusy(false);
  };

  const predict = async () => {
    if (!t) return;
    try {
      const body = Object.fromEntries(t.features.map((f) => [f, parseFloat(vals[f])]));
      setPred(await post<Pred>("/predict", body)); setErr("");
    } catch (e) { setErr((e as Error).message); }
  };

  const metrics = useMemo<ChartConfiguration | null>(() => t && ({
    type: "bar",
    data: { labels: ["Accuracy", "Macro F1"], datasets: [{ label: "Prediksi", data: [t.accuracy * 100, t.macro_f1 * 100], backgroundColor: [COLORS[0], COLORS[1]], borderRadius: 10 }] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: pct }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${(c.parsed.y ?? 0).toFixed(1)}%` } } } },
  }), [t]);

  const perClass = useMemo<ChartConfiguration | null>(() => t && ({
    type: "bar",
    data: {
      labels: t.classes,
      datasets: (["precision", "recall", "f1-score"] as const).map((k, i) => ({
        label: k, data: t.classes.map((c) => t.classification_report[c][k] * 100), backgroundColor: COLORS[i], borderRadius: 6,
      })),
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: pct } },
  }), [t]);

  const coef = useMemo<ChartConfiguration | null>(() => {
    if (!t || !cls) return null;
    const rows = t.features.map((f) => [f, t.coefficients[cls][f]] as const).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    return {
      type: "bar",
      data: { labels: rows.map((r) => r[0]), datasets: [{ label: `Koefisien (${cls})`, data: rows.map((r) => r[1]), backgroundColor: rows.map((r) => (r[1] >= 0 ? COLORS[0] : COLORS[3])), borderRadius: 6 }] },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    };
  }, [t, cls]);

  const probs = useMemo<ChartConfiguration | null>(() => pred && ({
    type: "doughnut",
    data: { labels: Object.keys(pred.probabilities), datasets: [{ data: Object.values(pred.probabilities).map((p) => +(p * 100).toFixed(1)), backgroundColor: COLORS }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { tooltip: { callbacks: { label: (c) => ` ${c.label}: ${c.parsed}%` } } } },
  }), [pred]);

  const max = t ? Math.max(...t.confusion_matrix.flat(), 1) : 1;

  return (
    <section>
      <div className="glass">
        <h2>Prediksi</h2>
        <Btn variant="dark" icon={Cpu} title="Perform" onClick={train} disabled={busy} />
        {t && <p className="mut">Data latih {t.n_train} · data uji {t.n_test}</p>}
        {err && <div className="msg">{err}</div>}
      </div>

      {t && (
        <>
          <div className="charts">
            <ChartBox title="Accuracy " config={metrics} />
            <ChartBox title="Precisions" config={perClass} />
            <div className="glass">
              <h2>Pengaruh Fitur (koefisien)</h2>
              <div className="seg">{t.classes.map((c) => <button key={c} className={c === cls ? "on" : ""} onClick={() => setCls(c)}>{c}</button>)}</div>
              <ChartCanvas config={coef} />
            </div>
            <div className="glass">
              <h2>Confusion Matrix</h2>
              <div className="scroll"><table className="cm">
                <thead><tr><th>Aktual \ Prediksi</th>{t.classes.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>{t.confusion_matrix.map((row, i) => (
                  <tr key={i}><th>{t.classes[i]}</th>{row.map((v, j) => <td key={j} style={{ background: `rgba(28,122,88,${0.12 + 0.78 * v / max})`, color: v / max > 0.5 ? "#fff" : "inherit" }}>{v}</td>)}</tr>
                ))}</tbody>
              </table></div>
            </div>
          </div>

          <div className="glass">
            <h2>Prediksi Atlet Baru</h2>
            <div className="pform">
              {t.features.map((f) => <label key={f}>{f}<input type="number" value={vals[f] ?? ""} onChange={(e) => setVals({ ...vals, [f]: e.target.value })} /></label>)}
            </div>
            <div className="act"><Btn icon={Send} title="Prediksi" onClick={predict} /></div>
            {pred && <><h2 style={{ marginTop: 16 }}>Hasil: {pred.predicted_class}</h2><ChartCanvas config={probs} /></>}
          </div>
        </>
      )}
    </section>
  );
}
