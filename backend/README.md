# PantaPariksha AI — Backend

Agricultural decision-support REST API for the PantaPariksha AI React application.

> **No authentication required** — single-user local deployment.

---

## Quick Start

### 1. Prerequisites
- Node.js ≥ 18
- MongoDB Community Server running locally on port 27017
  - Download: https://www.mongodb.com/try/download/community

### 2. Install dependencies
```bash
cd backend
npm install
```

### 3. Configure environment
```bash
# Copy example and edit if needed (defaults work for local dev)
copy .env.example .env
```

### 4. Start the backend
```bash
# Development (auto-restart on file changes)
npm run dev

# Production
npm start
```

The server starts at: **http://localhost:5000**

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check + DB status |
| GET/PUT/DELETE | `/api/farm` | Farm profile |
| GET | `/api/dashboard` | Aggregated dashboard data |
| GET/POST | `/api/crop-planner` | Active crop plan |
| GET | `/api/crop-planner/recommendations` | AI crop recommendations |
| GET | `/api/crop-planner/defaults/:cropId` | Default costs by crop |
| POST | `/api/stress-test/calculate` | Live stress calculation |
| POST | `/api/stress-test/save` | Save stress scenario |
| GET | `/api/stress-test/history` | Saved stress tests |
| GET/PUT | `/api/land-planner` | Land allocation plan |
| POST | `/api/land-planner/validate` | Validate allocation |
| GET/POST/DELETE | `/api/decisions/:passportId` | Decision Passport |
| GET/PUT | `/api/crop-tracker` | Tracker metadata |
| POST | `/api/crop-tracker/entries` | Add expense entry |
| PUT | `/api/crop-tracker/sync` | Sync all entries |
| DELETE | `/api/crop-tracker/entries/:id` | Delete entry |
| POST | `/api/chat` | AI chat (Telugu + English) |
| GET/DELETE | `/api/chat/history` | Chat history |
| POST | `/api/tts` | Text-to-speech (optional) |

---

## Optional: Gemini AI Chat

Add your Gemini API key to `.env` for real AI responses:
```
GEMINI_API_KEY=your_key_here
```
Without it, the chat uses deterministic rule-based agricultural knowledge covering 6 crops, soil types, irrigation, pests, MSP prices, and market advice in both Telugu and English.

---

## Optional: Google Cloud TTS

For server-side TTS (better Telugu voice quality):
```
GOOGLE_APPLICATION_CREDENTIALS=./gcloud-credentials.json
```
Without it, the `/api/tts` endpoint returns HTTP 503 and the frontend automatically falls back to browser `SpeechSynthesis`.

---

## Running Both Frontend + Backend

Open **two terminals**:

**Terminal 1 — Backend:**
```powershell
cd c:\wisper\backend
npm run dev
```

**Terminal 2 — Frontend:**
```powershell
cd c:\wisper\frontend
npm run dev
```

Frontend: http://localhost:5173  
Backend: http://localhost:5000

---

## Offline Mode

The frontend works fully offline using `localStorage` even when the backend is not running. When the backend is available, data is automatically synced.
