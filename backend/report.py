from flask import Blueprint, g, jsonify, request, send_file

# macOS Homebrew native libraries are not always in the default dyld search path.
if __import__("sys").platform == "darwin":
    import os

    for variable in ("DYLD_LIBRARY_PATH", "DYLD_FALLBACK_LIBRARY_PATH"):
        existing = os.environ.get(variable, "")
        os.environ[variable] = "/opt/homebrew/lib" + ((":" + existing) if existing else "")
from jinja2 import Environment, FileSystemLoader, select_autoescape
from pathlib import Path
from io import BytesIO

from auth import login_required

bp = Blueprint("report", __name__, url_prefix="/api")
TEMPLATES = Path(__file__).resolve().parent / "templates"
jinja = Environment(loader=FileSystemLoader(str(TEMPLATES)), autoescape=select_autoescape(["html", "xml"]))


def make_pdf(data):
    athletes = data.get("athletes", [])
    context = {
        "nama_user": data.get("nama_user") or g.user,
        "skor_ml": data.get("skor_ml", "-"),
        "kesimpulan": data.get("kesimpulan", "-"),
        "athletes": athletes,
    }

    try:
        from weasyprint import HTML

        html = jinja.get_template("report.html").render(**context)
        output = BytesIO()
        HTML(string=html, base_url=str(TEMPLATES)).write_pdf(target=output)
        output.seek(0)
        return output
    except (ImportError, OSError, ModuleNotFoundError):
        pass

    # Fallback PDF generator for systems where WeasyPrint's native GTK libraries are unavailable.
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    output = BytesIO()
    document = SimpleDocTemplate(output, pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm,
                                 topMargin=18 * mm, bottomMargin=18 * mm)
    styles = getSampleStyleSheet()
    story = [
        Paragraph("Laporan Scouting Badminton", styles["Title"]),
        Spacer(1, 5 * mm),
        Paragraph(f"Nama user: {context['nama_user']}", styles["Normal"]),
        Paragraph(f"Skor ML: {context['skor_ml']}", styles["Normal"]),
        Paragraph(f"Kesimpulan: {context['kesimpulan']}", styles["Normal"]),
        Spacer(1, 5 * mm),
    ]
    table_data = [["Atlet", "Skor", "Performa", "Status"]]
    for athlete in athletes:
        table_data.append([
            str(athlete.get("name", "-")),
            str(athlete.get("score", "-")),
            str(athlete.get("prediction", "-")),
            "Direkomendasikan" if athlete.get("recommended") else "Tidak direkomendasikan",
        ])
    table = Table(table_data, repeatRows=1, colWidths=[55 * mm, 25 * mm, 55 * mm, 45 * mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#ecfdf5")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(table)
    document.build(story)
    output.seek(0)
    return output


@bp.post("/reports/pdf")
@bp.post("/pdf")
@login_required()
def report_pdf():
    data = request.get_json(silent=True) or {}
    try:
        pdf = make_pdf(data)
    except Exception as exc:
        return jsonify(error=f"Gagal membuat PDF: {exc}"), 500
    return send_file(pdf, mimetype="application/pdf", as_attachment=True, download_name="laporan-modsport.pdf")
