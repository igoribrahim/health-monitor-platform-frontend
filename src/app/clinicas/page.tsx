import {clinicalClient} from "@/lib/clinical-data";
import {clinicalHref} from "@/lib/clinical-context";
import {PageHeader,ErrorState} from "@/components/analytics-ui";
export const dynamic="force-dynamic";
export default async function Clinics(){
 const result=await (await clinicalClient()).clinics();
 return <section><PageHeader title="Clínicas" description="Selecione explicitamente a clínica para consultar seus pacientes autorizados."/>{!result.ok?<ErrorState error={result.error}/>:result.data.length?<ul>{result.data.map(c=><li key={c.tenant_id}><a href={clinicalHref(c.tenant_id)}>{c.display_name}</a></li>)}</ul>:<p role="status">Nenhuma clínica disponível para esta conta.</p>}</section>;
}
