"use client";
import { useId, useState } from "react";
import type { DoseMarker } from "@/features/treatment/presentation";
import { formatDate, formatDecimal } from "@/lib/presentation";
import { Button } from "./ui/button";

export function DoseMarkers({markers}: {markers: DoseMarker[]}) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  return <div className="treatment-markers" aria-label="Aplicações relatadas no período">
    {markers.map((m,index) => <div key={m.date} className="treatment-marker">
      <Button variant="outline" type="button" aria-describedby={active === index ? `${id}-${index}` : undefined}
        onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}
        onFocus={() => setActive(index)} onBlur={() => setActive(null)} onClick={() => setActive(index)}
        onKeyDown={e => {if(e.key === "Escape") setActive(null);}}>
        {formatDate(m.date)} · {formatDecimal(m.doseMg)} mg
      </Button>
      {active === index && <div role="tooltip" id={`${id}-${index}`} className="chart-tooltip">
        <strong>{m.name} · dose informada: {formatDecimal(m.doseMg)} mg</strong>
        <span>{formatDate(m.date)} · UTC</span><span>{m.source}</span><span>{m.verification}</span><span>{m.notes}</span>
      </div>}
    </div>)}
    {!markers.length && <p>Nenhuma aplicação relatada neste período.</p>}
  </div>;
}
