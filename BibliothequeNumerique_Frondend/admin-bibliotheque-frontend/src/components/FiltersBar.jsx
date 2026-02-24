import "../styles/filtersBar.css";

export default function FiltersBar({
  title = "Filtres actifs",
  resultsLabel = "Résultats",
  count = 0,
  total = 0,
  filters = [],
  onReset,
  onResetData,
  resetDataLabel = "Réinitialiser données"
}) {
  const hasFilters = filters.length > 0;

  return (
    <div className="filters-bar">
      <div className="filters-bar-left">
        <div className="filters-bar-title">{title}</div>
        <div className="filters-bar-tags">
          {hasFilters ? (
            filters.map((f) => (
              <span key={f.label} className="filters-bar-tag">
                <strong>{f.label}:</strong> {f.value}
              </span>
            ))
          ) : (
            <span className="filters-bar-empty">Aucun filtre actif</span>
          )}
        </div>
      </div>
      <div className="filters-bar-right">
        <div className="filters-bar-count">
          {resultsLabel}: <strong>{count}</strong>
          {total ? <span className="filters-bar-total"> / {total}</span> : null}
        </div>
        {onReset ? (
          <button type="button" className="filters-bar-reset" onClick={onReset}>
            Réinitialiser
          </button>
        ) : null}
        {onResetData ? (
          <button type="button" className="filters-bar-reset filters-bar-reset-danger" onClick={onResetData}>
            {resetDataLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
