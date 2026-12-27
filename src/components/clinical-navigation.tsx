"use client";
import {useState,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {clinicalHref} from "@/lib/clinical-context";
export function ClinicalNavigation({tenantId,patientId,clinics,patients,children}:{tenantId:string;patientId?:string;clinics:{tenant_id:string;display_name:string}[];patients:{id:string;label:string}[];children:ReactNode}){
 const [pending,setPending]=useState(false),router=useRouter();
 function navigate(tenant:string,patient?:string){setPending(true);router.push(clinicalHref(tenant,patient));}
 return <section aria-busy={pending}>
  <fieldset disabled={pending} className="section-toolbar"><legend>Contexto clínico</legend>
   <label>Clínica<select aria-label="Clínica" defaultValue={tenantId} onChange={e=>navigate(e.target.value)}>{clinics.map(c=><option key={c.tenant_id} value={c.tenant_id}>{c.display_name}</option>)}</select></label>
   <label>Paciente<select aria-label="Paciente" defaultValue={patientId??""} disabled={!patients.length} onChange={e=>navigate(tenantId,e.target.value)}><option value="" disabled>Selecione um paciente</option>{patients.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
  </fieldset>
  {pending?<p role="status">Carregando contexto clínico…</p>:children}
 </section>;
}
