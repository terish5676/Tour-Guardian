from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, EmailStr, Field
from typing import List, Dict, Any
from services.email import send_email
from database import live_tracking_collection, users_collection
from datetime import datetime
import json

router = APIRouter()


def _escape_html(value: str) -> str:
    return (
        str(value)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&#39;")
    )


def _render_manual_alert_email(user_email: str, location_str: str, maps_link: str, battery_score: int) -> str:
    return f"""
    <div style="font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; background:#f8fafc; padding:24px;">
      <div style="max-width:640px; margin:0 auto; background:#ffffff; border:1px solid #fecaca; border-radius:18px; overflow:hidden; box-shadow:0 20px 45px rgba(15,23,42,0.08);">
        <div style="padding:24px; background:linear-gradient(120deg,#dc2626,#b91c1c);">
          <div style="display:inline-block; padding:8px 12px; border-radius:999px; background:rgba(255,255,255,0.16); color:#ffffff; font-size:11px; letter-spacing:1.2px; font-weight:700;">MANUAL SOS ALERT</div>
          <h1 style="color:#ffffff; margin:14px 0 8px; font-size:28px; line-height:1.2;">Immediate attention required</h1>
          <p style="color:#fee2e2; margin:0; font-size:14px;">A manual distress signal was triggered from Tour Guardian.</p>
        </div>
        <div style="padding:24px;">
          <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:12px; padding:16px; margin-bottom:16px;">
            <p style="margin:0 0 6px; color:#991b1b; font-size:12px; text-transform:uppercase; letter-spacing:1px; font-weight:700;">Traveler</p>
            <p style="margin:0; color:#111827; font-size:18px; font-weight:700;">{_escape_html(user_email)}</p>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:18px;">
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px;">
              <p style="margin:0 0 6px; color:#64748b; font-size:11px; text-transform:uppercase; font-weight:700;">Coordinates</p>
              <p style="margin:0; color:#0f172a; font-size:14px; font-weight:600;">{_escape_html(location_str)}</p>
            </div>
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px;">
              <p style="margin:0 0 6px; color:#64748b; font-size:11px; text-transform:uppercase; font-weight:700;">Battery</p>
              <p style="margin:0; color:#b91c1c; font-size:20px; font-weight:800;">{battery_score}%</p>
            </div>
          </div>
          <a href="{maps_link}" style="display:block; text-align:center; background:#b91c1c; color:#ffffff; text-decoration:none; padding:14px 16px; border-radius:10px; font-weight:700;">Open live location</a>
        </div>
      </div>
    </div>
    """


def _render_battery_alert_email(user_email: str, location_str: str, maps_link: str, battery_score: int) -> str:
    return f"""
    <div style="font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; background:#0f172a; padding:28px;">
      <div style="max-width:640px; margin:0 auto; background:#111827; border:1px solid #f59e0b; border-radius:18px; overflow:hidden;">
        <div style="padding:26px; border-bottom:1px solid rgba(245,158,11,0.35);">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <h1 style="margin:0; color:#f8fafc; font-size:26px;">Low Battery Risk</h1>
            <div style="width:48px; height:24px; border:2px solid #f59e0b; border-radius:4px; position:relative;">
              <div style="position:absolute; top:4px; left:4px; width:{max(8, battery_score // 2)}%; height:12px; background:#f59e0b; border-radius:2px;"></div>
              <div style="position:absolute; right:-6px; top:6px; width:4px; height:8px; background:#f59e0b; border-radius:0 2px 2px 0;"></div>
            </div>
          </div>
          <p style="margin:10px 0 0; color:#cbd5e1;">Battery is critically low and device availability may drop soon.</p>
        </div>
        <div style="padding:24px;">
          <div style="background:#1f2937; border-radius:12px; padding:16px; margin-bottom:12px;">
            <p style="margin:0; color:#9ca3af; font-size:12px;">Traveler</p>
            <p style="margin:6px 0 0; color:#f9fafb; font-size:18px; font-weight:700;">{_escape_html(user_email)}</p>
          </div>
          <div style="display:flex; gap:12px; margin-bottom:16px;">
            <div style="flex:1; background:#1f2937; border-radius:12px; padding:16px;">
              <p style="margin:0; color:#9ca3af; font-size:12px;">Battery level</p>
              <p style="margin:6px 0 0; color:#fbbf24; font-size:24px; font-weight:800;">{battery_score}%</p>
            </div>
            <div style="flex:1; background:#1f2937; border-radius:12px; padding:16px;">
              <p style="margin:0; color:#9ca3af; font-size:12px;">Last coordinates</p>
              <p style="margin:6px 0 0; color:#e5e7eb; font-size:13px; font-weight:600;">{_escape_html(location_str)}</p>
            </div>
          </div>
          <a href="{maps_link}" style="display:inline-block; background:#f59e0b; color:#111827; text-decoration:none; padding:12px 18px; border-radius:10px; font-weight:700;">Open map tracking</a>
        </div>
      </div>
    </div>
    """


