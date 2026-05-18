# WorkDesk — IT Professional Suite

A full-stack web application for IT company professionals operating as BDE, BA, and Project Coordinator.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Tailwind CSS + Vite |
| State | Zustand (auth) + React Query (server state) |
| Backend | Node.js + Express.js |
| Database | PostgreSQL via Prisma ORM |
| Real-time | Socket.IO |
| File Storage | Cloudinary |
| Auth | JWT (access + refresh tokens) |
| Hosting | Frontend → Vercel · Backend → Railway · DB → Supabase |

---

## 📁 Project Structure

```
workdesk/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Full DB schema
│   │   └── seed.js            # Seed data with admin + members
│   ├── src/
│   │   ├── config/
│   │   │   ├── socket.js      # Socket.IO setup + helpers
│   │   │   ├── cloudinary.js  # File upload config
│   │   │   └── cron.js        # Follow-up & demo reminders
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── lead.controller.js
│   │   │   ├── member.controller.js
│   │   │   └── controllers.js # Demo, Doc, Project, Task, Chat, Notif, Reports
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js  # JWT verify + role guards
│   │   │   └── errorMiddleware.js
│   │   ├── routes/            # All route files
│   │   └── index.js           # Express server entry
│   ├── .env.example
│   ├── package.json
│   ├── Dockerfile
│   └── railway.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── layout/
    │   │   │   ├── Layout.tsx         # Sidebar + header
    │   │   │   └── NotificationPanel.tsx
    │   │   └── shared/
    │   │       └── ui.tsx             # Badge, Modal, Avatar, etc.
    │   ├── context/
    │   │   └── authStore.ts           # Zustand auth store
    │   ├── hooks/
    │   │   └── useSocket.ts           # Socket.IO hook
    │   ├── pages/
    │   │   ├── LoginPage.tsx
    │   │   ├── LeadsPage.tsx
    │   │   ├── DemosPage.tsx
    │   │   ├── DocsPage.tsx
    │   │   ├── MembersPage.tsx
    │   │   ├── ProjectsPage.tsx
    │   │   ├── AgilePage.tsx
    │   │   ├── WorkDeskPage.tsx
    │   │   └── ReportsPage.tsx
    │   ├── utils/
    │   │   └── api.ts                 # Axios client + all API helpers
    │   ├── App.tsx                    # Router + protected routes
    │   ├── main.tsx
    │   └── index.css                  # Tailwind + custom theme
    ├── vercel.json
    └── package.json
```

---

## ⚡ Local Setup

### 1. Clone & Install

```bash
git clone https://github.com/your-org/workdesk.git
cd workdesk

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/workdesk"
JWT_SECRET=your_super_secret_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:5173
```

### 3. Setup Database

```bash
cd backend

# Push schema to DB
npx prisma db push

# Or run migrations
npx prisma migrate dev

# Seed with admin + demo data
npm run db:seed
```

### 4. Start Development

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Frontend: http://localhost:5173  
Backend API: http://localhost:5000  
Prisma Studio: `npm run db:studio` → http://localhost:5555

---

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@workdesk.in | Admin@1234 |
| BDE (Ravi Kumar) | ravi@workdesk.in | 15-05-92 |
| BDE (Sunita Rao) | sunita@workdesk.in | 22-08-94 |
| Developer (Karthik) | karthik@workdesk.in | 10-03-95 |

---

## 🚢 Deployment

### Frontend → Vercel

```bash
cd frontend
npm run build

# Deploy via Vercel CLI
npx vercel --prod

# Or connect GitHub repo to Vercel dashboard
# Set env var: VITE_API_URL=https://your-backend.railway.app
```

### Backend → Railway

1. Push to GitHub
2. Create Railway project → "Deploy from GitHub repo"
3. Add environment variables in Railway dashboard
4. Railway auto-detects Dockerfile and deploys

Or via CLI:
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

### Database → Supabase

1. Create project at supabase.com
2. Get connection string from Settings → Database
3. Set `DATABASE_URL` in Railway env vars
4. Run: `railway run npx prisma migrate deploy`

### Cloudinary → File Storage

1. Sign up at cloudinary.com (free tier)
2. Copy Cloud Name, API Key, API Secret
3. Add to Railway env vars

---

## 🔒 Security Features

- JWT access tokens (15m) + refresh tokens (7d) with rotation
- bcrypt password hashing (cost factor 12)
- Role-based route protection (ADMIN vs MEMBER)
- Input validation via express-validator
- Helmet.js security headers
- Rate limiting (100 req/15min)
- Cloudinary file type + size restrictions
- CORS restricted to CLIENT_URL

---

## 📡 API Reference

| Module | Endpoints |
|--------|-----------|
| Auth | POST /api/auth/login, refresh, logout, GET /me |
| Members | GET/POST /api/members, GET/PUT/DELETE /:id |
| Leads | GET/POST /api/leads, GET/PUT/DELETE /:id, POST /:id/followup |
| Demos | GET/POST /api/demos, PUT/DELETE /:id |
| Docs | GET/POST /api/docs, PUT /:id, POST /:id/upload |
| Projects | GET/POST /api/projects, PUT /:id, POST/DELETE /:id/members |
| Tasks | GET/POST /api/projects/:id/tasks, PUT/DELETE /:id/tasks/:taskId |
| Chat | GET/POST /api/chat/:projectId/messages, pin, pinned |
| Notifications | GET /api/notifications, PUT /:id/read, PUT /read-all |
| Reports | GET /api/reports |

---

## 🔔 Real-time Events (Socket.IO)

| Event | Direction | Description |
|-------|-----------|-------------|
| `notification:new` | Server→Client | Push notification |
| `chat:message` | Server→Client | New chat message |
| `join:project` | Client→Server | Join project room |
| `typing:start/stop` | Client→Server | Typing indicator |
| `typing:user/stopped` | Server→Client | Show who's typing |

---

## 📋 Module Summary

### BDE & BA
- **Lead Management** — Full CRUD, kanban/list view, follow-up history, reminders
- **DEMO Management** — Schedule, track, mode (online/offline), status lifecycle
- **Quotation & Docs** — Multi-file uploads, Google Docs links, status workflow

### Project Coordinator
- **Members** — Create with auto-credentials (email + DOB), deactivate, profile photos
- **Projects** — Assign members (with notifications), progress tracking, status lifecycle
- **Agile Board** — Kanban per project, task comments, priority/sprint planning
- **Work Desk** — Real-time chat, file sharing, pinned messages, typing indicators
- **Reports** — Charts (Recharts), project progress, member workload, lead overview

---

## 🛠 Built With

- **React Query** — Server state, caching, auto-refetch
- **Zustand** — Lightweight client state (auth)
- **Socket.IO** — Real-time messaging + notifications
- **Prisma** — Type-safe ORM with migrations
- **Recharts** — Data visualization charts
- **date-fns** — Date formatting
- **react-hot-toast** — Toast notifications
- **Cloudinary** — Cloud file storage

---

*Built for Wizinoa — AI-powered branding & digital marketing*
