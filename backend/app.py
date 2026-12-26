from pathlib import Path

from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parent / ".env")

from flask import Flask, jsonify, request

from auth import bp as auth_bp, login_required
from db import init
from ml import analyze
from records import bp as records_bp
from share import bp as share_bp
from login_methods import bp as login_bp
from report import bp as report_bp
from variables import VARIABLES

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
app = Flask(__name__, static_folder=str(DIST), static_url_path="")
for bp in (auth_bp, login_bp, records_bp, share_bp, report_bp):
    app.register_blueprint(bp)
init()


@app.errorhandler(Exception)
def on_error(e):
    # semua error di /api dikembalikan sebagai JSON agar frontend bisa menampilkannya
    if request.path.startswith("/api"):
        app.logger.exception(e)
        code = e.code if isinstance(getattr(e, "code", None), int) else 500
        return jsonify(error=str(e)), code
    raise e


@app.get("/")
@app.get("/reset-password")
def index():
    return app.send_static_file("index.html")


@app.get("/api/variables")
def variables():
    return jsonify(VARIABLES)


@app.post("/api/analyze")
@login_required("admin", "pelatih")
def run_analysis():
    rows = (request.get_json(silent=True) or {}).get("rows", [])
    if len(rows) < 6:
        return jsonify(error="Minimal 6 atlet."), 400
    try:
        names = [r.get("name") or f"Atlet {i + 1}" for i, r in enumerate(rows)]
        values = [[float(x) for x in r["values"]] for r in rows]
        sexes = [r.get("sex") for r in rows]
        if any(len(v) != len(VARIABLES) for v in values):
            raise ValueError
    except (KeyError, TypeError, ValueError):
        return jsonify(error="Data tidak lengkap atau tidak valid."), 400
    return jsonify(analyze(names, values, sexes))


if __name__ == "__main__":
    app.run(debug=True, port=5001)
