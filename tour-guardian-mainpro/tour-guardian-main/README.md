# 🛡️ Tour Guardian — Elite Traveler Safety

**Tour Guardian** is a real-time traveler safety web application featuring GPS tracking, SOS emergency alerts, and a guardian monitoring system. Built with React + TypeScript (frontend) and FastAPI + MongoDB (backend).

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Project Structure](#-project-structure)
- [Setup & Installation](#-setup--installation)
- [Running the Application](#-running-the-application)
- [Usage Guide](#-usage-guide)
- [API Endpoints](#-api-endpoints)
- [Environment Variables](#-environment-variables)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Email OTP Authentication** | Secure login via email-based one-time passcode |
| **Live GPS Tracking** | Real-time location tracking displayed on an interactive map |
| **SOS Emergency Alerts** | One-tap SOS button sends emergency emails with location & battery info |
| **Violent Trigger** | Automatic SOS detection for high-impact events (crashes/falls) |
| **Voice SOS** | Hands-free emergency trigger by saying "Help" or "Emergency" |
| **Weather Monitoring** | Real-time severe weather alerts (Heat, Storm, Wind) via OpenWeather API |
| **Critical Battery SOS** | Automatic alert sent to guardians when device battery hits 10% |
| **Smart ETA Tracking** | Destination-based tracking with automatic SOS if arrival isn't confirmed |
| **Guardian Monitoring** | Emergency contacts can track travelers using a unique guardian code |
| **Responsive Design** | Fully optimized for mobile and desktop browsers |
| **Vercel Ready** | Configured for seamless full-stack deployment on Vercel |

---

## 🛠️ Tech Stack

### Frontend
- **React 18** + **TypeScript**
- **Vite** (dev server & bundler)
- **Tailwind CSS** + **shadcn/ui** components
- **Leaflet** (interactive maps)
- **React Router** (client-side routing)
- **Sonner** (toast notifications)
- **Framer Motion** (animations)

### Backend
- **FastAPI** (Python web framework)
- **MongoDB** via **Motor** (async driver)
- **aiosmtplib** (async email sending)
- **Pydantic** (data validation)

---

## 📦 Prerequisites

Make sure you have the following installed:

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | v18+ | [nodejs.org](https://nodejs.org/) |
| **Python** | 3.10+ | [python.org](https://www.python.org/) |
| **MongoDB** | Any (or use MongoDB Atlas) | [mongodb.com](https://www.mongodb.com/) |

---

## 📁 Project Structure

```
tour-guardian-main/
├── src/                        # Frontend source code
│   ├── components/ui/          # Reusable UI components (Button, Card, Input, etc.)
│   ├── contexts/               # React contexts (AuthContext)
│   ├── lib/                    # Utilities & API client
│   ├── pages/                  # Page components
│   │   ├── LandingPage.tsx     # Home page with features & CTA
│   │   ├── LoginPage.tsx       # Email + OTP authentication
│   │   ├── DashboardPage.tsx   # Traveler dashboard with map & SOS
│   │   └── GuardianPage.tsx    # Guardian tracking view
│   ├── App.tsx                 # Main app with routing
│   ├── main.tsx                # React entry point
│   └── index.css               # Global styles & Tailwind config
├── backend/                    # Backend API
│   ├── main.py                 # FastAPI app entry point
│   ├── database.py             # MongoDB connection
│   ├── routes/
│   │   ├── auth.py             # OTP send/verify & user registration
│   │   └── alerts.py           # SOS alert endpoint
│   ├── services/
│   │   └── email.py            # Email sending via SMTP
│   ├── requirements.txt        # Python dependencies
│   └── .env                    # Backend environment variables
├── index.html                  # HTML entry point
├── package.json                # Node.js dependencies & scripts
├── vite.config.ts              # Vite configuration
├── tailwind.config.ts          # Tailwind CSS configuration
└── .env                        # Frontend environment variables
```

---

## 🚀 Setup & Installation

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

> **Windows note:** If `pip` is not recognized, use `py -m pip install -r requirements.txt`

### 4. Configure Environment Variables

#### Frontend (`.env` in root)

```env
VITE_API_URL="http://localhost:8000"
```

#### Backend (`backend/.env`)

```env
MONGO_URI="your_mongodb_connection_string"
SMTP_USER="your_email@gmail.com"
SMTP_PASS="your_gmail_app_password"
OPENWEATHER_API_KEY="your_openweather_api_key"
```

> **Gmail App Password:** Go to [Google Account Security](https://myaccount.google.com/security) → 2-Step Verification → App Passwords → Generate one for "Mail".
> If Gmail returns `535 5.7.8 Username and Password not accepted`, generate a fresh app password and update
> `SMTP_PASS`. The backend strips spaces automatically, so either `abcd efgh ijkl mnop` or `abcdefghijklmnop`
> is accepted.

---

## ▶️ Running the Application

You need **two terminal windows** — one for the backend and one for the frontend.

### Terminal 1 — Start Backend Server

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

> **Windows alternative:** `py -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload`

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete.
```

### Terminal 2 — Start Frontend Dev Server

```bash
npm run dev
```

You should see:
```
VITE v5.x.x  ready in XXX ms

  ➜  Local:   http://localhost:8080/
```

### 🎉 Open the App

Open your browser and go to: **http://localhost:8080**

## ☁️ Deployment (Vercel)

Tour Guardian is optimized for **Vercel** deployment using Python Serverless Functions.

### 1. Requirements
- A **MongoDB Atlas** URI (not localhost).
- Gmail SMTP credentials.
- OpenWeather API key.

### 2. Deployment Steps
1. Push your code to a GitHub repository.
2. Connect the repository to **Vercel**.
3. Add the following **Environment Variables** in the Vercel dashboard:
   - `MONGO_URI`: Your remote MongoDB Atlas connection string.
   - `SMTP_USER`: Your Gmail address.
   - `SMTP_PASS`: Your Gmail App Password.
   - `VITE_API_URL`: Set to `/api`.
4. Deploy! Vercel will automatically detect the `vercel.json` and build both the React frontend and the FastAPI backend.

---

## 📖 Usage Guide

### As a Traveler

1. Go to **http://localhost:8080**
2. Click **"Get Started"** or **"Sign In"**
3. Enter your **email** and your **emergency contact's email**
4. Click **"Send Verification Code"**
5. Enter the OTP from your email (or use **`123456`** for demo)
6. Click **"Verify & Continue"**
7. You'll be taken to your **Dashboard** with:
   - 📍 **Live Map** showing your GPS location
   - 🔴 **SOS Button** to send emergency alerts
   - 📊 **Safety Score** based on battery, GPS, and network
   - 🔑 **Guardian Code** to share with your emergency contact

### As a Guardian (Emergency Contact)

1. Go to **http://localhost:8080/guardian**
2. Enter the **Guardian Code** shared by the traveler
3. Click **"Start Tracking"**
4. View the traveler's:
   - Live location on map
   - Battery level
   - Safety score
   - Last update time

### SOS Emergency Alert

1. On the Dashboard, press the **red SOS button**
2. An email is sent to your emergency contact with:
   - Your current GPS coordinates
   - Battery status
   - Timestamp
   - **Reason for trigger** (Manual, Violent, Battery, or Weather)

### Advanced Safety Triggers

| Trigger | How it Works |
|---------|--------------|
| **Violent Impact** | If the phone detects a sudden force (>3.0 Gs), a 10s countdown starts. If not cancelled, an SOS is sent. |
| **Voice Command** | Saying "Help" or "Emergency" while the dashboard is open will instantly trigger the SOS. |
| **Weather Alert** | The system monitors your local weather every 15 minutes. Severe conditions (Storms, >40°C Heat, >50km/h Wind) trigger alerts. |
| **Low Battery** | If your phone hits 10% battery while you are out, an automatic notification is sent to your Guardian. |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | API health check |
| `POST` | `/auth/send-otp` | Send OTP to user's email |
| `POST` | `/auth/verify-otp` | Verify OTP & create/login user |
| `POST` | `/alerts/sos` | Trigger SOS alert email |

### API Documentation

Once the backend is running, visit:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

---

## 🔐 Environment Variables

### Frontend (`.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:8000` |

### Backend (`backend/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGO_URI` | MongoDB connection string | Yes |
| `SMTP_USER` | Gmail address for sending emails | Yes |
| `SMTP_PASS` | Gmail app password | Yes |

---

## 🧪 Demo / Testing

- **Demo OTP:** Use `123456` as the OTP code if email delivery isn't configured
- **Guardian Code:** Any 8-character code works in the guardian tracker for demo purposes
- **Location:** If GPS permission is denied, the app defaults to an approximate location

---

## 📄 License

This project is for educational purposes.
