from pydantic import BaseModel, Field, field_validator

from app.models.briefing import Briefing, BriefingMetric, BriefingPoint, BriefingRisk


class BriefingMetricCreate(BaseModel):
    name: str
    value: str


class BriefingCreate(BaseModel):
    model_config = {"populate_by_name": True}

    company_name: str = Field(alias="companyName")
    ticker: str = Field(alias="ticker")
    sector: str | None = Field(default=None, alias="sector")
    analyst_name: str | None = Field(default=None, alias="analystName")
    summary: str = Field(alias="summary")
    recommendation: str = Field(alias="recommendation")
    key_points: list[str] = Field(alias="keyPoints")
    risks: list[str] = Field(alias="risks")
    metrics: list[BriefingMetricCreate] | None = Field(default=None, alias="metrics")

    @field_validator("ticker")
    @classmethod
    def ticker_uppercase(cls, v: str) -> str:
        return v.strip().upper() if v else v

    @field_validator("key_points")
    @classmethod
    def at_least_two_key_points(cls, v: list[str]) -> list[str]:
        if len(v) < 2:
            raise ValueError("At least 2 key points are required")
        return v

    @field_validator("risks")
    @classmethod
    def at_least_one_risk(cls, v: list[str]) -> list[str]:
        if len(v) < 1:
            raise ValueError("At least 1 risk is required")
        return v

    @field_validator("metrics")
    @classmethod
    def unique_metric_names(cls, v: list[BriefingMetricCreate] | None) -> list[BriefingMetricCreate] | None:
        if not v:
            return v
        names = [m.name for m in v]
        if len(names) != len(set(names)):
            raise ValueError("Metric names must be unique within the same briefing")
        return v


class BriefingResponseMetric(BaseModel):
    name: str
    value: str


class BriefingResponse(BaseModel):
    id: int
    company_name: str
    ticker: str
    sector: str | None
    analyst_name: str | None
    summary: str
    recommendation: str
    key_points: list[str]
    risks: list[str]
    metrics: list[BriefingResponseMetric]
    generated_at: str | None
    created_at: str

    @classmethod
    def from_model(cls, b: Briefing) -> "BriefingResponse":
        return cls(
            id=b.id,
            company_name=b.company_name,
            ticker=b.ticker,
            sector=b.sector,
            analyst_name=b.analyst_name,
            summary=b.summary,
            recommendation=b.recommendation,
            key_points=[p.content for p in sorted(b.key_points, key=lambda x: (x.ord, x.id))],
            risks=[r.content for r in sorted(b.risks, key=lambda x: (x.ord, x.id))],
            metrics=[BriefingResponseMetric(name=m.name, value=m.value) for m in b.metrics],
            generated_at=b.generated_at.isoformat() if b.generated_at else None,
            created_at=b.created_at.isoformat() if b.created_at else "",
        )
