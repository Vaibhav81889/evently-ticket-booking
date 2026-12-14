import smtplib
from email.message import EmailMessage

from app.core.config import settings


def send_otp_email(*, to_email: str, otp_code: str, purpose: str) -> bool:
    """Send a 6-digit OTP via SMTP when configured; return False in demo mode."""
    if not settings.is_smtp_configured:
        return False

    subject = (
        "Evently — Verify Your Account"
        if purpose == "signup"
        else "Evently — Password Reset Code"
    )
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
    msg["To"] = to_email
    msg.set_content(
        f"Your Evently verification code is: {otp_code}\n\n"
        "This code expires in 5 minutes. If you did not request this, please ignore this email."
    )

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)

    return True
