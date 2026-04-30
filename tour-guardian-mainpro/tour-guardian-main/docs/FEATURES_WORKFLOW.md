# Tour Guardian - Features & Workflow

Tour Guardian is an elite, high-security safety PWA (Progressive Web App) designed for travelers and explorers. It continuously monitors the user's phone sensors and manages emergency dispatching quietly in the background without needing a dedicated app store installation.

---

## Core Features

1. **Passwordless OTP Authentication**
   * Eliminates the need to remember passwords. Users login strictly via email-dispatched, time-sensitive OTPs (One-Time Passcodes).
2. **Guardian Access Codes**
   * A traveler can securely nominate an Emergency Contact. That contact receives a unique, unguessable 8-character code.
3. **Live Sub-Second Tracking**
   * Uses the HTML5 Geolocation API with high-accuracy parameters. When tracking is active, the app pushes GPS coordinates, battery level, and timestamp data to a MongoDB backend.
4. **WebSocket Dashboard**
   * Emergency Contacts enter their Guardian Code into the Dashboard and receive immediate, live updates of the traveler moving on the map, without needing to refresh the page.
5. **Multi-Trigger SOS Detection**
   * **Manual SOS:** A giant distress button within the PWA.
   * **Impact / Shake Detection:** If the system reads extreme spikes in device motion (via the DeviceMotionEvent API, simulating a >3G impact), it triggers an SOS automatically.
   * **Voice Activation:** If the user shouts recognized distress words ("Help", "Emergency"), the microphone stream detects this and dispatches an alert.
6. **Background Sync**
   * Utilizes Service Workers to batch and sync location data if the user enters a cellular dead zone, ensuring the route history is updated as soon as they reconnect.

---

## System Workflow Pipeline

Here is exactly what happens when the application is used:

### Phase 1: Setup
1. Traveler enters their email & an Emergency Contact email on the Login Page.
2. Backend dispatches an OTP to the traveler.
3. Upon entering the correct OTP, the backend generates a secure `guardianCode`.
4. The system automatically emails the Emergency Contact, briefing them on their role and providing the Code.

### Phase 2: Active Monitoring
1. The traveler opens the Dashboard and starts their journey.
2. The PWA asks for Location, Microphone, and Motion permissions.
3. Every few seconds, the PWA sends a `POST /location` payload to the backend containing coordinates and battery percentage.
4. If the Emergency Contact visits the Guardian Page and enters the code, a WebSocket connects. The backend simply pipes the `POST /location` data straight to the WebSocket, moving the traveler's icon on the Guardian's Leaflet map in real time.

### Phase 3: Emergency Event (SOS Triggered)
1. A trigger event occurs (User hits SOS / Phone senses crash / User screams for help).
2. The PWA sends a high-priority `POST /alerts/sos` request to the backend.
3. The backend executes a Database update changing status to `Active SOS`.
4. The backend broadcasts the SOS flag down the WebSocket to immediately alert the Emergency Contact looking at the map.
5. The backend dispatches a high-priority, critical red HTML Email Alert to the Emergency Contact. This email contains the phone's last known exact coordinates, remaining battery life, and a direct Google Maps routing link.