def _render_violent_alert_email(user_email: str, location_str: str, maps_link: str, battery_score: int) -> str:
    return f"""
    <div style="font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; background:#0b1020; padding:24px;">
      <div style="max-width:640px; margin:0 auto; background:#111827; border:1px solid #a855f7; border-radius:16px; overflow:hidden;">
        <div style="padding:22px 24px; background:radial-gradient(circle at 10% 20%, rgba(168,85,247,0.35), rgba(17,24,39,0.95)); border-bottom:1px solid rgba(168,85,247,0.3);">
          <h1 style="margin:0; color:#f3e8ff; font-size:26px;">Impact Event Detected</h1>
          <p style="margin:10px 0 0; color:#ddd6fe;">Motion sensors reported a possible crash or sudden fall.</p>
        </div>
        <div style="padding:24px;">
          <div style="padding:14px 16px; border-left:4px solid #a855f7; background:#1f1b2e; border-radius:8px; margin-bottom:16px;">
            <p style="margin:0; color:#e9d5ff; font-size:14px;">Immediate check-in is recommended for {_escape_html(user_email)}.</p>
          </div>
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate; border-spacing:0 10px; margin-bottom:14px;">
            <tr><td style="color:#9ca3af; width:140px; font-size:12px;">Traveler</td><td style="color:#f9fafb; font-weight:700;">{_escape_html(user_email)}</td></tr>
            <tr><td style="color:#9ca3af; width:140px; font-size:12px;">Coordinates</td><td style="color:#f9fafb; font-weight:600;">{_escape_html(location_str)}</td></tr>
            <tr><td style="color:#9ca3af; width:140px; font-size:12px;">Battery</td><td style="color:#fbbf24; font-weight:800;">{battery_score}%</td></tr>
          </table>
          <a href="{maps_link}" style="display:block; text-align:center; background:#7e22ce; color:#ffffff; text-decoration:none; padding:12px; border-radius:10px; font-weight:700;">Inspect incident location</a>
        </div>
      </div>
    </div>
    """


def _render_weather_alert_email(user_email: str, location_str: str, maps_link: str, battery_score: int, condition: str) -> str:
    safe_condition = _escape_html(condition)
    return f"""
    <div style="font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; background:#f0f9ff; padding:24px;">
      <div style="max-width:640px; margin:0 auto; background:#ffffff; border:1px solid #7dd3fc; border-radius:18px; overflow:hidden;">
        <div style="padding:24px; background:linear-gradient(135deg,#06b6d4,#0ea5e9);">
          <h1 style="margin:0; color:#ecfeff; font-size:26px;">Severe Weather Notice</h1>
          <p style="margin:10px 0 0; color:#cffafe; font-size:14px;">Weather conditions around the traveler may require immediate caution.</p>
        </div>
        <div style="padding:24px;">
          <div style="display:flex; align-items:stretch; gap:12px; margin-bottom:14px;">
            <div style="flex:1; background:#ecfeff; border:1px solid #a5f3fc; border-radius:12px; padding:14px;">
              <p style="margin:0; color:#0e7490; font-size:11px; text-transform:uppercase; font-weight:700;">Condition</p>
              <p style="margin:8px 0 0; color:#0c4a6e; font-size:18px; font-weight:700;">{safe_condition}</p>
            </div>
            <div style="flex:1; background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px;">
              <p style="margin:0; color:#64748b; font-size:11px; text-transform:uppercase; font-weight:700;">Battery</p>
              <p style="margin:8px 0 0; color:#0ea5e9; font-size:20px; font-weight:800;">{battery_score}%</p>
            </div>
          </div>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px; margin-bottom:16px;">
            <p style="margin:0 0 6px; color:#64748b; font-size:11px; text-transform:uppercase; font-weight:700;">Traveler and location</p>
            <p style="margin:0; color:#0f172a; font-size:14px;"><strong>{_escape_html(user_email)}</strong><br>{_escape_html(location_str)}</p>
          </div>
          <a href="{maps_link}" style="display:inline-block; background:#0284c7; color:#ffffff; text-decoration:none; padding:12px 18px; border-radius:10px; font-weight:700;">Open weather location</a>
        </div>
      </div>
    </div>
    """

