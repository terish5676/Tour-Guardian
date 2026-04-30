import os
import requests # Use requests for a simple HTTP call
import json

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "Tour Guardian").strip()
SMTP_USER = os.getenv("SMTP_USER", "onboarding@resend.dev").strip() # Default Resend test email

async def send_email(to_email: str, subject: str, body: str, html_body: str = None):
    if not RESEND_API_KEY:
        print("Warning: RESEND_API_KEY not set. Email not sent.")
        print(f"To: {to_email}\nSubject: {subject}\nBody: {body}")
        return False

    url = "https://api.resend.com/emails"
    headers = {
        "Authorization": f"Bearer {RESEND_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "from": f"{SMTP_FROM_NAME} <{SMTP_USER}>",
        "to": [to_email],
        "subject": subject,
        "text": body,
    }
    
    if html_body:
        payload["html"] = html_body

    try:
        # We use a simple post request for Resend
        response = requests.post(url, headers=headers, data=json.dumps(payload), timeout=10)
        if response.status_code in [200, 201]:
            return True
        else:
            print(f"Resend Error ({response.status_code}): {response.text}")
            return False
    except Exception as e:
        print(f"Error sending email via Resend: {e}")
        return False
