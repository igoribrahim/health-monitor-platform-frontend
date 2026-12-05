import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/current-session";
import { backendUrl, sessionCookie } from "@/lib/auth-server";
import { portalMode } from "@/lib/data";
import { formatDate } from "@/lib/presentation";
import { z } from "zod";
const sharesSchema=z.array(z.object({id:z.uuid(),clinician_id:z.uuid(),granted_at:z.string(),expires_at:z.string().nullable(),revoked_at:z.string().nullable(),active:z.boolean()}));
export default async function AccessPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  if (portalMode()!=="api") return <section className="clinical-panel"><h1>Acesso ao piloto privado</h1><p>O modo demonstrativo contém apenas fixtures e não representa uma sessão autenticada.</p></section>;
  const identity=await requireSession();
  const reason=(await searchParams).reason;
  let shares:z.infer<typeof sharesSchema>=[];
  if (identity.role==="PATIENT") {
    const response=await fetch(new URL("/api/v1/access/shares",backendUrl()),{headers:{Cookie:`${sessionCookie}=${(await cookies()).get(sessionCookie)?.value??""}`},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
    if (!response.ok) redirect("/login?reason="+(response.status===401 ? "session" : "denied"));
    shares=sharesSchema.parse(await response.json());
  }
  return <section className="clinical-panel identity-panel"><h1>Acesso e compartilhamento</h1><p>Perfil: {identity.role==="PATIENT" ? "Paciente" : "Médica"}</p>
    {reason && <p role="alert">A operação não foi autorizada. Atualize a sessão e tente novamente.</p>}
    {identity.role==="CLINICIAN" ? <><h2>Pacientes com compartilhamento ativo</h2>{!identity.patients.length ? <p>Nenhum paciente compartilha dados com esta identidade.</p> : <form method="post" action="/access/select"><input type="hidden" name="csrf" value={identity.csrf_token}/><label>Paciente<select name="patient_id">{identity.patients.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label><button type="submit">Visualizar paciente</button></form>}</> : <>
      <h2>Compartilhar com médica previamente habilitada</h2>
      {!identity.clinicians.length ? <p>Nenhuma médica habilitada neste tenant.</p> : <form method="post" action="/access/grant"><input type="hidden" name="csrf" value={identity.csrf_token}/><label>Médica<select name="clinician_id">{identity.clinicians.map(c=><option key={c.id} value={c.id}>Médica habilitada · {c.id}</option>)}</select></label><label>Expiração opcional (UTC)<input type="datetime-local" name="expires_at"/></label><button type="submit">Conceder acesso de leitura</button></form>}
      <h2>Compartilhamentos</h2>{!shares.length ? <p>Nenhum compartilhamento concedido.</p> : <ul>{shares.map(share=><li key={share.id}><p>Médica · {share.clinician_id} · {share.active ? "Ativo" : "Inativo"}</p><p>Concedido em {formatDate(share.granted_at,true)} · expiração: {formatDate(share.expires_at,true)}</p>{share.active && <form method="post" action="/access/revoke"><input type="hidden" name="csrf" value={identity.csrf_token}/><input type="hidden" name="share_id" value={share.id}/><button type="submit">Revogar acesso</button></form>}</li>)}</ul>}
      <Link className="text-link" href="/">Visualizar meus dados</Link>
    </>}
    <form action="/auth/logout" method="post"><input type="hidden" name="csrf" value={identity.csrf_token}/><button type="submit">Sair</button></form>
  </section>;
}
