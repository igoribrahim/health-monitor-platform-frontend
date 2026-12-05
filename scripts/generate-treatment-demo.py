"""Generate a deterministic fictional UI scenario from independent constants only.

No patient records, historic fixtures, files, databases or network inputs are used.
The arbitrary height is 1.75 m; fat mass is weight * declared fat percentage.
Muscle is an independent fictional reported metric, never inferred from lean mass.
Medication events are fictional test inputs, not a schedule or recommendation.
"""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
ASSESSMENTS = [{'date': '2026-09-02', 'weightKg': '96.0', 'bmi': '31.3', 'fatPercent': '25.0', 'fatKg': '24.0', 'muscleKg': '40.0'}, {'date': '2026-09-12', 'weightKg': '94.0', 'bmi': '30.7', 'fatPercent': '24.0', 'fatKg': '22.56', 'muscleKg': '39.5'}, {'date': '2026-09-29', 'weightKg': '90.0', 'bmi': '29.4', 'fatPercent': '23.0', 'fatKg': '20.7', 'muscleKg': None}]
MEDICATIONS = [['2026-09-04', '2.5'], ['2026-09-12', '2.5'], ['2026-09-16', '10'], ['2026-09-29', '10'], ['2026-10-01', '12.5'], ['2026-10-05', '12.5']]
BODY_TYPE = """export type BodyAssessment = {
  date: string; weightKg: string; bmi: string; fatPercent: string;
  fatKg: string; muscleKg: string | null; source: string;
  method: null; equipment: null; verification: string;
};
"""
header = "/** Independently fictional, deterministic data. Regenerate: python3 scripts/generate-treatment-demo.py. */\n"
body = header + BODY_TYPE + "export const bodyAssessments: BodyAssessment[] = " + json.dumps(ASSESSMENTS, indent=2) + ".map(values => ({...values, source: \"Avaliação corporal fictícia\", method:null, equipment:null, verification: \"Dados inteiramente fictícios — nenhum laudo utilizado\"}));\n"
medication = header + 'import type { Medication, Symptom } from "./presentation";\n'
medication += 'export const treatmentDemoPeriod = {from:"2026-09-02",to:"2026-10-07"};\n'
medication += "export const treatmentFixture = {medications: " + json.dumps(MEDICATIONS, indent=2) + '.map(([date,doseMg]): Medication => ({id:date,date,name:"Tirzepatida",doseMg,documentedDoseMg:null,verifiedDoseMg:null,source:"Relato fictício de demonstração",verification:"Cenário fictício — não é registro clínico",administration:"Clínica fictícia",preparation:"Clínica fictícia",formulation:null,concentrationMgMl:null,volumeMl:null,notes:"Evento inteiramente fictício para testar a interface; não representa recomendação de dose."})),symptoms:[] as Symptom[]};\n'
(ROOT / "src/features/treatment/body-fixture.ts").write_text(body)
(ROOT / "src/features/treatment/fixture.ts").write_text(medication)
