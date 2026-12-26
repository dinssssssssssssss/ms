"""Metode login tambahan: OTP nomor telepon + login sosial (Google, Facebook).

Keamanan:
- Kode OTP acak 6 digit (secrets), disimpan sebagai HMAC-SHA256 + salt acak (bukan teks asli),
  berlaku 5 menit, maks. 5 percobaan, jeda kirim ulang 60 detik. Balasan sama untuk nomor
  terdaftar maupun tidak (anti-enumerasi).
- Login sosial: token diverifikasi ke server provider; akun hanya ditautkan ke user yang sudah ada
  (email terverifikasi). Bila SOCIAL_AUTO_CREATE=1, akun baru dibuat dengan password acak 32 byte
  yang di-hash + salt (werkzeug), sehingga tidak ada password yang bisa ditebak.
"""
import hashlib
import hmac
import json
import os
import secrets
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

import jwt
from flask import Blueprint, jsonify, request
from werkzeug.security import generate_password_hash

from auth import JWT_ALGORITHM, JWT_SECRET
from db import db
from utils import norm_phone

bp = Blueprint("login_methods", __name__, url_prefix="/api")
OTP_TTL, OTP_RESEND, OTP_MAX_TRIES = 300, 60, 5  # detik, detik, percobaan


class NotConfigured(Exception):
    pass


def now():
    return datetime.now(timezone.utc)


def issue(row):
    t = now()
    token = jwt.encode({"username": row["username"], "role": row["role"], "iat": t, "exp": t + timedelta(days=7)},
                       JWT_SECRET, algorithm=JWT_ALGORITHM)
    return jsonify(token=token, user=row["username"], role=row["role"], name=row["name"], isFirstLogin=bool(row["is_first_login"]))


def digest(salt, code):
    return hmac.new(JWT_SECRET.encode(), (salt + code).encode(), hashlib.sha256).hexdigest()


