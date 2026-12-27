import {afterEach,expect,it,vi} from "vitest";
import {createClinicalClient,bridgeClinical} from "@/lib/clinical-server";
const a="92000000-0000-4000-8000-000000000001",b="92000000-0000-4000-8000-000000000002",patient="92000000-0000-4000-8000-000000000003";
const opaque="s".repeat(43),csrf="a".repeat(64);
afterEach(()=>vi.unstubAllEnvs());
function config(){vi.stubEnv("HEALTH_API_BASE_URL","http://127.0.0.1:8000");vi.stubEnv("HEALTH_WEB_ORIGIN","https://portal.test");}
const timeline={measurements:[],administrations:[],dose_changes:[],phases:[],metadata:{period:"all",as_of:"2026-01-30",from_date:null,timezone:"UTC",sources:[],measurement_count:0,administration_count:0,first_measurement_at:null,last_measurement_at:null,limitations:[]}};
it("discovers clinics through the existing authenticated endpoint without mutable session selection",async()=>{
 config();const fetcher=vi.fn().mockResolvedValue(Response.json([{tenant_id:a,display_name:"Synthetic clinic",slug:"synthetic-clinic",roles:["PATIENT"]}]));
 expect((await createClinicalClient(opaque,fetcher).clinics()).ok).toBe(true);
 expect(String(fetcher.mock.calls[0][0])).toBe("http://127.0.0.1:8000/api/v1/me/tenants");
 expect(fetcher.mock.calls[0][1]).toMatchObject({cache:"no-store",redirect:"error",headers:{Cookie:`__Host-healthsync-session=${opaque}`}});
 expect(fetcher.mock.calls[0][1].headers).not.toHaveProperty("Authorization");
});
it.each([a,b])("constructs scoped treatment URLs independently for clinic %s",async tenant=>{
 config();const fetcher=vi.fn().mockResolvedValue(Response.json(timeline));
 expect((await createClinicalClient(opaque,fetcher).treatment(tenant,patient,"all")).ok).toBe(true);
 expect(new URL(fetcher.mock.calls[0][0]).pathname).toBe(`/api/v1/tenants/${tenant}/patients/${patient}/treatment-timeline`);
 expect(fetcher.mock.calls[0][1].headers).not.toHaveProperty("X-HealthSync-Patient");
});
it.each([401,403,404])("keeps denial %s private and never substitutes another clinic",async status=>{
 config();const fetcher=vi.fn().mockResolvedValue(new Response("PRIVATE_CANARY",{status}));const r=await createClinicalClient(opaque,fetcher).patients(a);
 expect(r.ok?null:r.error.kind).toBe("unauthorized");expect(JSON.stringify(r)).not.toContain("CANARY");expect(fetcher).toHaveBeenCalledTimes(1);
});
it("rejects malformed clinic/patient selectors and an already cancelled request before fetch",async()=>{
 config();const fetcher=vi.fn(),client=createClinicalClient(opaque,fetcher),abort=new AbortController();abort.abort();
 expect((await client.patients("not-a-clinic")).ok).toBe(false);expect((await client.treatment(a,"../other","all")).ok).toBe(false);
 expect((await client.patients(a,abort.signal)).ok).toBe(false);expect(fetcher).not.toHaveBeenCalled();
});
function request(operation:string,extra:Record<string,string>={},origin="https://portal.test",headers:Record<string,string>={}){
 const body=new URLSearchParams({csrf,...extra});return new Request(`https://portal.test/clinical/tenants/${a}/patients/${patient}/${operation}`,{method:"POST",headers:{Origin:origin,Cookie:`__Host-healthsync-session=${opaque}; __Host-healthsync-patient=${patient}; __Host-healthsync-flow=${"f".repeat(43)}; active-clinic=${b}`,...headers},body});
}
it("BFF forwards only opaque session, scoped URL, CSRF and clinical fields without tokens or active-clinic cookies",async()=>{
 config();const fetcher=vi.fn().mockResolvedValue(Response.json({private:"PRIVATE_CANARY"},{status:201}));
 const result=await bridgeClinical(request("phases",{name:"Synthetic phase",started_on:"2026-01-01"}),{tenantId:a,patientId:patient,operation:"phases"},fetcher);
 expect(result.status).toBe(303);expect(result.headers.get("location")).toBe(`https://portal.test/clinicas/${a}/pacientes/${patient}`);
 expect(result.headers.get("cache-control")).toBe("private, no-store");expect(result.headers.get("set-cookie")).toBeNull();expect(await result.text()).toBe("");
 const [url,options]=fetcher.mock.calls[0];expect(new URL(url).pathname).toBe(`/api/v1/tenants/${a}/patients/${patient}/treatment-phases`);
 expect(options.headers).toEqual({Cookie:`__Host-healthsync-session=${opaque}`,Origin:"https://portal.test","X-CSRF-Token":csrf,"Content-Type":"application/json"});
 expect(JSON.parse(options.body)).toEqual({name:"Synthetic phase",started_on:"2026-01-01",ended_on:null,notes:null});expect(options.cache).toBe("no-store");
});
it.each(["x-tenant-id","x-humantria-roles","x-healthsync-patient"])("rejects alternate %s before forwarding",async header=>{
 config();const fetcher=vi.fn();expect((await bridgeClinical(request("phases",{name:"Synthetic",started_on:"2026-01-01"},"https://portal.test",{[header]:b}),{tenantId:a,patientId:patient,operation:"phases"},fetcher)).status).toBe(400);expect(fetcher).not.toHaveBeenCalled();
});
it("refuses forged body scope and cross-origin requests",async()=>{
 config();const fetcher=vi.fn(),params={tenantId:a,patientId:patient,operation:"phases"};
 expect((await bridgeClinical(request("phases",{tenant_id:b}),params,fetcher)).status).toBe(400);
 expect((await bridgeClinical(request("phases",{},"https://other.test"),params,fetcher)).status).toBe(403);expect(fetcher).not.toHaveBeenCalled();
});
it("does not expose denied upstream bodies on a revoked grant",async()=>{
 config();const fetcher=vi.fn().mockResolvedValue(new Response("PRIVATE_CANARY",{status:404}));const r=await bridgeClinical(request("phases",{name:"Synthetic",started_on:"2026-01-01"}),{tenantId:a,patientId:patient,operation:"phases"},fetcher);
 expect(r.headers.get("location")).toBe(`https://portal.test/clinicas/${a}/pacientes/${patient}?reason=denied`);expect(await r.text()).not.toContain("CANARY");
});
