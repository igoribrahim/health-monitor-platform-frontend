/** Independently fictional, deterministic data. Regenerate: python3 scripts/generate-treatment-demo.py. */
import type { Medication, Symptom } from "./presentation";
export const treatmentDemoPeriod = {from:"2026-09-02",to:"2026-10-07"};
export const treatmentFixture = {medications: [
  [
    "2026-09-04",
    "2.5"
  ],
  [
    "2026-09-12",
    "2.5"
  ],
  [
    "2026-09-16",
    "10"
  ],
  [
    "2026-09-29",
    "10"
  ],
  [
    "2026-10-01",
    "12.5"
  ],
  [
    "2026-10-05",
    "12.5"
  ]
].map(([date,doseMg]): Medication => ({id:date,date,name:"Tirzepatida",doseMg,documentedDoseMg:null,verifiedDoseMg:null,source:"Relato fictício de demonstração",verification:"Cenário fictício — não é registro clínico",administration:"Clínica fictícia",preparation:"Clínica fictícia",formulation:null,concentrationMgMl:null,volumeMl:null,notes:"Evento inteiramente fictício para testar a interface; não representa recomendação de dose."})),symptoms:[] as Symptom[]};
