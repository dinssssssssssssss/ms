import json, secrets
import os

from flask import Blueprint, jsonify, request

from auth import login_required
from db import db

bp = Blueprint("share", __name__, url_prefix="/api")


@bp.post("/share")
@login_required("admin", "pelatih")
def create_share():
    data = request.get_json(silent=True)
    if (
        not isinstance(data, dict)
        or not isinstance(data.get("result"), dict)
        or not isinstance(data.get("notes"), dict)
        or ("bio" in data and not isinstance(data["bio"], list))
    ):
        return jsonify(error="Data share tidak valid."), 400

    sid = secrets.token_urlsafe(6)
    with db() as c:
        c.execute("insert into shares(id, data) values(?,?)", (sid, json.dumps(data)))
    return jsonify(id=sid)


@bp.get("/share/<sid>")
def get_share(sid): 
    row = db().execute("select data from shares where id=?", (sid,)).fetchone()
    if not row:
        return jsonify(error="Tidak ditemukan."), 404
    return jsonify(json.loads(row["data"]))
