import pytest
from httpx import AsyncClient


SAMPLE_BRIEFING = {
    "companyName": "Acme Holdings",
    "ticker": "ACME",
    "sector": "Industrial Technology",
    "analystName": "Jane Doe",
    "summary": "Acme is benefiting from strong enterprise demand.",
    "recommendation": "Monitor for margin expansion.",
    "keyPoints": [
        "Revenue grew 18% year-over-year.",
        "Management raised full-year guidance.",
    ],
    "risks": ["Top two customers account for 41% of revenue."],
    "metrics": [
        {"name": "Revenue Growth", "value": "18%"},
        {"name": "Operating Margin", "value": "22.4%"},
    ],
}


@pytest.mark.asyncio
async def test_create_briefing(client: AsyncClient) -> None:
    r = await client.post("/briefings", json=SAMPLE_BRIEFING)
    assert r.status_code == 200
    data = r.json()
    assert data["company_name"] == "Acme Holdings"
    assert data["ticker"] == "ACME"
    assert data["id"] is not None
    assert len(data["key_points"]) == 2
    assert len(data["risks"]) == 1
    assert len(data["metrics"]) == 2


@pytest.mark.asyncio
async def test_create_briefing_ticker_uppercase(client: AsyncClient) -> None:
    payload = {**SAMPLE_BRIEFING, "ticker": "acme"}
    r = await client.post("/briefings", json=payload)
    assert r.status_code == 200
    assert r.json()["ticker"] == "ACME"


@pytest.mark.asyncio
async def test_create_briefing_validation_key_points(client: AsyncClient) -> None:
    payload = {**SAMPLE_BRIEFING, "keyPoints": ["only one"]}
    r = await client.post("/briefings", json=payload)
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_create_briefing_validation_risks(client: AsyncClient) -> None:
    payload = {**SAMPLE_BRIEFING, "risks": []}
    r = await client.post("/briefings", json=payload)
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_create_briefing_validation_duplicate_metrics(client: AsyncClient) -> None:
    payload = {
        **SAMPLE_BRIEFING,
        "metrics": [
            {"name": "Revenue Growth", "value": "18%"},
            {"name": "Revenue Growth", "value": "20%"},
        ],
    }
    r = await client.post("/briefings", json=payload)
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_get_briefing(client: AsyncClient) -> None:
    create_r = await client.post("/briefings", json=SAMPLE_BRIEFING)
    assert create_r.status_code == 200
    bid = create_r.json()["id"]
    r = await client.get(f"/briefings/{bid}")
    assert r.status_code == 200
    assert r.json()["id"] == bid
    assert r.json()["company_name"] == "Acme Holdings"


@pytest.mark.asyncio
async def test_get_briefing_not_found(client: AsyncClient) -> None:
    r = await client.get("/briefings/99999")
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_generate_and_get_html(client: AsyncClient) -> None:
    create_r = await client.post("/briefings", json=SAMPLE_BRIEFING)
    assert create_r.status_code == 200
    bid = create_r.json()["id"]
    gen_r = await client.post(f"/briefings/{bid}/generate")
    assert gen_r.status_code == 200
    html_r = await client.get(f"/briefings/{bid}/html")
    assert html_r.status_code == 200
    assert "text/html" in html_r.headers.get("content-type", "")
    assert "Acme Holdings" in html_r.text
    assert "Executive Summary" in html_r.text


@pytest.mark.asyncio
async def test_get_html_before_generate(client: AsyncClient) -> None:
    create_r = await client.post("/briefings", json=SAMPLE_BRIEFING)
    bid = create_r.json()["id"]
    r = await client.get(f"/briefings/{bid}/html")
    assert r.status_code == 400
