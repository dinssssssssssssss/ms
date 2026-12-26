import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from variables import VARIABLES

REPS = {"orig": 0, "m2": 2, "m5": 5, "m7": 7}


LEVELS = ("Beginner", "Intermediate", "Advance", "Elite")
THRESHOLDS = ((80, "Elite"), (65, "Advance"), (45, "Intermediate"))  # skor gabungan >= ambang; selain itu Beginner
RECOMMENDED = {"Advance", "Elite"}
DSS = {
    "Elite": "Prioritas masuk tim elite",
    "Advance": "Siap dipromosikan, tingkatkan intensitas",
    "Intermediate": "Pembinaan lanjutan & pantau berkala",
    "Beginner": "Fokus fondasi fisik dan teknik dasar",
}


TOP, SLOPE = 90.0, 15.0


def profile(score):
    for limit, label in THRESHOLDS:
        if score >= limit:
            return label
    return "Beginner"


def norm_sex(value):
    return "putri" if str(value or "").strip().lower() in ("putri", "p", "perempuan", "wanita", "female", "f") else "putra"


def norm_score(var, x, sex):
    """Skor 0-100 terhadap standar elite untuk satu variabel yang punya norma."""
    n = var["norm"]
    if "putra" in n:
        n = n.get(sex) or n["putra"]
    sd = n.get("sd") or (n["max"] - n["min"]) / 3
    z = (x - n["mean"]) / sd * var["dir"]
    return float(np.clip(TOP + SLOPE * z, 0, 100))


def minmax(x):
    mn, mx = x.min(0), x.max(0)
    rng = np.where(mx == mn, 1, mx - mn)
    return np.where(mx == mn, 0.5, (x - mn) / rng), mn, mx


def loo_logreg(F, labels):
    """Prediksi Logistic Regression dengan validasi Leave-One-Out."""
    y = np.array(labels)
    out = []
    for i in range(len(y)):
        keep = np.arange(len(y)) != i
        if len(set(y[keep])) < 2:  # data latih hanya 1 kelas -> tidak bisa dilatih
            out.append(str(y[keep][0]))
            continue
        model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000))
        model.fit(F[keep], y[keep])
        out.append(str(model.predict(F[i:i + 1])[0]))
    return out


def analyze(names, values, sexes=None):
    X = np.array(values, dtype=float)
    n = len(X)
    sexes = [norm_sex(s) for s in (sexes or [None] * n)]
    scale = np.array([v["sc"] for v in VARIABLES])
    weight = np.array([v.get("w", 1) for v in VARIABLES], dtype=float)

    norm, mn, mx = minmax(X)
    direction = np.array([v["dir"] for v in VARIABLES])
    cohort = np.where(direction > 0, norm, 1 - norm) * 100          # relatif terhadap kelompok
    scores = np.zeros_like(X)                                        # skor 0-100 per atlet per variabel
    for j, v in enumerate(VARIABLES):
        for i in range(n):
            scores[i, j] = norm_score(v, X[i, j], sexes[i]) if v.get("norm") else cohort[i, j]
    total = (scores * weight).sum(1) / weight.sum()
    labels = [profile(s) for s in total]

    reps, feats = {}, {}
    ints = np.rint(X * scale).astype(int)
    for key, m in REPS.items():
        if m == 0:
            reps[key], feats[key] = X, norm
        else:
            reps[key], feats[key] = ints % m, (ints % m) / (m - 1)

    preds, acc = {}, {}
    for key, F in feats.items():
        pred = loo_logreg(F, labels)
        preds[key] = pred
        acc[key] = float(np.mean(np.array(pred) == np.array(labels)) * 100)
    best = max(acc, key=lambda k: acc[k])

    athletes = []
    for i in range(n):
        p = preds[best][i]
        athletes.append({
            "name": names[i], "sex": sexes[i], "score": round(float(total[i]), 1), "label": labels[i],
            "scores": [round(float(s), 1) for s in scores[i]],
            "reps": {k: np.asarray(reps[k][i]).tolist() for k in REPS},
            "logreg": {k: preds[k][i] for k in REPS},
            "prediction": p, "recommended": p in RECOMMENDED, "support": DSS[p],
        })

    eda = [{"name": f"{v['k']} ({v['u']})", "mean": float(X[:, j].mean()),
            "std": float(X[:, j].std()), "min": float(mn[j]), "max": float(mx[j])}
           for j, v in enumerate(VARIABLES)]
    counts = {lv: labels.count(lv) for lv in LEVELS}
    return {"athletes": athletes, "accuracy": acc, "best": best, "eda": eda, "levels": list(LEVELS), "counts": counts}
