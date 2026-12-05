import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/sidebar";
import RootLayout, { metadata } from "@/app/layout";
vi.mock("next/navigation", () => ({ usePathname: () => "/peso" }));
vi.mock("@/lib/data", () => ({ portalMode: () => "demo" }));
vi.mock("@/app/globals.css", () => ({}));
describe("HealthSync identity", () => {
  it("identifies the portal and includes the existing and observational chart destinations", () => {
    render(<Sidebar />);
    expect(
      screen.getByRole("link", { name: "HealthSync — início" }),
    ).toBeInTheDocument();
    const navigation = screen.getByRole("navigation", {
      name: "Navegação principal",
    });
    expect(
      [...navigation.querySelectorAll("a")].map((link) =>
        link.getAttribute("href"),
      ),
    ).toEqual(["/", "/peso", "/atividade", "/frequencia-cardiaca", "/sono", "/qualidade"]);
    expect(
      screen.getByRole("link", { name: "Evolução do peso" }),
    ).toHaveAttribute("aria-current", "page");
  });
  it("provides HealthSync metadata, original favicon and positioning", async () => {
    expect(JSON.stringify(metadata)).toContain("HealthSync");
    expect(metadata.description).toContain(
      "Seus dados de saúde conectados a quem cuida de você.",
    );
    expect(metadata.icons).toEqual({ icon: "/icon.svg" });
    const html = await RootLayout({ children: <p>Synthetic content</p> });
    expect(html.props.lang).toBe("pt-BR");
  });
});
