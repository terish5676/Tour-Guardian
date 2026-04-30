Here is your cleaned version (no emojis, ready to copy):

---

#  Tour Guardian — Elite Traveler Safety

**Tour Guardian** is a real-time traveler safety web application featuring GPS tracking, SOS emergency alerts, and a guardian monitoring system. Built with React + TypeScript (frontend) and FastAPI + MongoDB (backend). 

---

## Table of Contents

* Features
* Tech Stack
* Prerequisites
* Project Structure
* Setup & Installation
* Running the Application
* Usage Guide
* API Endpoints
* Environment Variables

---

## Features

| Feature                  | Description                                                              |
| ------------------------ | ------------------------------------------------------------------------ |
| Email OTP Authentication | Secure login via email-based one-time passcode                           |
| Live GPS Tracking        | Real-time location tracking displayed on an interactive map              |
| SOS Emergency Alerts     | One-tap SOS button sends emergency emails with location & battery info   |
| Violent Trigger          | Automatic SOS detection for high-impact events (crashes/falls)           |
| Voice SOS                | Hands-free emergency trigger by saying "Help" or "Emergency"             |
| Weather Monitoring       | Real-time severe weather alerts (Heat, Storm, Wind) via OpenWeather API  |
| Critical Battery SOS     | Automatic alert sent to guardians when device battery hits 10%           |
| Smart ETA Tracking       | Destination-based tracking with automatic SOS if arrival isn't confirmed |
| Guardian Monitoring      | Emergency contacts can track travelers using a unique guardian code      |
| Responsive Design        | Fully optimized for mobile and desktop browsers                          |
| Vercel Ready             | Configured for seamless full-stack deployment on Vercel                  |

---

## Tech Stack

### Frontend

* React 18 + TypeScript
* Vite
* Tailwind CSS + shadcn/ui
* Leaflet
* React Router
* Sonner
* Framer Motion

### Backend

* FastAPI
* MongoDB (Motor)
* aiosmtplib
* Pydantic

---

## Prerequisites

| Tool    | Version | Download                                             |
| ------- | ------- | ---------------------------------------------------- |
| Node.js | v18+    | [https://nodejs.org/](https://nodejs.org/)           |
| Python  | 3.10+   | [https://www.python.org/](https://www.python.org/)   |
| MongoDB | Any     | [https://www.mongodb.com/](https://www.mongodb.com/) |

---

## Project Structure

```
tour-guardian-main/
├── src/
│   ├── components/ui/
│   ├── contexts/
│   ├── lib/
│   ├── pages/
│   │   ├── LandingPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   └── GuardianPage.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── routes/
│   │   ├── auth.py
│   │   └── alerts.py
│   ├── services/
│   │   └── email.py
│   ├── requirements.txt
│   └── .env
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.ts
└── .env
```

---

## Setup & Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Terishcharantej/tour-guardian.git
cd tour-guardian-mainpro
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

Windows alternative:

```bash
py -m pip install -r requirements.txt
```

---

### 4. Configure Environment Variables

Frontend (.env):

```env
VITE_API_URL="http://localhost:8000"
```

Backend (backend/.env):

```env
MONGO_URI="your_mongodb_connection_string"
SMTP_USER="your_email@gmail.com"
SMTP_PASS="your_gmail_app_password"
OPENWEATHER_API_KEY="your_openweather_api_key"
```

---

## Running the Application

### Terminal 1 — Backend

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Windows:

```bash
py -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

### Terminal 2 — Frontend

```bash
npm run dev
```

---

### Open in Browser

```
http://localhost:8080
```

---

## Deployment (Vercel)

### Requirements

* MongoDB Atlas URI
* Gmail SMTP credentials
* OpenWeather API key

### Steps

1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables:

   * MONGO_URI
   * SMTP_USER
   * SMTP_PASS
   * VITE_API_URL = /api
4. Deploy

---

## Usage Guide

### Traveler

1. Open app
2. Click Sign In
3. Enter email + emergency contact
4. Send OTP
5. Enter OTP (or use 123456 for demo)
6. Access dashboard

Dashboard includes:

* Live map
* SOS button
* Safety score
* Guardian code

---

### Guardian

1. Go to `/guardian`
2. Enter guardian code
3. Start tracking

---

### SOS Alert

* Press SOS button
* Email sent with:

  * GPS location
  * Battery status
  * Timestamp
  * Trigger reason

---

### Advanced Triggers

| Trigger        | Description                          |
| -------------- | ------------------------------------ |
| Violent Impact | Detects >3.0G force and triggers SOS |
| Voice Command  | "Help" or "Emergency" triggers SOS   |
| Weather Alert  | Monitors severe weather conditions   |
| Low Battery    | Sends alert at 10% battery           |

---

## API Endpoints

| Method | Endpoint         | Description  |
| ------ | ---------------- | ------------ |
| GET    | /                | Health check |
| POST   | /auth/send-otp   | Send OTP     |
| POST   | /auth/verify-otp | Verify OTP   |
| POST   | /alerts/sos      | Trigger SOS  |

---

## API Docs

* [http://localhost:8000/docs](http://localhost:8000/docs)
* [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## Environment Variables

### Frontend

| Variable     | Description     |
| ------------ | --------------- |
| VITE_API_URL | Backend API URL |

---

### Backend

| Variable  | Description        |
| --------- | ------------------ |
| MONGO_URI | MongoDB connection |
| SMTP_USER | Email sender       |
| SMTP_PASS | App password       |

---

## Testing

* OTP: 123456
* Guardian Code: Any 8 characters
* Location: Defaults if GPS denied

---

## License

Educational use only


* Make it GitHub “premium README” (badges, UI screenshots, sections)
* Or compress it into a short version for submission
