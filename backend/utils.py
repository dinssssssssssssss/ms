import re


def norm_phone(raw):
    """Normalisasi nomor ke format internasional (+62...). Kosong jika tidak valid."""
    p = re.sub(r"[^\d+]", "", raw or "")
    if p.startswith("00"):
        p = "+" + p[2:]
    if p.startswith("0"):
        p = "+62" + p[1:]
    elif p.startswith("62"):
        p = "+" + p
    return p if re.fullmatch(r"\+\d{8,15}", p) else ""
