import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const backend = resolve("../health-monitor-platform-backend");
const code = `import json\nfrom app.main import app\ns=app.openapi()\ns['paths']={k:v for k,v in s['paths'].items() if k.startswith('/api/v1/patients/me/')}\nprint(json.dumps(s,indent=2))`;
const schema = execFileSync(
  resolve(backend, ".venv/bin/python"),
  ["-c", code],
  {
    cwd: backend,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
    encoding: "utf8",
  },
);
mkdirSync("docs/contracts", { recursive: true });
writeFileSync("docs/contracts/analytics.openapi.json", schema);
const treatmentCode = `import json\nfrom app.main import app\ns=app.openapi()\ns['paths']={k:v for k,v in s['paths'].items() if k.startswith('/api/v1/patients/{patient_id}/')}\nprint(json.dumps(s,indent=2))`;
const treatment = execFileSync(resolve(backend,".venv/bin/python"),["-c",treatmentCode],{cwd:backend,env:{...process.env,PYTHONDONTWRITEBYTECODE:"1"},encoding:"utf8"});
writeFileSync("docs/contracts/treatment.openapi.json",treatment);

const scopedCode = `import json
from app.main import app
s=app.openapi()
s['paths']={k:v for k,v in s['paths'].items() if k.startswith('/api/v1/tenants/') or k=='/api/v1/me/tenants'}
print(json.dumps(s,indent=2))`;
const scoped = execFileSync(resolve(backend,".venv/bin/python"),["-c",scopedCode],{cwd:backend,env:{...process.env,PYTHONDONTWRITEBYTECODE:"1"},encoding:"utf8"});
writeFileSync("docs/contracts/scoped-clinical.openapi.json",scoped);
