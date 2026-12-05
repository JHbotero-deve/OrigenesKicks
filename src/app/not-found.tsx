import { ErrorState } from "@/components/layout/ErrorState";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-gray-50">
      <ErrorState
        title="Página no encontrada"
        description="El producto o la página que buscas no está disponible."
      />
    </main>
  );
}
