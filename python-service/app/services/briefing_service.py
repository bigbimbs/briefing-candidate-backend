from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.briefing import Briefing, BriefingMetric, BriefingPoint, BriefingRisk
from app.schemas.briefing import BriefingCreate


class BriefingService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create(self, payload: BriefingCreate) -> Briefing:
        briefing = Briefing(
            company_name=payload.company_name,
            ticker=payload.ticker,
            sector=payload.sector,
            analyst_name=payload.analyst_name,
            summary=payload.summary,
            recommendation=payload.recommendation,
        )
        self.db.add(briefing)
        await self.db.flush()
        for i, content in enumerate(payload.key_points):
            self.db.add(
                BriefingPoint(briefing_id=briefing.id, content=content, ord=i, is_risk=False)
            )
        for i, content in enumerate(payload.risks):
            self.db.add(BriefingRisk(briefing_id=briefing.id, content=content, ord=i))
        if payload.metrics:
            for m in payload.metrics:
                self.db.add(
                    BriefingMetric(briefing_id=briefing.id, name=m.name, value=m.value)
                )
        await self.db.flush()
        loaded = await self.get_by_id(briefing.id)
        assert loaded is not None
        return loaded

    async def get_by_id(self, briefing_id: int) -> Briefing | None:
        result = await self.db.execute(
            select(Briefing)
            .where(Briefing.id == briefing_id)
            .options(
                selectinload(Briefing.key_points),
                selectinload(Briefing.risks),
                selectinload(Briefing.metrics),
            )
        )
        return result.scalar_one_or_none()

    async def mark_generated(self, briefing: Briefing) -> None:
        briefing.generated_at = datetime.now(timezone.utc)
        self.db.add(briefing)
        await self.db.flush()
