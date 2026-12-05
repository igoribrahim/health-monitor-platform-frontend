"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Footprints,
  Database, HeartPulse, Moon,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
const links = [
  { href: "/", label: "Visão geral", icon: LayoutDashboard },
  { href: "/peso", label: "Evolução do peso", icon: ChartNoAxesCombined },
  { href: "/atividade", label: "Atividade física", icon: Footprints },
  { href: "/frequencia-cardiaca", label: "Frequência cardíaca", icon: HeartPulse },
  { href: "/sono", label: "Sono registrado", icon: Moon },
  { href: "/qualidade", label: "Qualidade dos dados", icon: Database },
];
export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="HealthSync — início">
        <span className="brand-icon">
          <svg
            viewBox="0 0 32 32"
            width="27"
            height="27"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 7v18M26 7v18M6 16h20"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="m8 16 5-6 6 12 5-6"
              stroke="#16a89a"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span>
          Health<span className="brand-light">Sync</span>
          <small>PORTAL MÉDICO</small>
        </span>
      </Link>
      <p className="nav-section">ACOMPANHAMENTO</p>
      <nav aria-label="Navegação principal">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={path === href ? "page" : undefined}
            className={path === href ? "nav-link active" : "nav-link"}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
            {path === href && (
              <span className="nav-active-dot" aria-hidden="true" />
            )}
          </Link>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="privacy-card">
          <ShieldCheck size={22} aria-hidden="true" />
          <strong>Cuidado com contexto</strong>
          <p>Seus dados de saúde conectados a quem cuida de você.</p>
        </div>
        <div className="sidebar-footer">
          <span>HealthSync</span>
          <ArrowUpRight size={13} aria-hidden="true" />
        </div>
        <small className="version">MVP · Portal de acompanhamento</small>
      </div>
    </aside>
  );
}
