import Link from "next/link";
import { headers } from "next/headers";
import { requireSession } from "@/lib/current-session";
import type { Metadata } from "next";
import {
  ShieldCheck,
  FlaskConical,
  Stethoscope,
  ChevronRight,
} from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { portalMode } from "@/lib/data";
import "./globals.css";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = {
  title: {
    default: "Visão geral | HealthSync",
    template: "%s | HealthSync",
  },
  description:
    "HealthSync — Seus dados de saúde conectados a quem cuida de você.",
  applicationName: "HealthSync",
  icons: { icon: "/icon.svg" },
  robots: { index: false, follow: false },
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const demo = portalMode() === "demo";
  let identity = null;
  if (portalMode() === "api") {
    const path = (await headers()).get("x-healthsync-path") ?? "/";
    if (path !== "/login" && !path.startsWith("/auth/")) identity = await requireSession();
  }
  return (
    <html lang="pt-BR">
      <body>
        <a href="#main-content" className="skip-link">
          Pular para o conteúdo
        </a>
        <div className="app-shell">
          <Sidebar />
          <div className="main-shell">
            <header className="topbar">
              <div className="breadcrumb">
                <Stethoscope size={18} aria-hidden="true" />
                <span>HealthSync</span>
                <ChevronRight size={14} aria-hidden="true" />
                <strong>Acompanhamento</strong>
              </div>
              <div className="topbar-right">
                {identity && <><Link href="/clinicas" prefetch={false}>Clínicas e pacientes</Link><a href="/acesso">Acesso e compartilhamento</a><form method="post" action="/auth/logout"><input type="hidden" name="csrf" value={identity.csrf_token}/><button type="submit">Sair</button></form></>}
                <span>
                  <span className="live-dot" />{" "}
                  {demo ? "Dados sintéticos" : "Integração de desenvolvimento"}
                </span>
                <span
                  className="portal-avatar"
                  aria-label="Portal de acompanhamento"
                >
                  <Stethoscope size={18} aria-hidden="true" />
                </span>
              </div>
            </header>
            <div className={`environment-banner ${demo ? "demo" : ""}`}>
              <FlaskConical size={16} aria-hidden="true" />
              <strong>
                {demo
                  ? "Ambiente de demonstração"
                  : "Ambiente de desenvolvimento"}
              </strong>
              <span>
                {demo
                  ? "Dados exclusivamente sintéticos · referência: outubro de 2026"
                  : "Exibição restrita à API configurada no servidor"}
              </span>
            </div>
            <main id="main-content" className="main-content">
              {children}
            </main>
            <footer className="page-footer">
              <span>
                <ShieldCheck size={14} aria-hidden="true" />
                HealthSync · Origem e contexto
              </span>
              <span>
                Informações para acompanhamento. Não constituem diagnóstico
                clínico.
              </span>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
