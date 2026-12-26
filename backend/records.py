import json

from flask import Blueprint, g, jsonify, request

from auth import login_required
from db import db

bp = Blueprint("records", __name__, url_prefix="/api/records")
ALL = {"admin", "pelatih", "atlet"}
STAFF = {"admin", "pelatih"}


RULES = {
    "jadwal":  (ALL, STAFF, False),   
    "periode": (ALL, STAFF, False),   
    "catatan": (ALL, STAFF, True),    # catatan latihan (atlet hanya melihat catatan tentang dirinya)
    "absensi": (ALL, ALL, True),      # atlet mengisi sendiri, atlet hanya melihat miliknya
    "diskusi": (ALL, ALL, False),     # forum diskusi
    "kas":     ({"admin"}, {"admin"}, False),   # cashflow
    "club":    (ALL, ALL, False),   # rating club
}


def check(kind, mode):
    rule = RULES.get(kind)
    if not rule:
        return None, (jsonify(error="Jenis data tidak dikenal."), 404)
    if g.role not in (rule[0] if mode == "r" else rule[1]):
        return None, (jsonify(error="Anda tidak punya akses."), 403)
    return rule, None


@bp.get("/<kind>")
@login_required()
def list_records(kind):
    rule, err = check(kind, "r")
    if err:
        return err
    out = []
    for row in db().execute("select * from records where kind=? order by id desc", (kind,)):
        d = json.loads(row["data"])
        if rule[2] and g.role == "atlet" and d.get("atlet") != g.user:
            continue
        out.append({**d, "id": row["id"], "author": row["author"], "created": row["created"][:16]})
    return jsonify(out)


@bp.post("/<kind>")
@login_required()
def create_record(kind):
    rule, err = check(kind, "w")
    if err:
        return err
    d = {k: v for k, v in (request.get_json(silent=True) or {}).items() if k not in ("id", "author", "created")}
    if rule[2] and g.role == "atlet":
        d["atlet"] = g.user
    with db() as c:
        c.execute("insert into records(kind, author, data) values(?,?,?)", (kind, g.user, json.dumps(d)))
    return jsonify(ok=True)


@bp.delete("/<kind>/<int:rid>")
@login_required()
def delete_record(kind, rid):
    _, err = check(kind, "w")
    if err:
        return err
    row = db().execute("select author from records where id=? and kind=?", (rid, kind)).fetchone()
    if not row:
        return jsonify(error="Tidak ditemukan."), 404
    if g.role != "admin" and row["author"] != g.user:
        return jsonify(error="Hanya pembuat atau admin yang boleh menghapus."), 403
    with db() as c:
        c.execute("delete from records where id=?", (rid,))
    return jsonify(ok=True)
