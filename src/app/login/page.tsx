const messages:Record<string,string>={session:"Sua sessão é inválida ou expirou. Entre novamente.",denied:"Acesso negado. A identidade precisa estar previamente habilitada para este piloto.",provider:"O provedor de identidade está indisponível ou ainda não foi configurado. Tente novamente mais tarde."};
export default async function LoginPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const reason=(await searchParams).reason;
  return <section className="clinical-panel identity-panel"><h1>Entrar no HealthSync</h1><p>Piloto privado · Microsoft Entra External ID</p>
    {typeof reason==="string" && messages[reason] && <p role="alert">{messages[reason]}</p>}
    <form method="get" action="/auth/login"><button type="submit">Entrar com Microsoft Entra</button></form>
    <p>Somente identidades previamente habilitadas. Cadastro público indisponível.</p>
  </section>;
}
