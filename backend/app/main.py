from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import models
from .database import engine
from .routers import auth_router, gates_router, evidence_router, misc_router

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ASR Compliance Tracker",
    description="Track scrutineering/safety readiness gates for an autonomous "
                 "vehicle competition team (Formula Bharat ASR).",
    version="0.1.0",
)

# Wide-open CORS for local dev / MVP. Tighten to your deployed frontend
# origin before sharing this beyond your own team.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth_router.router)
app.include_router(gates_router.router)
app.include_router(evidence_router.router)
app.include_router(misc_router.router)


@app.get("/health")
def health():
    return {"status": "ok"}
