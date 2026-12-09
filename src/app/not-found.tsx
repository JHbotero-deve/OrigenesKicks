import { ErrorState } from "@/components/layout/ErrorState";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#06090E] text-slate-100">
      <ErrorState
        title="Página no encontrada"
        description="El producto o la página que buscas no está disponible."
      />
    </main>
  );
}
