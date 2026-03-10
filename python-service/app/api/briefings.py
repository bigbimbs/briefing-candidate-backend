from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.briefing import BriefingCreate, BriefingResponse
from app.services.briefing_service import BriefingService
from app.services.report_formatter import format_report_view
from app.templates import render_briefing_report

router = APIRouter(prefix="/briefings", tags=["briefings"])


@router.post("", response_model=BriefingResponse)
async def create_briefing(
    payload: BriefingCreate,
    db: AsyncSession = Depends(get_db),
) -> BriefingResponse:
    service = BriefingService(db)
    briefing = await service.create(payload)
    return BriefingResponse.from_model(briefing)


@router.get("/{briefing_id}", response_model=BriefingResponse)
async def get_briefing(
    briefing_id: int,
    db: AsyncSession = Depends(get_db),
) -> BriefingResponse:
    service = BriefingService(db)
    briefing = await service.get_by_id(briefing_id)
    if not briefing:
        raise HTTPException(status_code=404, detail="Briefing not found")
    return BriefingResponse.from_model(briefing)


@router.post("/{briefing_id}/generate")
async def generate_report(
    briefing_id: int,
    db: AsyncSession = Depends(get_db),
) -> dict:
    service = BriefingService(db)
    briefing = await service.get_by_id(briefing_id)
    if not briefing:
        raise HTTPException(status_code=404, detail="Briefing not found")
    view = format_report_view(briefing)
    html = render_briefing_report(view)
    await service.mark_generated(briefing)
    return {"status": "generated", "briefing_id": briefing_id}


@router.get("/{briefing_id}/html", response_class=HTMLResponse)
async def get_briefing_html(
    briefing_id: int,
    db: AsyncSession = Depends(get_db),
) -> HTMLResponse:
    service = BriefingService(db)
    briefing = await service.get_by_id(briefing_id)
    if not briefing:
        raise HTTPException(status_code=404, detail="Briefing not found")
    if not briefing.generated_at:
        raise HTTPException(
            status_code=400,
            detail="Report not yet generated. Call POST /briefings/{id}/generate first.",
        )
    view = format_report_view(briefing)
    html = render_briefing_report(view)
    return HTMLResponse(content=html)
