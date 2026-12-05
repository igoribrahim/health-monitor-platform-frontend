export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="loading-state">
      <p>Carregando registros…</p>
      <div className="skeleton-grid">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="skeleton" />
        ))}
      </div>
      <div className="skeleton skeleton-chart" />
    </div>
  );
}
