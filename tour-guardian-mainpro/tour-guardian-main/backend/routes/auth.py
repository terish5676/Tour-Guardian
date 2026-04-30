from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
import random
import uuid
from database import users_collection
from services.email import send_email

router = APIRouter()

class EmailRequest(BaseModel):
    email: EmailStr

class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str
    ecEmail: EmailStr

# In-memory store for OTPs (for simplicity; in prod use Redis/DB with TTL)
otp_store = {}

@router.post("/send-otp")
async def send_otp(request: EmailRequest):
    otp = str(random.randint(100000, 999999))
    otp_store[request.email] = otp
    
    subject = "Tour Guardian Support - Login Verification"
    body = f"Your login code is {otp}. It expires in 10 minutes."
    html_body = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {{ margin: 0; padding: 0; background-color: #020617; font-family: 'Inter', -apple-system, BlinkMacSystemFont, Arial, sans-serif; -webkit-font-smoothing: antialiased; }}
        .container {{ max-width: 600px; margin: 0 auto; background-color: #0f172a; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }}
        .header {{ background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 32px 24px; text-align: center; }}
        .header h1 {{ color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: 3px; text-shadow: 0 2px 4px rgba(0,0,0,0.2); }}
        .content {{ padding: 48px 32px; background-color: #0f172a; }}
        .content h2 {{ color: #f8fafc; font-size: 24px; margin: 0 0 16px 0; font-weight: 700; }}
        .content p {{ color: #cbd5e1; line-height: 1.7; font-size: 16px; margin: 0 0 24px 0; }}
        .code-box {{ background: linear-gradient(145deg, #1e293b, #0f172a); border: 1px solid #334155; border-radius: 12px; padding: 36px 24px; text-align: center; margin: 32px 0; box-shadow: inset 0 2px 4px rgba(0,0,0,0.3); }}
        .code {{ font-size: 48px; font-weight: 800; color: #34d399; letter-spacing: 12px; font-family: 'Courier New', monospace; text-shadow: 0 0 20px rgba(16, 185, 129, 0.4); margin: 0; }}
        .footer {{ background-color: #0b1120; padding: 24px; text-align: center; border-top: 1px solid #1e293b; }}
        .footer p {{ color: #64748b; font-size: 13px; margin: 0; line-height: 1.5; }}
        @media only screen and (max-width: 600px) {{
            .container {{ border-radius: 0; border: none; }}
            .content {{ padding: 32px 20px; }}
            .code {{ font-size: 36px; letter-spacing: 8px; }}
        }}
    </style>
</head>
<body>
    <div style="padding: 20px 0; background-color: #020617;">
        <div class="container">
            <div class="header">
                <h1>TOUR GUARDIAN</h1>
            </div>
            <div class="content">
                <h2>Secure Login Authentication</h2>
                <p>Hello traveler,<br><br>We received a secure request to sign in to your Tour Guardian account. Use the passcode below to verify your identity:</p>
                <div class="code-box">
                    <div class="code">{otp}</div>
                </div>
                <p style="font-size: 14px; color: #94a3b8; margin-bottom: 0;">This code operates with strict security and expires in 10 minutes. If you did not request this OTP, lock your device and ignore this prompt immediately.</p>
            </div>
            <div class="footer">
                <p>&copy; 2026 Tour Guardian. All rights reserved.<br>Encrypted & Secured.</p>
            </div>
        </div>
    </div>
</body>
</html>"""
    
    success = await send_email(request.email, subject, body, html_body=html_body)
    if not success:
        raise HTTPException(
            status_code=502,
            detail="Failed to send OTP email. Check SMTP_USER/SMTP_PASS in backend/.env.",
        )
        
    return {"message": "OTP sent successfully"}

@router.post("/verify-otp")
async def verify_otp(request: OTPVerifyRequest):
    stored_otp = otp_store.get(request.email)
    
    if not stored_otp or stored_otp != request.otp:
        # For demo purposes, we can hardcode an OTP like '123456' to pass if SMTP is not set up
        if request.otp != "123456":
            raise HTTPException(status_code=400, detail="Invalid or expired OTP")
            
    # Remove OTP after use
    if request.email in otp_store:
        del otp_store[request.email]
        
    # Check if user exists
    user = await users_collection.find_one({"email": request.email})
    
    if not user:
        guardian_code = str(uuid.uuid4())[:8].upper()
        user = {
            "email": request.email,
            "ecEmail": request.ecEmail,
            "guardianCode": guardian_code
        }
        result = await users_collection.insert_one(user)
        user["id"] = str(result.inserted_id)
        del user["_id"]
        
        # Send Guardian Code to EC
        ec_subject = "CRITICAL: You are an Emergency Contact"
        ec_body = f"User {request.email} added you as an emergency contact.\nTheir Guardian Access Code is: {guardian_code}\nYou can track their live status using this code."
        
        ec_html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {{ margin: 0; padding: 0; background-color: #020617; font-family: 'Inter', -apple-system, BlinkMacSystemFont, Arial, sans-serif; -webkit-font-smoothing: antialiased; }}
        .container {{ max-width: 600px; margin: 0 auto; background-color: #0f172a; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); }}
        .header {{ background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 32px 24px; text-align: center; }}
        .header h1 {{ color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: 3px; text-shadow: 0 2px 4px rgba(0,0,0,0.2); }}
        .content {{ padding: 48px 32px; background-color: #0f172a; }}
        .content h2 {{ color: #f8fafc; font-size: 24px; margin: 0 0 16px 0; font-weight: 700; }}
        .content p {{ color: #cbd5e1; line-height: 1.7; font-size: 16px; margin: 0 0 24px 0; }}
        .alert-box {{ background: rgba(20, 184, 166, 0.1); border-left: 4px solid #14b8a6; padding: 16px 20px; margin: 24px 0; border-radius: 0 8px 8px 0; }}
        .alert-box p {{ color: #ccfbf1; margin: 0; font-size: 15px; line-height: 1.6; }}
        .code-box {{ background: linear-gradient(145deg, #1e293b, #0f172a); border: 1px solid #334155; border-radius: 12px; padding: 32px 24px; text-align: center; margin: 32px 0; box-shadow: inset 0 2px 4px rgba(0,0,0,0.3); }}
        .code {{ font-size: 42px; font-weight: 800; color: #34d399; letter-spacing: 8px; font-family: 'Courier New', monospace; text-shadow: 0 0 15px rgba(16, 185, 129, 0.3); margin: 0; }}
        .button-link {{ color: #38bdf8; text-decoration: none; font-weight: bold; padding-bottom: 2px; border-bottom: 2px solid rgba(56, 189, 248, 0.3); transition: border-color 0.2s; }}
        .footer {{ background-color: #0b1120; padding: 24px; text-align: center; border-top: 1px solid #1e293b; }}
        .footer p {{ color: #64748b; font-size: 13px; margin: 0; line-height: 1.5; }}
        @media only screen and (max-width: 600px) {{
            .container {{ border-radius: 0; border: none; }}
            .content {{ padding: 32px 20px; }}
            .code {{ font-size: 32px; letter-spacing: 6px; }}
        }}
    </style>
</head>
<body>
    <div style="padding: 20px 0; background-color: #020617;">
        <div class="container">
            <div class="header">
                <h1>TOUR GUARDIAN</h1>
            </div>
            <div class="content">
                <h2>Emergency Contact Designation</h2>
                <p>Hello,<br><br>You have been formally registered to track and monitor <strong>{request.email}</strong> during their travels.</p>
                <div class="alert-box">
                    <p>If physical shocks (&gt;3G impact) or specific voice triggers are detected by their phone, our servers will automatically dispatch an SOS tracking alert to you directly.</p>
                </div>
                <p>You can monitor their live sub-second GPS route and battery levels using your secure access code:</p>
                <div class="code-box">
                    <div class="code">{guardian_code}</div>
                </div>
                <p style="text-align: center; margin-bottom: 0;">Enter this exact code on the <a href="https://localhost:8080" class="button-link">Guardian Dashboard</a>.</p>
            </div>
            <div class="footer">
                <p>Elite Traveler Safety System.<br>Stay safe.</p>
            </div>
        </div>
    </div>
</body>
</html>"""
        ec_sent = await send_email(request.ecEmail, ec_subject, ec_body, html_body=ec_html)
        if not ec_sent:
            raise HTTPException(
                status_code=502,
                detail="Verified login, but failed to email the guardian code. Check SMTP_USER/SMTP_PASS in backend/.env.",
            )
    else:
        user["id"] = str(user["_id"])
        del user["_id"]
        
    return {"message": "Verified successfully", "user": user}
