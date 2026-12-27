import type {TreatmentTimeline} from "@/features/treatment/timeline-contract";
export function ClinicalForms({tenantId,patientId,csrf,data}:{tenantId:string;patientId:string;csrf:string;data:TreatmentTimeline}){
 const base=`/clinical/tenants/${tenantId}/patients/${patientId}/`;
 function phaseForm(phase?:TreatmentTimeline["phases"][number]){
  return <form method="post" action={base+(phase?"update-phase":"phases")} className="clinical-write-form">
   <input type="hidden" name="csrf" value={csrf}/>{phase&&<input type="hidden" name="resource_id" value={phase.id}/>}
   <label>Nome da fase<input name="name" required maxLength={150} defaultValue={phase?.name}/></label>
   <label>Início<input type="date" name="started_on" required defaultValue={phase?.started_on}/></label>
   <label>Fim opcional<input type="date" name="ended_on" defaultValue={phase?.ended_on??""}/></label>
   <label>Notas<textarea name="notes" maxLength={5000} defaultValue={phase?.notes??""}/></label>
   <button type="submit">{phase?"Salvar fase":"Registrar fase"}</button>
  </form>;
 }
 function administrationForm(item?:TreatmentTimeline["administrations"][number]){
  return <form method="post" action={base+(item?"update-administration":"administrations")} className="clinical-write-form">
   <input type="hidden" name="csrf" value={csrf}/>{item&&<input type="hidden" name="resource_id" value={item.id}/>}
   <label>Medicamento<input name="medication" required maxLength={150} defaultValue={item?.medication}/></label>
   <label>Data da aplicação<input type="date" name="administered_on" required defaultValue={item?.administered_on}/></label>
   <label>Dose (mg)<input name="dose_mg" type="number" min="0.0001" step="0.0001" required defaultValue={item?.dose_mg}/></label>
   <label>Origem do registro<input name="source" required maxLength={200} defaultValue={item?.source}/></label>
   <label>Fase opcional<select name="phase_id" defaultValue={item?.phase_id??""}><option value="">Sem fase registrada</option>{data.phases.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <label>Notas<textarea name="notes" maxLength={5000} defaultValue={item?.notes??""}/></label>
   <button type="submit">{item?"Salvar aplicação":"Registrar aplicação"}</button>
  </form>;
 }
 return <section aria-label="Registro do tratamento"><h2>Registro do tratamento</h2><p>As operações dependem das suas permissões atuais para este paciente.</p>
  <details><summary>Registrar aplicação</summary>{administrationForm()}</details>
  <details><summary>Registrar fase</summary>{phaseForm()}</details>
  {data.administrations.map(item=><details key={item.id}><summary>Editar aplicação de {item.administered_on}</summary>{administrationForm(item)}</details>)}
  {data.phases.map(phase=><details key={phase.id}><summary>Editar fase {phase.name}</summary>{phaseForm(phase)}</details>)}
 </section>;
}
