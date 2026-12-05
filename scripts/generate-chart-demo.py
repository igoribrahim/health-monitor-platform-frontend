"""Generate synthetic chart responses without database or network access."""
import json
import sys
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "health-monitor-platform-backend"))
from app.repositories.analytics import Observation
from app.schemas.charts import HeartDay, HeartSeries, HeartTrend
from app.services.charts import sleep_nights, steps_by_source

start = datetime(2026, 9, 1, tzinfo=UTC)
end = start + timedelta(days=30)
sleep = []
steps = []
for day in range(30):
    at = start + timedelta(days=day)
    for category, offset, hours in [("3", 22, 3), ("4", 25, 2), ("5", 27, 2)]:
        sleep.append(Observation(at + timedelta(hours=offset), at + timedelta(hours=offset + hours), "sleep", None, None, category, "synthetic-sleep", "Sono de demonstração", f"{day}-{category}"))
    steps.append(Observation(at, at + timedelta(days=1), "steps", Decimal(4000 + day * 50), "count", str(4000 + day * 50), "synthetic-steps", "Passos de demonstração", str(day)))

def heart(metric: str) -> dict[str, object]:
    base = 58 if metric == "resting_heart_rate" else 70
    return HeartTrend(from_at=start, to_at=end, metric=metric, series=[HeartSeries(source_key="synthetic-heart", source="Sensor de demonstração", points=[HeartDay(date=(start + timedelta(days=d)).date(), count=3, minimum=Decimal(base+d%4), maximum=Decimal(base+20+d%4), mean=Decimal(base+10+d%4), rejected=0) for d in range(30)])]).model_dump(mode="json")

result = {"heart": heart("heart_rate"), "resting": heart("resting_heart_rate"), "sleep": sleep_nights(sleep, start, end).model_dump(mode="json"), "steps": steps_by_source(steps, start, end).model_dump(mode="json")}
Path(__file__).resolve().parents[1].joinpath("src/features/analytics/charts.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