# --- WEBSOCKET MANAGER ---
class ConnectionManager:
    def __init__(self):
        # Maps guardianCode -> list of active connections
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, guardian_code: str):
        await websocket.accept()
        if guardian_code not in self.active_connections:
            self.active_connections[guardian_code] = []
        self.active_connections[guardian_code].append(websocket)

    def disconnect(self, websocket: WebSocket, guardian_code: str):
        if guardian_code in self.active_connections:
            if websocket in self.active_connections[guardian_code]:
                self.active_connections[guardian_code].remove(websocket)
            if not self.active_connections[guardian_code]:
                del self.active_connections[guardian_code]

    async def broadcast_to_guardian(self, guardian_code: str, message: dict):
        if guardian_code in self.active_connections:
            for connection in self.active_connections[guardian_code]:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass

manager = ConnectionManager()

# --- MODELS ---
class SOSAlertRequest(BaseModel):
    userEmail: EmailStr
    ecEmail: EmailStr
    location: dict
    batteryScore: int
    alertType: str = "manual"
    alertData: dict = Field(default_factory=dict)

class LocationUpdateRequest(BaseModel):
    userEmail: EmailStr
    location: dict
    batteryScore: int

class BulkLocationItem(BaseModel):
    location: dict
    timestamp: str

class BulkLocationUpdateRequest(BaseModel):
    userEmail: EmailStr
    locations: List[BulkLocationItem]
    batteryScore: int

# --- ROUTES ---
@router.post("/sos")
async def trigger_sos(request: SOSAlertRequest):
    location_str = f"Lat: {request.location.get('lat', 'Unknown')}, Lng: {request.location.get('lng', 'Unknown')}"
    maps_link = f"https://www.google.com/maps/search/?api=1&query={request.location.get('lat')},{request.location.get('lng')}"

    # 1. Select dedicated template and subject by alert type
    if request.alertType == "battery":
        subject = f"Low Battery Alert | {request.userEmail}"
        title = "BATTERY CRITICAL"
        sos_html = _render_battery_alert_email(request.userEmail, location_str, maps_link, request.batteryScore)
        body_text = f"BATTERY ALERT: {request.userEmail} has low battery ({request.batteryScore}%).\nLocation: {location_str}\nMaps: {maps_link}"
    elif request.alertType == "violent":
        subject = f"Violent Trigger Alert | {request.userEmail}"
        title = "CRASH / IMPACT ALERT"
        sos_html = _render_violent_alert_email(request.userEmail, location_str, maps_link, request.batteryScore)
        body_text = f"IMPACT ALERT: {request.userEmail} may have been in a crash or fall.\nLocation: {location_str}\nMaps: {maps_link}"
    elif request.alertType == "weather":
        subject = f"Weather Alert Added | {request.userEmail}"
        title = "SEVERE WEATHER WARNING"
        condition = request.alertData.get("condition", "Extreme Weather")
        sos_html = _render_weather_alert_email(request.userEmail, location_str, maps_link, request.batteryScore, condition)
        body_text = f"WEATHER ALERT: {condition} reported near {request.userEmail}.\nLocation: {location_str}\nMaps: {maps_link}"
    else:
        # Default: Manual SOS
        subject = f"Manual SOS Alert | {request.userEmail}"
        title = "MANUAL SOS TRIGGERED"
        sos_html = _render_manual_alert_email(request.userEmail, location_str, maps_link, request.batteryScore)
        body_text = f"EMERGENCY SOS: {request.userEmail}\nLocation: {location_str}\nBattery: {request.batteryScore}%\nMaps: {maps_link}"
    
    current_time = datetime.now().strftime("%I:%M:%S %p")
    route_point = {"lat": request.location.get('lat'), "lng": request.location.get('lng'), "time": current_time}
    
    # Store the alert history
    alert_record = {
        "type": request.alertType,
        "title": title,
        "time": current_time,
        "location": request.location,
        "battery": request.batteryScore,
        "data": request.alertData
    }

    # Initialize live tracking data
    await live_tracking_collection.update_one(
        {"email": request.userEmail},
        {
            "$set": {
                "email": request.userEmail,
                "location": request.location,
                "battery": request.batteryScore,
                "status": f"Active {request.alertType.capitalize()} SOS",
                "lastSeen": current_time,
                "safetyScore": 0
            },
            "$push": {
                "route_history": route_point,
                "alerts_history": {
                    "$each": [alert_record],
                    "$slice": -10 # Keep last 10 alerts
                }
            }
        },
        upsert=True
    )

    # Broadcast update to frontend via websockets using guardian code
    user = await users_collection.find_one({"email": request.userEmail})
    if user and "guardianCode" in user:
        tracking_data = await live_tracking_collection.find_one({"email": request.userEmail}, {"_id": 0})
        if tracking_data:
            await manager.broadcast_to_guardian(user["guardianCode"], tracking_data)

    success = await send_email(request.ecEmail, subject, body_text, html_body=sos_html)
    if not success:
        raise HTTPException(
            status_code=502,
            detail="SOS saved, but Gmail rejected or failed the email send. Check SMTP_USER/SMTP_PASS in backend/.env.",
        )
        
    return {"message": "SOS alert sent successfully via email"}

