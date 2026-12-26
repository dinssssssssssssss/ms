import os
import smtplib
from email.message import EmailMessage

try:
    from celery import Celery
except ImportError:
    Celery = None

broker = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
celery_app = Celery("modsport", broker=broker, backend=broker) if Celery else None


if celery_app:
    @celery_app.task(name="tasks.send_password_reset_email")
    def send_password_reset_email(to_email, reset_url):
        smtp_host = os.environ.get("SMTP_HOST")
        if not smtp_host:
            return {"queued": True, "email_sent": False}

        message = EmailMessage()
        message["Subject"] = "Reset password MODSPORT"
        message["From"] = os.environ.get("SMTP_FROM", os.environ.get("SMTP_USER", "noreply@modsport.local"))
        message["To"] = to_email
        message.set_content(f"Gunakan tautan berikut dalam 15 menit:\n{reset_url}")
        with smtplib.SMTP(smtp_host, int(os.environ.get("SMTP_PORT", "587"))) as smtp:
            smtp.starttls()
            smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            smtp.send_message(message)
        return {"queued": True, "email_sent": True}
