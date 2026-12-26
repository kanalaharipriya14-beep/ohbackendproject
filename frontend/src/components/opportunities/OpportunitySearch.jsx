import { Search, X } from 'lucide-react';

const OpportunitySearch = ({ value, onChange, placeholder = 'Search by title, organization, or skill...' }) => {
  return (
    <div className="relative flex-1">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search opportunities"
        className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl py-3 pl-11 pr-10 text-sm text-[#F8FAFC] shadow-soft placeholder-slate-400 transition-all focus:border-[#8B5CF6] focus:outline-none focus:ring-4 focus:ring-[#8B5CF6]/10"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#64748B] hover:bg-[rgba(148,163,184,0.12)] hover:text-[#94A3B8]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export default OpportunitySearch;
