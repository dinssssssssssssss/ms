import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import Chart from "chart.js/auto";
import { useLang } from "../i18n";
import { levelColor } from "../levels";
import { avgScore } from "../util";
import type { Bio, Notes, RepKey, Result, Variable } from "../types";

const REPS: [RepKey, string][] = [["orig", "Nilai Asli"], ["m2", "Mod 2"], ["m5", "Mod 5"], ["m7", "Mod 7"]];
const norm = (v: Variable, e: Result["eda"][number], x: number) => {
  const n = e.max === e.min ? 0.5 : (x - e.min) / (e.max - e.min);
  return Math.round((v.dir > 0 ? n : 1 - n) * 100);
};

// Radar ukuran tetap tanpa animasi, supaya langsung tergambar saat dicetak
function Radar({ values, avg, labels, color }: { values: number[]; avg: number[]; labels: string[]; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = values.join() + avg.join() + color;
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, {
      type: "radar",
      data: { labels, datasets: [
        { data: values, borderColor: color, backgroundColor: color + "44", pointBackgroundColor: color, borderWidth: 3 },
        { data: avg, borderColor: "#9aa89e", backgroundColor: "transparent", borderDash: [6, 6], pointRadius: 0, borderWidth: 2 },
      ] },
      options: { responsive: false, animation: false, devicePixelRatio: 1,
        scales: { r: { min: 0, max: 100, ticks: { display: false, stepSize: 25 }, pointLabels: { font: { size: 21 } } } },
        plugins: { legend: { display: false } } },
    });
    return () => chart.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <canvas ref={ref} width={640} height={640} className="rp-radar" />;
}

interface Props { R: Result; V: Variable[]; bio: Bio[]; notes: Notes }

// Laporan cetak A4 (1 halaman per atlet). Tampil hanya saat Print; di layar disembunyikan di luar layar.
export default function PrintReport({ R, V, bio, notes }: Props) {
  const { t, lang } = useLang();
  const fmt = (d: Date | string) => new Date(d).toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  const labels = V.map((v) => v.k.split(" (")[0]);
  const avg = V.map((v, j) => avgScore(R, j));

  return (
    <div className="print-root">
      {R.athletes.map((a, i) => {
        const b = bio[i], c = levelColor(a.label);
        const sc = V.map((v, j) => a.scores[j]);
        return (
          <section className="rp-page" key={i} style={{ "--c": c } as CSSProperties}>
            <div className="rp-top"><b>SCOUT · SEMARANG</b><span>{t("rp_no")}: TS-{String(i + 1).padStart(3, "0")} · {fmt(new Date())}</span></div>
            <div><h1 className="rp-h1">{t("rp_title")}</h1><p className="rp-sub">{t("rp_sub")}</p></div>

            <div className="rp-row r1">
              <div className="rp-profile">
                <div className="rp-ph">{b?.photo ? <img src={b.photo} alt="" /> : <span>{b?.full ? a.name.slice(0, 2).toUpperCase() : t("rp_photo")}</span>}</div>
                <div>
                  <span className="eyebrow">{t("rp_profile")}</span>
                  <h2 className="rp-name">{b?.full || a.name}</h2>
                  <small>{t("bio_birth")}</small><b>{b?.birth ? fmt(b.birth) : "-"}</b>
                  <small>{t("bio_club")}</small><b>{b?.club || "-"}</b>
                  <span className="rp-pill">{a.label.toUpperCase()}</span>
                </div>
              </div>
              <div className="rp-score">
                <span className="eyebrow">{t("rp_score")}</span>
                <div className="rp-big">{a.score}%</div>
                <b className="rp-status" style={{ color: a.recommended ? "#1c7a58" : "#c2410c" }}>{a.recommended ? "TALENT RECOMMENDED" : "TALENT NOT RECOMMENDED"}</b>
                <p className="rp-mut">{a.support}</p>
              </div>
            </div>

            <div className="rp-row r2">
              <div className="rp-performance"><span className="eyebrow">{t("rp_radar")}</span><Radar values={sc} avg={avg} labels={labels} color={c} /></div>
              <div className="rp-tests">
                <span className="eyebrow">{t("rp_tests")}</span>
                {V.map((v, j) => (
                  <div className="rp-test" key={v.k}>
                    <span>{v.k}</span><b>{a.reps.orig[j]} {v.u.replace("% menang", "%")}</b>
                    <div className="rp-bar"><i style={{ width: `${sc[j]}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rp-accuracy">
              <span className="eyebrow">{t("rp_acc")}</span>
              <div className="rp-acc">{REPS.map(([id, n], k) => <div key={id}><small>{n}</small><b style={k === 0 ? { color: "#1c7a58" } : undefined}>{R.accuracy[id].toFixed(1)}%</b></div>)}</div>
            </div>

            <div className="rp-row r4">
              <div className="rp-notes"><span className="eyebrow">{t("rp_notes")}</span><p className="rp-note">{notes[i] || ""}</p></div>
              <div className="rp-sign"><span className="eyebrow">{t("rp_coach")}</span><div className="rp-line" /><b>{t("rp_coach_name")}</b></div>
            </div>
            <p className="rp-foot">{t("rp_footer")}</p>
          </section>
        );
      })}
    </div>
  );
}
