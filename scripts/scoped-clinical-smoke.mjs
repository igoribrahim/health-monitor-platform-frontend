// Synthetic extension of the existing HTTPS OIDC harness; no production test routes.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
export async function scopedClinicalSmoke({origin,patient,doctor,browser,python,backend}){
 const seed=JSON.parse(execFileSync(python,["-m","tests.clinical_browser"],{cwd:backend,env:process.env,encoding:"utf8",stdio:["ignore","pipe","pipe"]}));
 const route=(clinic,record)=>`/clinicas/${clinic}/pacientes/${record}`;
 const a=route(seed.clinic_a,seed.patient_a),b=route(seed.clinic_b,seed.patient_b);
 const denied="Acesso não autorizado. Verifique a configuração da integração no servidor.";
 const markerA=()=>patient.page.getByRole("button",{name:/SYNTHETIC scoped A/});
 const markerB=()=>patient.page.getByRole("button",{name:/SYNTHETIC scoped B/});
 const response=await patient.page.goto(origin+a);assert(response.headers()["cache-control"].includes("no-store"));await markerA().waitFor();
 assert.equal(await markerB().count(),0);
 for(const width of [390,768,1440]){await patient.page.setViewportSize({width,height:900});await patient.page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth,undefined,{timeout:5000});}
 const ungranted=await doctor.page.goto(origin+a);assert(ungranted.headers()["cache-control"].includes("no-store"));await doctor.page.getByText(denied,{exact:true}).waitFor();assert(!(await ungranted.text()).includes("SYNTHETIC scoped A"));
 const anonymous=await browser.newContext({ignoreHTTPSErrors:true});
 try{const page=await anonymous.newPage();await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await page.goto(origin+a);await page.getByRole("heading",{name:"Entrar no HealthSync"}).waitFor();assert.equal(await page.getByRole("button",{name:/SYNTHETIC scoped A/}).count(),0);}finally{await anonymous.close();}
 // Hold the next context response: old charts must disappear before it arrives.
 let release,observed;const gate=new Promise(r=>release=r),seen=new Promise(r=>observed=r);
 const hold=async request=>{observed();await gate;await request.continue();};
 await patient.page.route(`**/clinicas/${seed.clinic_b}*`,hold);
 const selection=patient.page.getByLabel("Clínica",{exact:true}).selectOption(seed.clinic_b);
 await seen;await patient.page.getByRole("status").filter({hasText:"Carregando contexto clínico"}).waitFor();assert.equal(await markerA().count(),0);release();await selection;
 await patient.page.waitForURL(origin+`/clinicas/${seed.clinic_b}`);await patient.page.unroute(`**/clinicas/${seed.clinic_b}*`,hold);
 await patient.page.getByLabel("Paciente",{exact:true}).selectOption(seed.patient_b);await patient.page.waitForURL(origin+b);await markerB().waitFor();assert.equal(await markerA().count(),0);
 const cookie=(await patient.context.cookies()).find(c=>c.name==="__Host-healthsync-session");assert(cookie);assert(!(await response.text()).includes(cookie.value));
 assert(!(await patient.context.cookies()).some(c=>/active[-_]?clinic|active[-_]?tenant/i.test(c.name)));
 const wrong=await patient.page.goto(origin+route(seed.clinic_a,seed.patient_b));await patient.page.getByText(denied,{exact:true}).waitFor();assert(!(await wrong.text()).includes("SYNTHETIC scoped B"));
 await patient.page.goto(origin+a);await markerA().waitFor();
 const csrf=await patient.page.locator('input[name="csrf"]').first().inputValue();
 const endpoint=(clinic,record,operation)=>origin+`/clinical/tenants/${clinic}/patients/${record}/${operation}`;
 const post=async(who,clinic,record,operation,body)=>who.context.request.post(endpoint(clinic,record,operation),{headers:{Origin:origin},form:body,maxRedirects:0});
 const grant=await post(patient,seed.clinic_a,seed.patient_a,"grants",{csrf,professional_membership_id:seed.professional_a,permissions:"patients.read",consent_confirmed:"yes"});assert.equal(grant.status(),303);assert(!grant.headers().location.includes("reason="));assert(grant.headers()["cache-control"].includes("no-store"));
 await doctor.page.goto(origin+a);await doctor.page.getByRole("button",{name:/SYNTHETIC scoped A/}).waitFor();
 const deniedB=await doctor.page.goto(origin+b);await doctor.page.getByText(denied,{exact:true}).waitFor();assert(!(await deniedB.text()).includes("SYNTHETIC scoped B"));
 await doctor.page.goto(origin+a);const professionalCsrf=await doctor.page.locator('input[name="csrf"]').first().inputValue();
 const noWrite=await post(doctor,seed.clinic_a,seed.patient_a,"phases",{csrf:professionalCsrf,name:"SYNTHETIC denied phase",started_on:new Date().toISOString().slice(0,10)});assert(noWrite.headers().location.endsWith("?reason=denied"));
 const forged=await patient.context.request.get(origin+a,{headers:{"x-tenant-id":seed.clinic_b}});assert.equal(forged.status(),400);assert(forged.headers()["cache-control"].includes("no-store"));
 const forgedBody=await post(patient,seed.clinic_a,seed.patient_a,"phases",{csrf,name:"SYNTHETIC denied owner",started_on:new Date().toISOString().slice(0,10),tenant_id:seed.clinic_b});assert.equal(forgedBody.status(),400);
 const crossWrite=await post(patient,seed.clinic_a,seed.patient_b,"phases",{csrf,name:"SYNTHETIC cross denied",started_on:new Date().toISOString().slice(0,10)});assert(crossWrite.headers().location.endsWith("?reason=denied"));
 // Exercise the actual scoped medication and phase forms, not a generic proxy.
 await patient.page.locator("summary").filter({hasText:/^Registrar fase$/}).click();
 const phase=patient.page.locator('form[action$="/phases"]');await phase.getByLabel("Nome da fase").fill("SYNTHETIC BFF phase");await phase.getByLabel("Início",{exact:true}).fill(new Date().toISOString().slice(0,10));await phase.getByRole("button",{name:"Registrar fase",exact:true}).click();
 await patient.page.waitForURL(origin+a);await patient.page.getByRole("list",{name:"Fases registradas"}).getByText(/SYNTHETIC BFF phase/).waitFor();
 await patient.page.locator("summary").filter({hasText:/^Registrar aplicação$/}).click();
 const administration=patient.page.locator('form[action$="/administrations"]');await administration.getByLabel("Medicamento",{exact:true}).fill("SYNTHETIC BFF medication");await administration.getByLabel("Data da aplicação").fill(new Date().toISOString().slice(0,10));await administration.getByLabel("Dose (mg)").fill("2.5");await administration.getByLabel("Origem do registro").fill("SYNTHETIC patient report");await administration.getByRole("button",{name:"Registrar aplicação",exact:true}).click();
 await patient.page.waitForURL(origin+a);await patient.page.getByRole("button",{name:/SYNTHETIC BFF medication/}).waitFor();
 // Query scoped grant history through the authenticated backend solely to obtain
 // the synthetic grant UUID for the revoke BFF; no clinical payload is logged.
 const api=process.env.SYNTHETIC_SMOKE_API_ORIGIN;assert(api?.startsWith("http://127.0.0.1:"));
 const grants=await fetch(api+`/api/v1/tenants/${seed.clinic_a}/patients/${seed.patient_a}/grants`,{headers:{Cookie:`__Host-healthsync-session=${cookie.value}`}});assert.equal(grants.status,200);const grantId=(await grants.json())[0].id;
 const revoke=await post(patient,seed.clinic_a,seed.patient_a,"revoke-grant",{csrf,resource_id:grantId});assert.equal(revoke.status(),303);
 await doctor.page.goto(origin+a);await doctor.page.getByText(denied,{exact:true}).waitFor();assert.equal(await doctor.page.getByRole("button",{name:/SYNTHETIC scoped A/}).count(),0);
 const regrant=await post(patient,seed.clinic_a,seed.patient_a,"grants",{csrf,professional_membership_id:seed.professional_a,permissions:"patients.read",consent_confirmed:"yes"});assert.equal(regrant.status(),303);
 await doctor.page.goto(origin+a);await doctor.page.getByRole("button",{name:/SYNTHETIC scoped A/}).waitFor();
 execFileSync(python,["-m","tests.clinical_browser","revoke-professional-a"],{cwd:backend,env:process.env,stdio:"pipe"});
 await doctor.page.goto(origin+a);await doctor.page.getByText(denied,{exact:true}).waitFor();
 execFileSync(python,["-m","tests.clinical_browser","suspend-clinic-a"],{cwd:backend,env:process.env,stdio:"pipe"});
 await patient.page.goto(origin+a);await patient.page.getByText(denied,{exact:true}).waitFor();await patient.page.goto(origin+b);await markerB().waitFor();assert.equal(await markerA().count(),0);
 assert.equal(await patient.page.evaluate(()=>localStorage.length+sessionStorage.length),0);
 console.log("PASS: synthetic two-clinic discovery/self links; clinic and patient switching clears old charts; scoped BFF phase/medication writes; explicit professional read grant and history/regrant; cross-clinic/selector/write denial; committed membership/clinic revocation; identical-URL patient/professional/anonymous SSR no-store isolation. No active-clinic storage or provider tokens.");
}
