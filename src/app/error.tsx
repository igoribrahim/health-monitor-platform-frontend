"use client";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section role="alert" className="error-state">
      <AlertCircle aria-hidden="true" />
      <div>
        <h2>Não foi possível carregar esta página</h2>
        <p>Tente novamente. Nenhum detalhe sensível do erro é exibido.</p>
        <Button onClick={reset}>Tentar novamente</Button>
      </div>
    </section>
  );
}
