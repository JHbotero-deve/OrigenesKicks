export default function ContentLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3"
    >
      <div
        className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600"
        aria-hidden="true"
      />
      <p className="text-xs font-semibold tracking-wide text-slate-600">
        Cargando vitrina...
      </p>
    </div>
  );
}
