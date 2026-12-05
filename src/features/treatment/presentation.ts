import type { Period, WeightTrend } from "@/lib/contracts";

export type Medication = {
  id: string;
  date: string;
  name: string;
  /** Patient-reported dose; neither prescribed nor verified by this POC. */
  doseMg: string;
  documentedDoseMg: string | null;
  verifiedDoseMg: string | null;
  source: string;
  verification: string;
  administration: string;
  preparation: string;
  formulation: string | null;
  concentrationMgMl: string | null;
  volumeMl: string | null;
  notes: string;
};
export type DoseMarker = Pick<Medication, "date" | "doseMg" | "notes" | "name" | "source" | "verification">;
export const symptomNames = ["Náusea", "Vômitos", "Diarreia", "Constipação", "Dor abdominal", "Cefaleia", "Dificuldade para se alimentar", "Outros"] as const;
export type Symptom = {
  date: string;
  endDate: string | null;
  symptom: string;
  intensity: string | null;
  notes: string;
  relatedChange: string | null;
  source: string;
};
export function validDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
}
export function doseMarkers(medications: Medication[], period: Period): DoseMarker[] {
  return medications.filter(m => validDate(m.date) && m.date >= period.from && m.date < period.to)
    .map(({date, doseMg, notes, name, source, verification}) => ({date, doseMg, notes, name, source, verification}));
}
export function parseSymptom(input: Record<"date" | "endDate" | "symptom" | "intensity" | "notes" | "relatedChange", string>): Symptom | null {
  const {date, endDate, symptom, intensity, notes, relatedChange} = input;
  if (!validDate(date) || (endDate && (!validDate(endDate) || endDate < date))) return null;
  if (!symptomNames.some(name => name === symptom) || (symptom === "Outros" && !notes.trim())) return null;
  if (!["", "Leve", "Moderada", "Intensa"].includes(intensity)) return null;
  return {date, endDate:endDate || null, symptom, intensity:intensity || null, notes:notes.trim(), relatedChange:relatedChange || null, source:"Relato de demonstração"};
}
/** Null rows break lines across unobserved UTC days; no values are estimated. */
export function weightWithGaps(points: WeightTrend["points"], period: Period): WeightTrend["points"] {
  const rows: WeightTrend["points"] = [];
  for (let day = Date.parse(period.from); day < Date.parse(period.to); day += 86400000) {
    const date = new Date(day).toISOString().slice(0,10);
    const observed = points.filter(point => point.timestamp.slice(0,10) === date);
    if (observed.length) rows.push(...observed);
    else rows.push({timestamp:date+"T00:00:00Z",end_at:date+"T00:00:00Z",value:null,unit:"kg",source:"Sem registro"});
  }
  return rows;
}
