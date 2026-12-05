"""Generate deterministic synthetic contracts using existing pure backend services."""
import json
from collections import defaultdict
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

from app.repositories.analytics import MetricFacts, Observation
from app.schemas.analytics import HealthSummary
from app.services.analytics import activity_summary, data_quality, indicator, weight_trend

start = datetime(2026, 9, 1, tzinfo=UTC)
evaluated = datetime(2026, 10, 1, 12, tzinfo=UTC)
records: list[Observation] = []


def add(metric: str, at: datetime, value: str, unit: str | None, source: str,
        duration: timedelta = timedelta()) -> Observation:
    normalized = None if metric == "sleep" else Decimal(value).quantize(Decimal("0.000000000001"))
    item = Observation(at, at + duration, metric, normalized, unit, value, source,
                       source, f"synthetic-{len(records):04d}")
    records.append(item)
    return item


for day, value in [(0,"74"),(3,"73.8"),(6,"73.9"),(9,"73.3"),(13,"73.1"),(17,"72.8"),(20,"73"),(24,"72.7"),(28,"72.4")]:
    add("weight", start+timedelta(days=day,hours=8), value,"kg","Balança de demonstração")
for day in range(30):
    if day in [6,14,22]:
        continue
    at=start+timedelta(days=day)
    partial=day in [2,11,20]
    add("steps",at+timedelta(hours=10 if partial else 0),str(0 if day==7 else 5800+(day*173)%3600),"count","Pulseira de demonstração",timedelta(hours=2 if partial else 24))
    if day in [4,17,29]:
        add("steps",at,"4200","count","Telefone de demonstração",timedelta(days=1))
for day,value in [(1,"65"),(8,"64"),(15,"63"),(22,"64"),(28,"62")]:
    add("resting_heart_rate",start+timedelta(days=day,hours=7),value,"bpm","Pulseira de demonstração")
for index in range(40):
    add("heart_rate",start+timedelta(hours=index*17),str(65+index%8),"bpm","Pulseira de demonstração")
for day in [13,16,19]:
    add("sleep",datetime(2026,8,day,0,tzinfo=UTC),"HKCategoryValueSleepAnalysisAsleepCore",None,"Pulseira de demonstração",timedelta(hours=1))
by_metric: dict[str,list[Observation]]=defaultdict(list)
for item in records:by_metric[item.metric].append(item)
facts=[]
for metric,items in by_metric.items():
    facts.append(MetricFacts(metric,len(items),min(r.start_at for r in items),max(r.end_at for r in items),max(r.start_at for r in items),len({r.source_key for r in items}),len({r.start_at.date() for r in items}),0))
quality=data_quality(facts,evaluated)
def latest(metric: str) -> Observation:
    return sorted(by_metric[metric],key=lambda r:(-r.start_at.timestamp(),-r.end_at.timestamp(),r.source_name,r.deduplication_key,r.source_key))[0]
summary=HealthSummary(evaluated_at=evaluated,latest_weight=indicator(latest("weight"),evaluated,"kg"),latest_resting_heart_rate=indicator(latest("resting_heart_rate"),evaluated,"bpm"),latest_sleep=indicator(latest("sleep"),evaluated),last_steps_record=indicator(latest("steps"),evaluated,"count"),metrics=quality.metrics,last_import_at=datetime(2026,10,1,8,30,tzinfo=UTC))
windows={}
for left in range(30):
    for right in range(left+1,31):
        first,last=start+timedelta(days=left),start+timedelta(days=right)
        weight=[r for r in by_metric['weight'] if first<=r.start_at<last]
        steps=[r for r in by_metric['steps'] if r.start_at<last and r.end_at>first]
        windows[f'{first.date()}:{last.date()}']={'weight':weight_trend(weight,first,last).model_dump(mode='json'),'activity':activity_summary(steps,first,last).model_dump(mode='json')}
output={'summary':summary.model_dump(mode='json'),'quality':quality.model_dump(mode='json'),'windows':windows}
Path('src/features/analytics/demo.json').write_text(json.dumps(output,ensure_ascii=False,separators=(',',':')))
print(f'Generated {len(windows)} synthetic date windows; no database or network access.')
