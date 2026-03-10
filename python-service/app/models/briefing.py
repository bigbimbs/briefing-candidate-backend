from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Briefing(Base):
    __tablename__ = "briefings"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    company_name: Mapped[str] = mapped_column(String(255), nullable=False)
    ticker: Mapped[str] = mapped_column(String(20), nullable=False)
    sector: Mapped[str | None] = mapped_column(String(255), nullable=True)
    analyst_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    generated_at: Mapped[DateTime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    key_points: Mapped[list["BriefingPoint"]] = relationship(
        "BriefingPoint",
        back_populates="briefing",
        cascade="all, delete-orphan",
        order_by="BriefingPoint.ord",
    )
    risks: Mapped[list["BriefingRisk"]] = relationship(
        "BriefingRisk",
        back_populates="briefing",
        cascade="all, delete-orphan",
        order_by="BriefingRisk.ord",
    )
    metrics: Mapped[list["BriefingMetric"]] = relationship(
        "BriefingMetric",
        back_populates="briefing",
        cascade="all, delete-orphan",
    )


class BriefingPoint(Base):
    __tablename__ = "briefing_points"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    briefing_id: Mapped[int] = mapped_column(ForeignKey("briefings.id", ondelete="CASCADE"), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    ord: Mapped[int] = mapped_column(nullable=False, default=0)
    is_risk: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    briefing: Mapped["Briefing"] = relationship("Briefing", back_populates="key_points")

    __table_args__ = (Index("ix_briefing_points_briefing_id", "briefing_id"),)


class BriefingRisk(Base):
    __tablename__ = "briefing_risks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    briefing_id: Mapped[int] = mapped_column(ForeignKey("briefings.id", ondelete="CASCADE"), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    ord: Mapped[int] = mapped_column(nullable=False, default=0)

    briefing: Mapped["Briefing"] = relationship("Briefing", back_populates="risks")

    __table_args__ = (Index("ix_briefing_risks_briefing_id", "briefing_id"),)


class BriefingMetric(Base):
    __tablename__ = "briefing_metrics"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    briefing_id: Mapped[int] = mapped_column(ForeignKey("briefings.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    value: Mapped[str] = mapped_column(String(255), nullable=False)

    briefing: Mapped["Briefing"] = relationship("Briefing", back_populates="metrics")

    __table_args__ = (
        Index("ix_briefing_metrics_briefing_id", "briefing_id"),
        Index("ix_briefing_metrics_briefing_name", "briefing_id", "name", unique=True),
    )
