import {clinicalClient} from "@/lib/clinical-data";
import {clinicalHref} from "@/lib/clinical-context";
import {ClinicalNavigation} from "@/components/clinical-navigation";
import {PageHeader,ErrorState} from "@/components/analytics-ui";
export default async function Clinic({params}:{params:Promise<{tenantId:string}>}){
 const {tenantId}=await params,client=await clinicalClient();
 const clinics=await client.clinics(),patients=await client.patients(tenantId);
 return <section><PageHeader title="Pacientes autorizados" description="A lista depende do vínculo e das permissões atuais nesta clínica."/>{!clinics.ok?<ErrorState error={clinics.error}/>:!patients.ok?<ErrorState error={patients.error}/>:<ClinicalNavigation key={tenantId} tenantId={tenantId} clinics={clinics.data} patients={patients.data}>{patients.data.length?<ul>{patients.data.map(p=><li key={p.id}><a href={clinicalHref(tenantId,p.id)}>{p.label}</a></li>)}</ul>:<p role="status">Nenhum paciente autorizado nesta clínica.</p>}</ClinicalNavigation>}</section>;
}
