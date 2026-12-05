/** Independently fictional, deterministic data. Regenerate: python3 scripts/generate-treatment-demo.py. */
export type BodyAssessment = {
  date: string; weightKg: string; bmi: string; fatPercent: string;
  fatKg: string; muscleKg: string | null; source: string;
  method: null; equipment: null; verification: string;
};
export const bodyAssessments: BodyAssessment[] = [
  {
    "date": "2026-09-02",
    "weightKg": "96.0",
    "bmi": "31.3",
    "fatPercent": "25.0",
    "fatKg": "24.0",
    "muscleKg": "40.0"
  },
  {
    "date": "2026-09-12",
    "weightKg": "94.0",
    "bmi": "30.7",
    "fatPercent": "24.0",
    "fatKg": "22.56",
    "muscleKg": "39.5"
  },
  {
    "date": "2026-09-29",
    "weightKg": "90.0",
    "bmi": "29.4",
    "fatPercent": "23.0",
    "fatKg": "20.7",
    "muscleKg": null
  }
].map(values => ({...values, source: "Avaliação corporal fictícia", method:null, equipment:null, verification: "Dados inteiramente fictícios — nenhum laudo utilizado"}));
