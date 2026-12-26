import base64
import hashlib
import os
import re
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
from flask import Blueprint, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from db import db
from utils import norm_phone

JWT_SECRET = os.environ.get("JWT_SECRET", os.environ.get("SECRET_KEY", "ganti-secret-ini"))
JWT_ALGORITHM = "HS256"
bp = Blueprint("auth", __name__, url_prefix="/api")
ROLES = ("admin", "pelatih", "atlet")


def login_required(*roles):
    """Wajib login. Jika roles diisi, hanya role tersebut yang boleh."""
    def deco(f):
        @wraps(f)
        def wrap(*a, **k):
            header = request.headers.get("Authorization", "")
            if not header.startswith("Bearer "):
                return jsonify(error="Silakan login terlebih dahulu."), 401
            try:
                d = jwt.decode(header[7:], JWT_SECRET, algorithms=[JWT_ALGORITHM])
            except jwt.PyJWTError:
                return jsonify(error="Silakan login terlebih dahulu."), 401
            if roles and d["role"] not in roles:
                return jsonify(error="Anda tidak punya akses."), 403
            g.user, g.role = d["username"], d["role"]

            row = db().execute("select is_first_login from users where username=?", (g.user,)).fetchone()
            if row and (row["is_first_login"] if isinstance(row, dict) else bool(row["is_first_login"])):
                allowed = request.endpoint in ("auth.change_password", "auth.profile", "auth.update_profile")
                if not allowed:
                    return jsonify(error="Anda harus mengganti password terlebih dahulu.", isFirstLogin=True), 403
            return f(*a, **k)
        return wrap
    return deco


@bp.post("/login")
def login():
    d = request.get_json(silent=True) or {}
    row = db().execute("select * from users where username=?", ((d.get("username") or "").strip(),)).fetchone()
    if not row or not check_password_hash(row["pw"], d.get("password") or ""):
        return jsonify(error="Username atau password salah."), 401
    now = datetime.now(timezone.utc)
    token = jwt.encode({
        "username": row["username"],
        "role": row["role"],
        "iat": now,
        "exp": now + timedelta(days=7),
    }, JWT_SECRET, algorithm=JWT_ALGORITHM)
    first_login = bool(row["is_first_login"])
    return jsonify(token=token, user=row["username"], role=row["role"], name=row["name"], isFirstLogin=first_login)


@bp.get("/profile")
@login_required()
def profile():
    with db() as c:
        row = c.execute(
            "select name, club, photo, avatar_seed, phone, birth, sex from users where username=?",
            (g.user,),
        ).fetchone()
        if not row:
            return jsonify(error="Akun tidak ditemukan."), 404
        if not row["avatar_seed"]:
            seed = secrets.token_urlsafe(16)
            c.execute("update users set avatar_seed=? where username=?", (seed, g.user))
            return jsonify(name=row["name"], club=row["club"], photo=row["photo"], avatarSeed=seed, phone=row["phone"] or "", birth=row["birth"] or "", sex=row["sex"] or "")
    return jsonify(name=row["name"], club=row["club"], photo=row["photo"], avatarSeed=row["avatar_seed"], phone=row["phone"] or "", birth=row["birth"] or "", sex=row["sex"] or "")


@bp.put("/profile")
@login_required()
def update_profile():
    data = request.get_json(silent=True) or {}
    name = data.get("name")
    club = data.get("club")
    photo = data.get("photo", "")
    avatar_seed = data.get("avatarSeed")

    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 80:
        return jsonify(error="Nama wajib diisi dan maksimal 80 karakter."), 400
    if not isinstance(club, str) or len(club.strip()) > 120:
        return jsonify(error="Nama club maksimal 120 karakter."), 400
    if not isinstance(avatar_seed, str) or not 1 <= len(avatar_seed) <= 100:
        return jsonify(error="Avatar tidak valid."), 400
    if not isinstance(photo, str):
        return jsonify(error="Foto profil tidak valid."), 400
    phone = norm_phone(data.get("phone")) if (data.get("phone") or "").strip() else None
    birth = (data.get("birth") or "").strip()
    sex = (data.get("sex") or "").strip().lower()
    if (data.get("phone") or "").strip() and not phone:
        return jsonify(error="Nomor telepon tidak valid."), 400
    if birth and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", birth):
        return jsonify(error="Format tanggal lahir harus YYYY-MM-DD."), 400
    if sex not in ("", "putra", "putri"):
        return jsonify(error="Jenis kelamin harus putra atau putri."), 400
    if photo:
        match = re.fullmatch(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})", photo)
        if not match:
            return jsonify(error="Foto harus berupa PNG, JPEG, atau WebP."), 400
        try:
            image = base64.b64decode(match.group(2), validate=True)
        except ValueError:
            return jsonify(error="Data foto tidak valid."), 400
        if len(image) > 10_000_000:
            return jsonify(error="Ukuran foto maksimal 10 MB."), 400
        is_png = image.startswith(b"\x89PNG\r\n\x1a\n")
        is_jpeg = image.startswith(b"\xff\xd8\xff")
        is_webp = image.startswith(b"RIFF") and image[8:12] == b"WEBP"
        if not (is_png or is_jpeg or is_webp):
            return jsonify(error="Isi foto tidak sesuai dengan formatnya."), 400

    try:
        with db() as c:
            c.execute(
                "update users set name=?, club=?, photo=?, avatar_seed=?, phone=?, birth=?, sex=? where username=?",
                (name.strip(), club.strip(), photo, avatar_seed, phone, birth, sex, g.user),
            )
    except Exception as exc:
        if "unique" in str(exc).lower() or "integrity" in str(exc).lower():
            return jsonify(error="Nomor telepon sudah dipakai akun lain."), 400
        raise
    return jsonify(name=name.strip(), club=club.strip(), photo=photo, avatarSeed=avatar_seed, phone=phone or "", birth=birth, sex=sex)


