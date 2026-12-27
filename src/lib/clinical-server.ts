import "server-only";
import {z} from "zod";
import {backendUrl,sessionCookie} from "./auth-server";
import {errorForStatus} from "./api-client";
import type {Result} from "./contracts";
import {timelineSchema,type TreatmentPeriod} from "@/features/treatment/timeline-contract";
import {clinicalHref} from "./clinical-context";
const opaque=/^[A-Za-z0-9_-]{32,100}$/;
const clinicSchema=z.object({tenant_id:z.uuid(),display_name:z.string().max(150),slug:z.string().max(63),roles:z.array(z.enum(["PATIENT","HEALTHCARE_PROFESSIONAL","CLINIC_ADMIN"]))});
const patientSchema=z.object({id:z.uuid(),label:z.string().max(200)});
export type ClinicSummary=z.infer<typeof clinicSchema>;
export type ClinicalPatient=z.infer<typeof patientSchema>;
function failure(status=503):Result<never>{return {ok:false,error:errorForStatus(status===404?403:status)};}
export function createClinicalClient(cookie:string,fetcher:typeof fetch=fetch){
 async function read<T>(path:string,schema:z.ZodType<T>,signal?:AbortSignal):Promise<Result<T>>{
  if(!opaque.test(cookie)||signal?.aborted)return failure(401);
  try{
   const response=await fetcher(new URL(path,backendUrl()),{headers:{Cookie:`${sessionCookie}=${cookie}`},cache:"no-store",redirect:"error",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});
   if(signal?.aborted)return failure(401);
   if(!response.ok)return failure(response.status);
   const parsed=schema.safeParse(await response.json());
   if(signal?.aborted)return failure(401);
   return parsed.success?{ok:true,data:parsed.data}:{ok:false,error:{kind:"invalid_response",message:"A API retornou um formato inesperado."}};
  }catch{return failure();}
 }
 return {
  clinics:(signal?:AbortSignal)=>read("/api/v1/me/tenants",z.array(clinicSchema),signal),
  patients:(tenant:string,signal?:AbortSignal)=>z.uuid().safeParse(tenant).success?read(`/api/v1/tenants/${tenant}/patients`,z.array(patientSchema),signal):Promise.resolve(failure(404)),
  treatment:(tenant:string,patient:string,period:TreatmentPeriod,asOf?:string,signal?:AbortSignal)=>{
   if(!z.uuid().safeParse(tenant).success||!z.uuid().safeParse(patient).success||!z.enum(["30d","60d","90d","all"]).safeParse(period).success||(asOf&&!z.iso.date().safeParse(asOf).success))return Promise.resolve(failure(404));
   return read(`/api/v1/tenants/${tenant}/patients/${patient}/treatment-timeline?${new URLSearchParams({period,...(asOf?{as_of:asOf}:{})})}`,timelineSchema,signal);
  },
 };
}
const privateHeaders={"Cache-Control":"private, no-store",Vary:"Cookie, Authorization","Referrer-Policy":"no-referrer"};
function webOrigin(){const url=new URL(process.env.HEALTH_WEB_ORIGIN??"");if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash)throw Error("Invalid web origin");return url.origin;}
function refused(status:number){return new Response(null,{status,headers:privateHeaders});}
const phaseInput=z.object({name:z.string().min(1).max(150),started_on:z.iso.date(),ended_on:z.iso.date().nullable(),notes:z.string().max(5000).nullable()});
const administrationInput=z.object({medication:z.string().min(1).max(150),administered_on:z.iso.date(),dose_mg:z.string().regex(/^\d+(\.\d{1,4})?$/).refine(v=>Number(v)>0),source:z.string().min(1).max(200),notes:z.string().max(5000).nullable(),phase_id:z.uuid().nullable()});
const permission=z.enum(["patients.read","measurements.write","medication.write","phases.write","sources.write","imports.create","imports.process"]);
export async function bridgeClinical(request:Request,params:{tenantId:string;patientId:string;operation:string},fetcher:typeof fetch=fetch):Promise<Response>{
 if(request.method!=="POST")return refused(405);
 try{
  const {tenantId,patientId,operation}=params;
  if(!z.uuid().safeParse(tenantId).success||!z.uuid().safeParse(patientId).success)return refused(400);
  if(request.headers.get("origin")!==webOrigin()||request.headers.has("authorization"))return refused(403);
  if(new URL(request.url).search||["x-tenant-id","x-humantria-roles","x-healthsync-patient","x-humantria-tenant","x-humantria-tenant-id","x-membership-id","x-humantria-membership-id","x-clinic-roles","x-clinic-id","x-tenant","tenant-id"].some(h=>request.headers.has(h)))return refused(400);
  const sessions=(request.headers.get("cookie")??"").split(";").map(v=>v.trim()).filter(v=>v.startsWith(sessionCookie+"="));
  if(sessions.length!==1||!opaque.test(sessions[0].slice(sessionCookie.length+1)))return refused(401);
  const form=await request.formData();
  const csrf=String(form.get("csrf")??"");if(!/^[a-f0-9]{64}$/.test(csrf))return refused(403);
  const value=(key:string)=>String(form.get(key)??"");
  let suffix:string,method="POST",body:unknown,allowed:string[];
  if(operation==="phases"||operation==="update-phase"){
   suffix="treatment-phases";allowed=["name","started_on","ended_on","notes"];
   body=phaseInput.parse({name:value("name"),started_on:value("started_on"),ended_on:value("ended_on")||null,notes:value("notes")||null});
  }else if(operation==="administrations"||operation==="update-administration"){
   suffix="medication-administrations";allowed=["medication","administered_on","dose_mg","source","notes","phase_id"];
   body=administrationInput.parse({medication:value("medication"),administered_on:value("administered_on"),dose_mg:value("dose_mg"),source:value("source"),notes:value("notes")||null,phase_id:value("phase_id")||null});
  }else if(operation==="grants"){
   suffix="grants";allowed=["professional_membership_id","permissions","expires_at","consent_confirmed"];
   body=z.object({professional_membership_id:z.uuid(),permissions:z.array(permission).min(1).max(7),expires_at:z.iso.datetime({offset:true}).nullable(),consent_confirmed:z.literal(true)}).parse({professional_membership_id:value("professional_membership_id"),permissions:form.getAll("permissions"),expires_at:value("expires_at")||null,consent_confirmed:value("consent_confirmed")==="yes"});
  }else if(operation==="revoke-grant"){
   suffix="grants/"+z.uuid().parse(value("resource_id"));method="DELETE";allowed=["resource_id"];
  }else{return refused(404);}
  if(operation.startsWith("update-")){suffix+="/"+z.uuid().parse(value("resource_id"));method="PUT";allowed.push("resource_id");}
  allowed.push("csrf");
  if([...form.keys()].some(k=>!allowed.includes(k)||(k!=="permissions"&&form.getAll(k).length!==1)))return refused(400);
  const upstream=await fetcher(new URL(`/api/v1/tenants/${tenantId}/patients/${patientId}/${suffix}`,backendUrl()),{method,headers:{Cookie:sessions[0],Origin:webOrigin(),"X-CSRF-Token":csrf,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{}),cache:"no-store",redirect:"error",signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)])});
  if(request.signal.aborted)return refused(409);
  return new Response(null,{status:303,headers:{...privateHeaders,Location:new URL(clinicalHref(tenantId,patientId)+(upstream.ok?"":"?reason=denied"),webOrigin()).href}});
 }catch{return refused(400);}
}
