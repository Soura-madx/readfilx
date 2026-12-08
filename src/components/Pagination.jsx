import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pageSize, total, onPage }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  const go = (p) => {
    const next = Math.min(totalPages, Math.max(1, p));
    if (next === page) return;
    onPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nums = [...new Set([1, totalPages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= totalPages))].sort(
    (a, b) => a - b
  );
  const items = [];
  nums.forEach((n, i) => {
    if (i && n - nums[i - 1] > 1) items.push(`gap-${n}`);
    items.push(n);
  });

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="pager">
      <span className="pager-info">
        Showing <b>{from}</b>–<b>{to}</b> of <b>{total}</b>
      </span>
      <div className="pager-btns">
        <button className="pager-btn" onClick={() => go(page - 1)} disabled={page === 1} aria-label="Previous page">
          <ChevronLeft size={16} />
        </button>
        {items.map((it) =>
          typeof it === 'string' ? (
            <span key={it} className="pager-gap">
              …
            </span>
          ) : (
            <button
              key={it}
              className={`pager-btn ${it === page ? 'on' : ''}`}
              onClick={() => go(it)}
              aria-current={it === page ? 'page' : undefined}
            >
              {it}
            </button>
          )
        )}
        <button className="pager-btn" onClick={() => go(page + 1)} disabled={page === totalPages} aria-label="Next page">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
