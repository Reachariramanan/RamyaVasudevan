/** Previous / numbered / next. Pages replace one another, so the browser never holds them all. */
export default function Pager({ page, pages, onPage, label, back = 'Newer', forward = 'Older' }) {
  if (pages <= 1) return null;
  // First, last and the neighbours of the current page; a gap is shown as an ellipsis.
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="pager" aria-label={label}>
      <button type="button" className="genre-chip" disabled={page === 1} onClick={() => onPage(page - 1)}>‹ {back}</button>
      {shown.map((n, i) => (
        <span key={n}>
          {i > 0 && n - shown[i - 1] > 1 && <span className="pager-gap">…</span>}
          <button type="button" className={n === page ? 'genre-chip on' : 'genre-chip'} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</button>
        </span>
      ))}
      <button type="button" className="genre-chip" disabled={page === pages} onClick={() => onPage(page + 1)}>{forward} ›</button>
    </nav>
  );
}
