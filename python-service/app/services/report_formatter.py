from datetime import datetime, timezone
from typing import Any

from app.models.briefing import Briefing


def format_report_view(briefing: Briefing) -> dict[str, Any]:
    """Transform stored briefing into a report-friendly view model."""
    key_points = [p.content for p in briefing.key_points]
    risks = [r.content for r in briefing.risks]
    metrics = [{"name": m.name, "value": m.value} for m in briefing.metrics]
    report_title = f"Briefing Report: {briefing.company_name} ({briefing.ticker})"
    generated_at = datetime.now(timezone.utc)
    return {
        "report_title": report_title,
        "company_name": briefing.company_name,
        "ticker": briefing.ticker,
        "sector": briefing.sector or "",
        "analyst_name": briefing.analyst_name or "",
        "summary": briefing.summary,
        "recommendation": briefing.recommendation,
        "key_points": key_points,
        "risks": risks,
        "metrics": metrics,
        "generated_at": generated_at.strftime("%Y-%m-%d %H:%M UTC"),
    }
