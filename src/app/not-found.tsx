import Link from "next/link";
export default function NotFound() {
  return (
    <section className="empty-state">
      <h1>Página não encontrada</h1>
      <p>Escolha uma das páginas de acompanhamento.</p>
      <Link href="/" className="text-link">
        Voltar à visão geral
      </Link>
    </section>
  );
}
