import os
import aiosmtplib
from email.message import EmailMessage

SMTP_SERVER = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
SMTP_PORT = int(os.getenv("SMTP_PORT", "465")) # Changed default to 465
SMTP_USE_STARTTLS = os.getenv("SMTP_STARTTLS", "false" if SMTP_PORT == 465 else "true").strip().lower() in {"1", "true", "yes", "on"}
SMTP_USE_SSL = os.getenv("SMTP_SSL", "true" if SMTP_PORT == 465 else "false").strip().lower() in {"1", "true", "yes", "on"}
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "Tour Guardian").strip()

def _smtp_user() -> str:
    return os.getenv("SMTP_USER", "").strip()

def _smtp_password() -> str:
    raw_password = os.getenv("SMTP_PASS", "").strip().replace(" ", "")
    # Gmail app passwords are always 16 chars (spaces shown in UI).
    # If a trailing typo is present, auto-trim to avoid auth failures.
    if SMTP_SERVER == "smtp.gmail.com" and len(raw_password) > 16:
        print("Warning: SMTP_PASS looks longer than Gmail app password; trimming to first 16 chars.")
        return raw_password[:16]
    return raw_password

async def send_email(to_email: str, subject: str, body: str, html_body: str = None):
    smtp_user = _smtp_user()
    smtp_pass = _smtp_password()

    if not smtp_user or not smtp_pass:
        print("Warning: SMTP_USER or SMTP_PASS not set. Email not sent.")
        print(f"To: {to_email}\nSubject: {subject}\nBody: {body}")
        return False
        
    message = EmailMessage()
    message["From"] = f"{SMTP_FROM_NAME} <{smtp_user}>"
    message["To"] = to_email
    message["Subject"] = subject
    message.set_content(body)
    
    if html_body:
        message.add_alternative(html_body, subtype='html')
    
    try:
        await aiosmtplib.send(
            message,
            hostname=SMTP_SERVER,
            port=SMTP_PORT,
            start_tls=SMTP_USE_STARTTLS,
            use_tls=SMTP_USE_SSL,
            username=smtp_user,
            password=smtp_pass,
        )
        return True
    except Exception as e:
        print(
            "Error sending email "
            f"(host={SMTP_SERVER}, port={SMTP_PORT}, starttls={SMTP_USE_STARTTLS}, ssl={SMTP_USE_SSL}, "
            f"user_set={bool(smtp_user)}, pass_len={len(smtp_pass)}): {e}"
        )
        return False
