import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, totalPages, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-1.5">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl text-[#94A3B8] transition-colors hover:border-[#22D3EE]/45 hover:text-[#A78BFA] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            className="inline-flex h-9 min-w-[36px] items-center justify-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl px-2 text-sm font-medium text-[#94A3B8] hover:border-[#22D3EE]/45"
          >
            1
          </button>
          {start > 2 && <span className="px-1 text-[#64748B]">…</span>}
        </>
      )}

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2 text-sm font-semibold transition-all ${
            p === page
              ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-sm'
              : 'border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl text-[#94A3B8] hover:border-[#22D3EE]/45 hover:text-[#A78BFA]'
          }`}
        >
          {p}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-[#64748B]">…</span>}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            className="inline-flex h-9 min-w-[36px] items-center justify-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl px-2 text-sm font-medium text-[#94A3B8] hover:border-[#22D3EE]/45"
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl text-[#94A3B8] transition-colors hover:border-[#22D3EE]/45 hover:text-[#A78BFA] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};

export default Pagination;