def send_sms(phone, text):
    """Kirim SMS lewat gateway HTTP (SMS_WEBHOOK_URL). Tanpa gateway: dicetak di log server (mode dev)."""
    url = os.environ.get("SMS_WEBHOOK_URL")
    if not url:
        print(f"[DEV] SMS ke {phone}: {text}")
        return
    headers = {"Content-Type": "application/json"}
    if os.environ.get("SMS_WEBHOOK_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["SMS_WEBHOOK_TOKEN"]
    urllib.request.urlopen(urllib.request.Request(url, json.dumps({"to": phone, "message": text}).encode(), headers), timeout=10)


@bp.post("/otp/request")
def otp_request():
    phone = norm_phone((request.get_json(silent=True) or {}).get("phone"))
    if not phone:
        return jsonify(error="Nomor telepon tidak valid."), 400
    out = {"ok": True, "message": "Jika nomor terdaftar, kode OTP telah dikirim.", "expiresIn": OTP_TTL}
    code = f"{secrets.randbelow(10**6):06d}"
    with db() as c:
        user = c.execute("select username from users where phone=?", (phone,)).fetchone()
        old = c.execute("select sent_at from otp_codes where phone=?", (phone,)).fetchone()
        if old and (now() - datetime.fromisoformat(old["sent_at"])).total_seconds() < OTP_RESEND:
            return jsonify(error="Tunggu sebentar sebelum meminta kode baru."), 429
        salt = secrets.token_hex(8)
        c.execute("delete from otp_codes where phone=?", (phone,))
        c.execute("insert into otp_codes(phone,code_hash,salt,expires_at,sent_at,attempts) values(?,?,?,?,?,?)",
                  (phone, digest(salt, code), salt, (now() + timedelta(seconds=OTP_TTL)).isoformat(), now().isoformat(), 0))
    if user:  # nomor tak terdaftar tetap dibuatkan baris (kode tak dikirim) agar respons tak bisa dibedakan
        try:
            send_sms(phone, f"Kode OTP MODSPORTS Anda: {code}. Berlaku 5 menit. Jangan bagikan kode ini.")
        except Exception as exc:
            print(f"Gagal mengirim SMS: {exc}")
        if os.environ.get("OTP_DEV_ECHO") == "1":
            out["devCode"] = code
    return jsonify(out)


@bp.post("/otp/verify")
def otp_verify():
    d = request.get_json(silent=True) or {}
    phone, code = norm_phone(d.get("phone")), str(d.get("code") or "")
    bad = (jsonify(error="Kode OTP salah atau sudah kedaluwarsa."), 401)
    with db() as c:
        row = c.execute("select * from otp_codes where phone=?", (phone,)).fetchone() if phone else None
        if not row:
            return bad
        if datetime.fromisoformat(row["expires_at"]) <= now() or row["attempts"] >= OTP_MAX_TRIES:
            c.execute("delete from otp_codes where phone=?", (phone,))
            return bad
        if not hmac.compare_digest(row["code_hash"], digest(row["salt"], code)):
            c.execute("update otp_codes set attempts=attempts+1 where phone=?", (phone,))
            return bad
        c.execute("delete from otp_codes where phone=?", (phone,))
        user = c.execute("select * from users where phone=?", (phone,)).fetchone()
    return issue(user) if user else bad


def http_json(url):
    with urllib.request.urlopen(url, timeout=8) as r:
        return json.load(r)


def verify_google(token):
    cid = os.environ.get("GOOGLE_CLIENT_ID")
    if not cid:
        raise NotConfigured("GOOGLE_CLIENT_ID")
    d = http_json("https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode({"id_token": token}))
    if d.get("aud") != cid or str(d.get("email_verified")).lower() != "true":
        raise ValueError("token tidak valid")
    return d["sub"], (d.get("email") or "").lower(), d.get("name", "")


def verify_facebook(token):
    app_id, secret = os.environ.get("FACEBOOK_APP_ID"), os.environ.get("FACEBOOK_APP_SECRET")
    if not (app_id and secret):
        raise NotConfigured("FACEBOOK_APP_ID / FACEBOOK_APP_SECRET")
    dbg = http_json("https://graph.facebook.com/debug_token?" + urllib.parse.urlencode(
        {"input_token": token, "access_token": f"{app_id}|{secret}"}))["data"]
    if not dbg.get("is_valid") or str(dbg.get("app_id")) != app_id:
        raise ValueError("token tidak valid")
    me = http_json("https://graph.facebook.com/me?" + urllib.parse.urlencode(
        {"fields": "id,name,email", "access_token": token}))
    return me["id"], (me.get("email") or "").lower(), me.get("name", "")


PROVIDERS = {"google": verify_google, "facebook": verify_facebook}


@bp.post("/oauth/<provider>")
def oauth_login(provider):
    if provider in ("instagram", "twitter"):
        return jsonify(error=f"Login {provider} belum tersedia: perlu aplikasi terdaftar dan persetujuan dari {provider}."), 501
    verifier = PROVIDERS.get(provider)
    if not verifier:
        return jsonify(error="Provider tidak dikenal."), 404
    try:
        uid, email, name = verifier((request.get_json(silent=True) or {}).get("token") or "")
    except NotConfigured as exc:
        return jsonify(error=f"Login {provider} belum dikonfigurasi di server ({exc})."), 501
    except Exception:
        return jsonify(error="Token login tidak valid."), 401

    with db() as c:
        link = c.execute("select username from oauth_accounts where provider=? and uid=?", (provider, uid)).fetchone()
        user = c.execute("select * from users where username=?", (link["username"],)).fetchone() if link else None
        if not user and email:
            user = c.execute("select * from users where lower(email)=?", (email,)).fetchone()
            if user:
                c.execute("insert into oauth_accounts(provider,uid,username) values(?,?,?)", (provider, uid, user["username"]))
        if not user and email and os.environ.get("SOCIAL_AUTO_CREATE") == "1":
            username = f"{provider}_{secrets.token_hex(4)}"
            random_pw = generate_password_hash(secrets.token_urlsafe(32))  # acak + hash + salt
            c.execute("insert into users(username,pw,role,name,email,is_first_login) values(?,?,?,?,?,?)",
                      (username, random_pw, "atlet", name or username, email, False))
            c.execute("insert into oauth_accounts(provider,uid,username) values(?,?,?)", (provider, uid, username))
            user = c.execute("select * from users where username=?", (username,)).fetchone()
    if not user:
        return jsonify(error="Akun belum terdaftar. Hubungi admin untuk dibuatkan akun."), 403
    return issue(user)
