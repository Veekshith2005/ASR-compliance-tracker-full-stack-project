# ASR Compliance Tracker

A web dashboard for tracking safety/scrutineering readiness gates across an
autonomous vehicle competition team (built around Formula Bharat's ASR
event, but the model generalizes to any scrutineering-style checklist).

This is a working MVP, not a mockup — the backend is a real API you can
hit with curl today, and the frontend is a real React app that talks to it.


## Screenshots

These were captured from the app running locally with the commands in
[section 2](#2-run-it-locally). The data is the seeded 20-gate checklist plus a short demo of
team activity driven through the real API (statuses moved, evidence files uploaded, some gates
approved by the lead, one gate pushed past its due date). The evidence files are placeholder demo
files, not real test records.

### Login

<p align="center"><img src="docs/screenshots/01_login.png" alt="Login page" width="420"></p>

### Dashboard (logged in as the ASR lead)

Overall readiness bar, an overdue alert, and one column per subsystem with its own readiness bar.
Dot colours: green = Approved, amber = Under Review, blue = In Progress, grey = Not Started.

![Dashboard showing overall readiness, overdue alert and subsystem columns](docs/screenshots/02_dashboard_lead.png)

### Gate details: evidence and audit trail

Clicking a gate opens its details. Every status change, evidence upload and approval is written to
the audit trail with a timestamp.

<p align="center">
<img src="docs/screenshots/03_gate_approved_with_evidence_and_audit.png" alt="Approved gate with evidence file and audit trail" width="400">
&nbsp;
<img src="docs/screenshots/04_gate_under_review_lead.png" alt="Gate under review, seen by the lead with Approve available" width="400">
</p>
<p align="center"><em>Left: an approved gate. Right: a gate under review, seen by the lead (Approve is enabled).</em></p>

### Role-based approval

A member (here the Braking owner) sees the same gate, but **Approved** is disabled for them:

![Member view: Approve button disabled](docs/screenshots/06_member_cannot_approve.png)

The rule is enforced by the backend, not just hidden in the UI. Calling the API directly as a member
returns **403** on both the approve endpoint and the generic update endpoint; only the lead's request
succeeds, and overall readiness goes from 35% to 40%:

![curl session: member gets 403, lead approval succeeds](docs/screenshots/term_3_role_enforcement.png)

### Adding a gate

<p align="center"><img src="docs/screenshots/05_new_gate_form.png" alt="New compliance gate form" width="420"></p>

### API documentation (auto-generated at `/docs`)

![Swagger UI listing all API endpoints](docs/screenshots/07_api_docs.png)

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

docs/screenshots/              Screenshots and terminal output used in this README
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

**What you should see** (real output from a fresh run):

![Backend terminal: seed and uvicorn startup](docs/screenshots/term_1_backend.png)

![Frontend terminal: Vite dev server ready](docs/screenshots/term_2_frontend.png)

**Demo login:** `lead@team.com` / `changeme123` (ASR lead — can approve gates).
Other seeded accounts (`braking@team.com`, `sensors@team.com`,
`electrical@team.com`, `software@team.com`, `mechanical@team.com`, all with
the same password) are `member` role and can update status/upload evidence
but cannot approve.

## 3. The dataset — starter gate checklist

`backend/seed.py` seeds 20 gates across five categories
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
  paper trail for scrutineers.

## 5. Deploying

**Database:** swap SQLite for Postgres by setting an environment variable —
no code changes needed:
```bash
export DATABASE_URL="postgresql://user:password@host:5432/asr_tracker"
```
Free-tier options: [Neon](https://neon.tech) or [Supabase](https://supabase.com).

**Backend:** deploy to [Render](https://render.com) as a web service.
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

**Frontend:** deploy to [Vercel](https://vercel.com).
Set the frontend to call your deployed backend URL instead of the dev
proxy (add a `VITE_API_URL` env var and update `api.js`'s `BASE` constant
if you want backend/frontend on different domains).

## 6. What's intentionally left out of this MVP

- WebSocket live updates (nice-to-have, not essential)
- Scheduled overdue-notification job (the API computes overdue status
  live on every request right now, which is enough for a dashboard badge;
  a real cron-triggered email/Slack ping is a good next step)
- Email verification / password reset flow
- Rate limiting on auth endpoints

## 7. Security notes before putting real team data in this

- Change `JWT_SECRET_KEY` before deploying anywhere reachable
- CORS is wide open (`allow_origins=["*"]`) for local dev — restrict it to
  your deployed frontend origin before sharing the link with your team
- Passwords are hashed with PBKDF2-SHA256 (via passlib) — fine for this
  scale; nothing further needed for an MVP

## Author

**Veekshith Gali** · VIT Vellore · [veekshithg1234@gmail.com](mailto:veekshithg1234@gmail.com)
