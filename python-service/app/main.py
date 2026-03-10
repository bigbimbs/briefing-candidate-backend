from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.briefings import router as briefings_router
from app.database import engine, Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await engine.dispose()


app = FastAPI(title="Briefing Report API", lifespan=lifespan)
app.include_router(briefings_router)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}
