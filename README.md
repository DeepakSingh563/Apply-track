# ApplyTrack

> **Never lose track of an opportunity.**

ApplyTrack is a full-stack job and internship application management platform (**MERN Stack + Chrome Extension MV3**) designed for college students, fresh graduates, and job seekers.

Save opportunities directly while browsing LinkedIn, Internshala, Naukri, Wellfound, or company career sites — then organize stages, deadlines, follow-ups, and real progress analytics from one centralized dashboard.

---

## Architecture

```text
Apply-Tracker/
├── backend/       # Node.js + Express + MongoDB/Mongoose REST API (MVC + Services)
├── frontend/      # React + Vite + Tailwind CSS + Recharts Web Dashboard
├── extension/     # Chrome Manifest V3 Extension (Zero-build ES modules)
└── package.json   # Root convenience scripts
```

---

## Key Features (v1.0 MVP)

- **Secure Authentication** — Registration, login, bcrypt password hashing, JWT access tokens, **refresh token rotation with reuse detection**, HttpOnly cookies for web, and token-storage flow for the Chrome extension.
- **Dashboard** — Live database statistics (saved, submitted, in progress, interviews, offers, rejected, upcoming deadlines, pending follow-ups), recent applications, upcoming activities, and quick actions.
- **Application Management (CRUD)** — Manual entry, full detail view, edit/delete with confirmation, activity timeline on every status change, and server-side search, filtering, sorting, and pagination.
- **Duplicate Detection** — Normalizes job URLs (strips tracking params and canonicalizes LinkedIn job links) to prevent accidental duplicates across both web and extension.
- **Chrome Extension (Manifest V3)** — Minimal permissions (`storage`, `activeTab`, `scripting`, `notifications`), 3-tier best-effort extraction (JSON-LD → platform adapters → generic DOM/OpenGraph fallback), editable fields before saving, and zero data sent until you click Save.
- **Reminders** — Linked deadline and follow-up reminders auto-synced with application dates, plus custom reminders, overdue/upcoming filtering, completion toggles, and optional browser notifications.
- **Analytics** — Real MongoDB aggregations for overview KPIs, status distribution, applications over time (`7d`, `30d`, `90d`, `6M`), platform breakdown, and job type distribution.
- **Privacy & Settings** — Profile management, preferred roles/locations, timezone, notification preferences, password change, and full cascading account deletion.

---

## Getting Started

### Prerequisites

- **Node.js** >= 18
- **MongoDB** (Atlas connection string or local MongoDB instance)
- **Google Chrome** (for loading the extension in Developer Mode)

### 1. Configure & Start Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MONGO_URI and strong random JWT secrets
npm run dev
```

The API runs on `http://localhost:5000` (health check: `GET /api/v1/health`).

### 2. Start Frontend Web App

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The dashboard runs on `http://localhost:5173` (Vite proxies `/api` to `http://localhost:5000`).

### 3. Load the Chrome Extension

1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `extension/` folder.
4. Click the ApplyTrack extension icon and sign in with the same account used on the web dashboard.
5. *(Optional)* Click the gear icon inside the popup to point to a deployed backend API and dashboard URL.

---

## API Reference (`/api/v1`)

| Module | Method & Endpoint | Description |
|---|---|---|
| Auth | `POST /auth/register` | Register a new user |
| Auth | `POST /auth/login` | Login and receive access + refresh tokens |
| Auth | `POST /auth/refresh` | Rotate refresh token and issue new access token |
| Auth | `POST /auth/logout` | Revoke refresh token session |
| Auth | `GET /auth/me` | Get authenticated user profile |
| Auth | `PATCH /auth/me` | Update profile & preferences |
| Auth | `PATCH /auth/password` | Change password and revoke existing sessions |
| Auth | `DELETE /auth/me` | Delete account and all associated data |
| Applications | `POST /applications` | Create application (enforces duplicate check) |
| Applications | `GET /applications` | Paginated list with search, filter & sort |
| Applications | `GET /applications/check-duplicate?url=...` | Normalized URL duplicate check |
| Applications | `GET /applications/:id` | Get application + activities + reminders |
| Applications | `PATCH /applications/:id` | Update application details |
| Applications | `PATCH /applications/:id/status` | Update status and log activity |
| Applications | `DELETE /applications/:id` | Delete application and linked records |
| Dashboard | `GET /dashboard/stats` | Aggregated KPI counts |
| Dashboard | `GET /dashboard/recent` | Latest applications |
| Dashboard | `GET /dashboard/upcoming` | Upcoming reminders & active interviews |
| Reminders | `POST /reminders` | Create reminder |
| Reminders | `GET /reminders` | List reminders (`pending`, `overdue`, `upcoming`, `completed`, `all`) |
| Reminders | `PATCH /reminders/:id` | Update or reschedule reminder |
| Reminders | `PATCH /reminders/:id/complete` | Toggle reminder completion |
| Reminders | `DELETE /reminders/:id` | Delete reminder |
| Analytics | `GET /analytics/overview` | Summary KPIs, response rate & job types |
| Analytics | `GET /analytics/status` | Status distribution |
| Analytics | `GET /analytics/trends?range=30d` | Submission trends over time |
| Analytics | `GET /analytics/sources` | Source platform distribution |

---

## Testing

Backend integration tests run against an in-memory MongoDB server (`mongodb-memory-server`) and cover URL normalization, authentication & refresh token reuse detection, CRUD, duplicate detection, cross-user isolation, reminders, dashboard stats, and analytics:

```bash
cd backend
npm test
```

---

## Environment Variables

### `backend/.env`

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/applytrack
MONGO_DB_NAME=applytrack
JWT_ACCESS_SECRET=replace_with_a_strong_access_secret_min_32_chars
JWT_REFRESH_SECRET=replace_with_a_strong_refresh_secret_min_32_chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
EXTENSION_ID=
```

### `frontend/.env`

```env
VITE_API_BASE_URL=/api/v1
```

---

## Deployment

- **Database:** MongoDB Atlas
- **Backend:** Render / Railway / Fly.io (set `NODE_ENV=production`, `CLIENT_URL`, `EXTENSION_ID`, `MONGO_URI`, and strong JWT secrets)
- **Frontend:** Vercel (set `VITE_API_BASE_URL=https://your-api-domain/api/v1`)
- **Extension:** Update default URLs or configure them in the popup gear settings, update `host_permissions` for your production API origin, zip `extension/`, and publish to the Chrome Web Store.
