import {clinicalClient} from "@/lib/clinical-data";
import {clinicalHref} from "@/lib/clinical-context";
import {requireSession} from "@/lib/current-session";
import {ClinicalNavigation} from "@/components/clinical-navigation";
import {ClinicalForms} from "@/components/clinical-forms";
import {PageHeader,ErrorState} from "@/components/analytics-ui";
import {TreatmentTimelineChart} from "@/components/treatment-timeline-chart";
import {treatmentPeriods,type TreatmentPeriod} from "@/features/treatment/timeline-contract";
export default async function ClinicalPatientPage({params,searchParams}:{params:Promise<{tenantId:string;patientId:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {tenantId,patientId}=await params,query=await searchParams,session=await requireSession(),client=await clinicalClient();
 const period=typeof query.period==="string"?query.period:"30d";
 const valid=Object.keys(query).every(k=>["period","as_of","reason"].includes(k))&&(!query.period||typeof query.period==="string")&&treatmentPeriods.includes(period as TreatmentPeriod)&&(!query.as_of||typeof query.as_of==="string");
 if(!valid)return <ErrorState error={{kind:"invalid_period",message:"Contexto ou período inválido."}}/>;
 const clinics=await client.clinics(),patients=await client.patients(tenantId),result=await client.treatment(tenantId,patientId,period as TreatmentPeriod,typeof query.as_of==="string"?query.as_of:undefined);
 if(!clinics.ok)return <ErrorState error={clinics.error}/>;
 if(!patients.ok)return <ErrorState error={patients.error}/>;
 if(!result.ok)return <ErrorState error={result.error}/>;
 return <section><PageHeader title="Tratamento na clínica" description="Registros e permissões vinculados à clínica e ao paciente selecionados."/>
  <ClinicalNavigation key={`${tenantId}:${patientId}`} tenantId={tenantId} patientId={patientId} clinics={clinics.data} patients={patients.data}>
   {query.reason==="denied"&&<p role="alert">A operação não foi autorizada ou o registro não está disponível.</p>}
   <form action={clinicalHref(tenantId,patientId)} className="section-toolbar" aria-label="Período do tratamento">
    <label>Período<select name="period" defaultValue={period}><option value="30d">30 dias</option><option value="60d">60 dias</option><option value="90d">90 dias</option><option value="all">Histórico completo</option></select></label>
    <label>Data de referência<input name="as_of" type="date" defaultValue={result.data.metadata.as_of} required/></label><button type="submit">Aplicar período</button>
   </form>
   <TreatmentTimelineChart key={`${tenantId}:${patientId}:${period}:${result.data.metadata.as_of}`} data={result.data}/>
   <ClinicalForms tenantId={tenantId} patientId={patientId} csrf={session.csrf_token} data={result.data}/>
  </ClinicalNavigation>
 </section>;
}
