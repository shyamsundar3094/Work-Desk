# WorkDesk — Deployment Guide

## Option A: Deploy to Production (Recommended)

### Step 1 — Supabase (PostgreSQL Database)
1. Go to https://supabase.com → New project
2. Name: `workdesk-db` → Set a strong DB password
3. Settings → Database → **Connection string (URI)** → copy it
4. Looks like: `postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres`

### Step 2 — Cloudinary (File Storage)
1. Go to https://cloudinary.com → Free account
2. Dashboard → copy **Cloud name**, **API Key**, **API Secret**

### Step 3 — Deploy Backend to Railway
1. Go to https://railway.app → New Project → Deploy from GitHub repo
2. Select your repo → choose `backend/` as root directory
3. Add Environment Variables:

```
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres
JWT_SECRET=generate-32-char-random-string-here
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=another-32-char-random-string-here
JWT_REFRESH_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=https://your-app.vercel.app
NODE_ENV=production
PORT=5000
```

4. Railway auto-detects Dockerfile → deploys
5. After deploy, open Railway shell and run:
   ```
   npx prisma migrate deploy
   node prisma/seed.js
   ```
6. Copy your Railway URL: `https://workdesk-backend.up.railway.app`

### Step 4 — Deploy Frontend to Vercel
1. Go to https://vercel.com → New Project → Import GitHub repo
2. Set root directory: `frontend`
3. Framework preset: **Vite**
4. Add Environment Variables:
   ```
   VITE_API_URL=https://workdesk-backend.up.railway.app
   ```
5. Deploy → get your URL: `https://workdesk.vercel.app`
6. Go back to Railway → update `CLIENT_URL` to your Vercel URL → redeploy

---

## Option B: Run Locally

### Prerequisites
- Node.js 18+
- PostgreSQL (local or Supabase free tier)
- Cloudinary account (free tier)

### Steps

```bash
# 1. Clone and setup
git clone https://github.com/your-org/workdesk.git
cd workdesk
chmod +x setup.sh start-dev.sh
./setup.sh

# 2. Configure backend
nano backend/.env
# Fill in: DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, CLOUDINARY_*

# 3. Setup database
cd backend
npx prisma db push
npm run db:seed

# 4. Start both servers
cd ..
./start-dev.sh
```

Open: http://localhost:5173

---

## Default Login Credentials

| Role  | Email                  | Password    |
|-------|------------------------|-------------|
| Admin | admin@workdesk.in      | Admin@1234  |
| BDE   | ravi@workdesk.in       | 15-05-92    |
| BDE   | sunita@workdesk.in     | 22-08-94    |
| Dev   | karthik@workdesk.in    | 10-03-95    |
| Dev   | divya@workdesk.in      | 05-11-96    |
| QA    | arun@workdesk.in       | 18-07-93    |

---

## Generate Secure JWT Secrets

```bash
# Run this to generate secrets:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Run twice — one for JWT_SECRET, one for JWT_REFRESH_SECRET.

---

## Environment Variables Reference

### Backend (backend/.env)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Access token secret (min 32 chars) |
| `JWT_EXPIRES_IN` | Access token expiry (e.g. `15m`) |
| `JWT_REFRESH_SECRET` | Refresh token secret (min 32 chars) |
| `JWT_REFRESH_EXPIRES_IN` | Refresh expiry (e.g. `7d`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `CLIENT_URL` | Frontend URL for CORS |
| `PORT` | Server port (default: 5000) |
| `NODE_ENV` | `development` or `production` |

### Frontend (frontend/.env)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |

---

## CI/CD — GitHub Actions

The `.github/workflows/deploy.yml` file auto-deploys on push to `main`.

Required GitHub Secrets:
- `VERCEL_TOKEN` — from Vercel account settings
- `VERCEL_ORG_ID` — from Vercel project settings
- `VERCEL_PROJECT_ID` — from Vercel project settings
- `RAILWAY_TOKEN` — from Railway account settings
- `VITE_API_URL` — your Railway backend URL

---

## Tech Stack Summary

```
Frontend:  React 18 + TypeScript + Vite + Tailwind CSS
State:     Zustand (auth) + TanStack React Query (server state)
Backend:   Node.js + Express.js
Database:  PostgreSQL + Prisma ORM
Realtime:  Socket.IO (chat + notifications)
Files:     Cloudinary
Auth:      JWT (15m access + 7d refresh, auto-rotation)
Hosting:   Vercel (frontend) + Railway (backend) + Supabase (DB)
CI/CD:     GitHub Actions
```
