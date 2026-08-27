# ASR Compliance Tracker

A web dashboard for tracking safety/scrutineering readiness gates across an
autonomous vehicle competition team (built around Formula Bharat's ASR
event, but the model generalizes to any scrutineering-style checklist).

This is a working MVP, not a mockup — the backend is a real API you can
hit with curl today, and the frontend is a real React app that talks to it.

---

## 1. What's actually here

```
asr-tracker/
├── backend/                   FastAPI + SQLAlchemy + SQLite (Postgres-ready)
│   ├── app/
│   │   ├── main.py            App entrypoint, CORS, static file serving
│   │   ├── models.py          User, Gate, Evidence, AuditLog (SQLAlchemy)
│   │   ├── schemas.py         Pydantic request/response models
│   │   ├── auth.py            JWT auth, password hashing, role dependency
│   │   └── routers/
│   │       ├── auth_router.py     /auth/register, /auth/login, /auth/me
│   │       ├── gates_router.py    CRUD + approve flow for gates
│   │       ├── evidence_router.py File upload endpoints
│   │       └── misc_router.py     /audit-log, /dashboard/summary
│   ├── seed.py                 Seeds demo users + a real 20-gate checklist
│   └── requirements.txt
│
└── frontend/                  React + Tailwind + Vite
    └── src/
        ├── api.js              Thin fetch wrapper, injects JWT
        ├── context/AuthContext.jsx
        ├── pages/Login.jsx
        ├── pages/Dashboard.jsx  Kanban board, readiness bars, overdue alerts
        └── components/
            ├── GateCard.jsx
            ├── CategoryColumn.jsx
            └── GateModal.jsx    Status change, assign, upload evidence, approve, audit trail
```

## 2. Run it locally

**Backend** (needs Python 3.11+):
```bash
cd backend
python -m venv venv && source venv/bin/activate     # optional but recommended
pip install -r requirements.txt
python seed.py            # creates demo users + the 20-gate starter checklist
uvicorn app.main:app --reload --port 8000
```
API docs (auto-generated, useful for testing without the frontend) will be
at `http://127.0.0.1:8000/docs`.

**Frontend** (needs Node 18+), in a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173`. The Vite dev server proxies `/api/*` to the
backend on port 8000 (see `vite.config.js`), so both need to be running.

**Demo login:** `lead@team.com` / `changeme123` (ASR lead — can approve gates).
Other seeded accounts (`braking@team.com`, `sensors@team.com`,
`electrical@team.com`, `software@team.com`, `mechanical@team.com`, all with
the same password) are `member` role and can update status/upload evidence
but cannot approve.

## 3. The dataset — starter gate checklist

`backend/seed.py` seeds 20 gates across the five categories from your spec
(Braking, Sensors, Electrical, Software, Mechanical) — things like AEB
functional test, remote kill-switch wiring inspection, ASSI light state
transitions, watchdog timeout behavior, actuator mounting inspection, etc.

**Important:** this list is a reasonable *starting point* based on the kinds
of items autonomous-vehicle scrutineering commonly inspects (kill-switch,
E-stop, sensor mounting, brake redundancy, state-machine behavior). It is
**not** copied from a current official rulebook. Before competition, you
need to go through the current-year Formula Bharat ASR rulebook line by
line and either edit `seed.py` or add/edit gates directly in the app so the
checklist matches the actual rules for that year. Treat the seed data as
scaffolding, not as compliance advice.

## 4. How the role-based approval works

- Every `Gate` has a `status`: Not Started → In Progress → Under Review → Approved
- Any authenticated user can move a gate through the first three states
- Only a user with `role = lead` can move a gate to **Approved** — this is
  enforced in `gates_router.py` (`require_lead` dependency on the
  `/gates/{id}/approve` endpoint) and also blocked in the general
  `PATCH /gates/{id}` if someone tries to sneak `status: Approved` through
  the generic update endpoint. It's not just a UI-hidden button — a member
  calling the API directly still gets a 403.
- Every status change, approval, and evidence upload writes an
  `AuditLog` row with actor, action, detail, and timestamp — this is your
  paper trail for scrutineers and your "process rigor" interview talking point.

## 5. Deploying (matches your original 3-weekend plan)

**Database:** swap SQLite for Postgres by setting an environment variable —
no code changes needed:
```bash
export DATABASE_URL="postgresql://user:password@host:5432/asr_tracker"
```
Free-tier options: [Neon](https://neon.tech) or [Supabase](https://supabase.com).

**Backend:** deploy to [Render](https://render.com) as a web service.
Since you already have a Render connector available, once you're ready to
deploy I can walk through creating the web service and setting the env vars
directly — just ask.
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Set `DATABASE_URL`, `JWT_SECRET_KEY` (generate a real random secret —
  don't ship the `dev-secret-change-me...` default), and `UPLOAD_DIR` env vars

**File storage caveat:** local filesystem storage for evidence (as currently
implemented) does **not** persist across Render deploys/restarts on the free
tier — the disk is ephemeral. For anything beyond local testing, swap
`evidence_router.py`'s local-disk write for an S3-compatible bucket
(Cloudflare R2 has a generous free tier). The code is structured so that's
a one-function change.

**Frontend:** deploy to [Vercel](https://vercel.com) — you also have a
Vercel connector available; I can help push this directly when you're ready.
Set the frontend to call your deployed backend URL instead of the dev
proxy (add a `VITE_API_URL` env var and update `api.js`'s `BASE` constant
if you want backend/frontend on different domains).

## 6. What's intentionally left out of this MVP (your "weekend 3" polish)

- WebSocket live updates (nice-to-have per your spec, not essential)
- Scheduled overdue-notification job (the API computes overdue status
  live on every request right now, which is enough for a dashboard badge;
  a real cron-triggered email/Slack ping is a good weekend-3 add)
- Email verification / password reset flow
- Rate limiting on auth endpoints

## 7. Security notes before you put real team data in this

- Change `JWT_SECRET_KEY` before deploying anywhere reachable
- CORS is wide open (`allow_origins=["*"]`) for local dev — restrict it to
  your deployed frontend origin before sharing the link with your team
- Passwords are hashed with PBKDF2-SHA256 (via passlib) — fine for this
  scale; nothing further needed for an MVP
