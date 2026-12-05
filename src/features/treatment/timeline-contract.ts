import { z } from "zod";
import { expandDecimal } from "@/lib/decimal";
export const treatmentPeriods = ["30d", "60d", "90d", "all"] as const;
export type TreatmentPeriod = typeof treatmentPeriods[number];
const decimal = z.string().refine(value=>expandDecimal(value)!==null);
const day = z.iso.date();
const timestamp = z.iso.datetime({offset:true});
const administration = z.object({id:z.uuid(),medication:z.string(),administered_on:day,dose_mg:decimal,source:z.string(),phase_id:z.uuid().nullable(),notes:z.string().nullable(),created_at:timestamp,updated_at:timestamp});
const phase = z.object({id:z.uuid(),name:z.string(),started_on:day,ended_on:day.nullable(),notes:z.string().nullable(),created_at:timestamp,updated_at:timestamp});
export const timelineSchema = z.object({
  measurements:z.array(z.object({id:z.uuid(),timestamp,original_start:z.string(),metric:z.enum(["weight","body_fat_kg","body_fat_percent","muscle_mass"]),value:decimal.nullable(),unit:z.string().nullable(),source_id:z.uuid(),source:z.string()})),
  administrations:z.array(administration),
  dose_changes:z.array(z.object({administration_id:z.uuid(),previous_administration_id:z.uuid(),administered_on:day,medication:z.string(),previous_dose_mg:decimal,dose_mg:decimal})),
  phases:z.array(phase),
  metadata:z.object({period:z.enum(treatmentPeriods),as_of:day,from_date:day.nullable(),timezone:z.string(),sources:z.array(z.string()),measurement_count:z.number().int().nonnegative(),administration_count:z.number().int().nonnegative(),first_measurement_at:timestamp.nullable(),last_measurement_at:timestamp.nullable(),limitations:z.array(z.string())}),
});
export type TreatmentTimeline = z.infer<typeof timelineSchema>;