@bp.post("/change-password")
@login_required()
def change_password():
    data = request.get_json(silent=True) or {}
    password = data.get("password") or ""
    if len(password) < 8:
        return jsonify(error="Password baru minimal 8 karakter."), 400
    with db() as c:
        c.execute("update users set pw=?, is_first_login=? where username=?", (generate_password_hash(password), False, g.user))
    return jsonify(ok=True, isFirstLogin=False)


@bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    # Balasan dibuat sama untuk akun yang ada maupun tidak demi anti-enumerasi.
    row = db().execute("select username, email from users where lower(email)=?", (email,)).fetchone() if email else None
    if row:
        token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        expires = datetime.now(timezone.utc) + timedelta(minutes=15)
        with db() as c:
            c.execute("delete from password_reset_tokens where username=?", (row["username"],))
            c.execute("insert into password_reset_tokens(token_hash,username,expires_at) values(?,?,?)", (token_hash, row["username"], expires.isoformat()))

        base_url = os.environ.get("FRONTEND_URL", "http://localhost:5001").rstrip("/")
        reset_url = f"{base_url}/reset-password?token={token}"
        try:
            from tasks import celery_app
            if celery_app:
                celery_app.send_task("tasks.send_password_reset_email", args=[row["email"], reset_url])
            else:
                print(f"Reset password token (development only): {token}")
        except Exception:
            print(f"Reset password token (development only): {token}")
    return jsonify(ok=True, message="Jika email terdaftar, tautan reset telah dikirim.")


@bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get("token") or ""
    password = data.get("password") or ""
    if len(password) < 8:
        return jsonify(error="Password baru minimal 8 karakter."), 400
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    row = db().execute("select username, expires_at from password_reset_tokens where token_hash=?", (token_hash,)).fetchone()
    if not row:
        return jsonify(error="Token reset tidak valid atau sudah digunakan."), 400
    try:
        expires = datetime.fromisoformat(str(row["expires_at"]).replace("Z", "+00:00"))
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        expires = datetime.now(timezone.utc) - timedelta(seconds=1)
    if expires <= datetime.now(timezone.utc):
        with db() as c:
            c.execute("delete from password_reset_tokens where token_hash=?", (token_hash,))
        return jsonify(error="Token reset sudah kedaluwarsa."), 400

    with db() as c:
        c.execute("update users set pw=?, is_first_login=? where username=?", (generate_password_hash(password), False, row["username"]))
        c.execute("delete from password_reset_tokens where token_hash=?", (token_hash,))
    return jsonify(ok=True)


@bp.get("/users")
@login_required("admin")
def users():
    rows = db().execute("select username, role, name from users order by role, username").fetchall()
    return jsonify([dict(r) for r in rows])


@bp.post("/users")
@login_required("admin")
def add_user():
    d = request.get_json(silent=True) or {}
    u, role = (d.get("username") or "").strip(), d.get("role")
    email = (d.get("email") or "").strip().lower()
    p = d.get("password") or os.environ.get("DEFAULT_USER_PASSWORD", "admin123")
    if len(u) < 3 or len(p) < 8 or role not in ROLES:
        return jsonify(error="Username min. 3, password min. 8 karakter, dan role harus valid."), 400
    if email and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify(error="Format email tidak valid."), 400
    try:
        with db() as c:
            c.execute(
                "insert into users(username,pw,role,name,email,is_first_login) values(?,?,?,?,?,?)",
                (u, generate_password_hash(p), role, d.get("name") or u, email, True),
            )
    except Exception as exc:
        if "unique" in str(exc).lower() or "integrity" in str(exc).lower():
            return jsonify(error="Username atau email sudah dipakai."), 400
        raise
    return jsonify(ok=True)


@bp.delete("/users/<username>")
@login_required("admin")
def del_user(username):
    if username == g.user:
        return jsonify(error="Tidak bisa menghapus akun sendiri."), 400
    with db() as c:
        c.execute("delete from users where username=?", (username,))
    return jsonify(ok=True)


@bp.get("/athletes")
@login_required("admin", "pelatih")
def athletes():
    rows = db().execute("select username, name from users where role='atlet' order by username").fetchall()
    return jsonify([dict(r) for r in rows])
