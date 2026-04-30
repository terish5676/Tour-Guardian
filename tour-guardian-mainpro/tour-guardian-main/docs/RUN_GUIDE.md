# Tour Guardian - Developer Setup & Run Guide

This document lists what the main files do and provides the exact terminal commands needed to run the app for web or mobile testing.

## Important Files & Architecture

### Backend (Python / FastAPI)
* `backend/main.py`: The entry point for the backend. Starts the API server, configures CORS, and connects the routing.
* `backend/database.py`: Connects to MongoDB to manage "Users" and "Live Tracking" data.
* `backend/routes/auth.py`: Handles OTP login, Email verification, and generates the Emergency Contact Guardian Codes.
* `backend/routes/alerts.py`: Critical file that handles the `POST /sos` trigger, processes continuous `POST /location` updates, and maintains WebSocket connections for real-time dashboard tracking.
* `backend/services/email.py`: The `aiosmtplib` worker that sends all the highly-formatted HTML emails to users and emergency contacts.

### Frontend (React / Vite PWA)
* `vite.config.ts`: Configures the dev server. Specifically, it uses `@vitejs/plugin-basic-ssl` to simulate HTTPS locally, which is **mandatory** for unlocking phone sensors (Geolocation, Microphone, etc).
* `src/pages/DashboardPage.tsx`: The main PWA app for the traveler. It actively grabs GPS, runs the Battery API, and dispatches periodic updates to the backend.
* `src/pages/GuardianPage.tsx`: The portal for Emergency Contacts. Upon entering a Guardian Code, it opens a WebSocket to receive live, sub-second map updates of the traveler.

---

## How to Run for Web (Local Desktop Testing)

To test the application as a normal website on your computer:

1. **Start the Database & Backend:**
   Open a terminal, navigate to the `backend` folder, and configure your `.env` file with MongoDB/SMTP keys.
   ```bash
   cd backend
   python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

2. **Start the Frontend Development Server:**
   Open a *second* terminal in the main folder.
   ```bash
   npm install
   npm run dev
   ```

3. **Access it:**
   Click the `https://localhost:8081` link shown in your terminal. You will get a browser warning saying "Your connection is not private"—click **Advanced** -> **Proceed to localhost**.

---

## How to Run for Mobile (Testing on Your Phone)

To trigger real SOS shakes or use actual mobile GPS, you must connect your phone to the same Wi-Fi network as your computer.

1. **Start Both Servers Setup Above.** Let them run in the background.

2. **Find Your Local IP Address:**
   Open a third terminal (PowerShell) and type:
   ```bash
   ipconfig
   ```
   Look under your Wi-Fi interface for the "IPv4 Address" (e.g., `10.1.180.121`).

3. **Open the Network Port on Windows Firewall (CRITICAL!):**
   If this is your first time, you must allow your phone to talk to your computer. Open PowerShell as Administrator and run:
   ```bash
   New-NetFirewallRule -DisplayName "Tour Guardian App" -Direction Inbound -LocalPort 8000,8081 -Protocol TCP -Action Allow
   ```

4. **Access from Your Phone:**
   Open Safari/Chrome on your phone and go directly to your IP + Port:
   ```text
   https://10.1.180.121:8081
   ```
   *Bypass the security warning the same way you did on desktop. Your phone's sensors will now successfully push SOS signals to your backend.*