@router.post("/location")
async def update_location(request: LocationUpdateRequest):
    current_time = datetime.now().strftime("%I:%M:%S %p")
    route_point = {"lat": request.location.get('lat'), "lng": request.location.get('lng'), "time": current_time}

    await live_tracking_collection.update_one(
        {"email": request.userEmail},
        {
            "$set": {
                "email": request.userEmail,
                "location": request.location,
                "battery": request.batteryScore,
                "lastSeen": current_time,
            },
            "$push": {
                "route_history": route_point
            },
            "$setOnInsert": {
                "status": "Safe (Tracking)",
                "safetyScore": 100
            }
        },
        upsert=True
    )
    
    user = await users_collection.find_one({"email": request.userEmail})
    if user and "guardianCode" in user:
        tracking_data = await live_tracking_collection.find_one({"email": request.userEmail}, {"_id": 0})
        if tracking_data:
            await manager.broadcast_to_guardian(user["guardianCode"], tracking_data)

    return {"message": "Location updated"}

@router.post("/location/bulk")
async def update_location_bulk(request: BulkLocationUpdateRequest):
    if not request.locations:
        return {"message": "No locations provided"}
        
    # Sort locations by timestamp, take the latest one
    latest_loc = request.locations[-1]
    
    route_points = [{"lat": loc.location.get('lat'), "lng": loc.location.get('lng'), "time": loc.timestamp} for loc in request.locations]

    await live_tracking_collection.update_one(
        {"email": request.userEmail},
        {
            "$set": {
                "email": request.userEmail,
                "location": latest_loc.location,
                "battery": request.batteryScore,
                "lastSeen": latest_loc.timestamp,
            },
            "$push": {
                "route_history": {"$each": route_points}
            },
            "$setOnInsert": {
                "status": "Safe (Tracking)",
                "safetyScore": 100
            }
        },
        upsert=True
    )

    user = await users_collection.find_one({"email": request.userEmail})
    if user and "guardianCode" in user:
        tracking_data = await live_tracking_collection.find_one({"email": request.userEmail}, {"_id": 0})
        if tracking_data:
            await manager.broadcast_to_guardian(user["guardianCode"], tracking_data)

    return {"message": f"Bulk inserted {len(request.locations)} locations"}

@router.get("/live-sos/{guardianCode}")
async def get_live_sos(guardianCode: str):
    user = await users_collection.find_one({"guardianCode": guardianCode})
    if not user:
        raise HTTPException(status_code=404, detail="Invalid guardian code")
    
    tracking_data = await live_tracking_collection.find_one({"email": user["email"]}, {"_id": 0})
    if not tracking_data:
        raise HTTPException(status_code=404, detail="No active tracking data found for this traveler")
    
    return tracking_data

@router.websocket("/ws/live-sos/{guardianCode}")
async def websocket_live_sos(websocket: WebSocket, guardianCode: str):
    await manager.connect(websocket, guardianCode)
    try:
        # Initial send
        user = await users_collection.find_one({"guardianCode": guardianCode})
        if user:
            tracking_data = await live_tracking_collection.find_one({"email": user["email"]}, {"_id": 0})
            if tracking_data:
                await websocket.send_json(tracking_data)
                
        while True:
            # Just keep connection alive and listen
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, guardianCode)
