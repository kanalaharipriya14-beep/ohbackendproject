import { SlidersHorizontal, RotateCcw } from 'lucide-react';

const OpportunityFilters = ({ categories = [], filters, onChange, onReset }) => {
  const update = (key, value) => onChange({ ...filters, [key]: value, page: 1 });

  return (
    <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-4 shadow-soft sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
          <SlidersHorizontal className="h-4 w-4 text-brand-500" />
          Filter Opportunities
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8] transition-colors hover:text-[#A78BFA]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-mode" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Mode
          </label>
          <select
            id="filter-mode"
            value={filters.mode}
            onChange={(e) => update('mode', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="All">Any Mode</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Onsite">Onsite</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-payment" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Compensation
          </label>
          <select
            id="filter-payment"
            value={filters.paymentType}
            onChange={(e) => update('paymentType', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="All">Paid & Unpaid</option>
            <option value="Paid">Paid / Prize</option>
            <option value="Unpaid">Unpaid / Free</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-location" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Location
          </label>
          <input
            id="filter-location"
            type="text"
            value={filters.location}
            onChange={(e) => update('location', e.target.value)}
            placeholder="e.g. Bengaluru, Online"
            className="input-field py-2 text-xs"
          />
        </div>

        <div>
          <label htmlFor="filter-sort" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Sort By
          </label>
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) => update('sort', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="newest">Newest First</option>
            <option value="deadline">Deadline Soonest</option>
            <option value="relevance">Featured / Relevance</option>
          </select>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="filter-source-type" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Opportunity Type
          </label>
          <select
            id="filter-source-type"
            value={filters.sourceType || 'All'}
            onChange={(e) => update('sourceType', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="All">All Opportunities</option>
            <option value="internal">Internal Opportunities</option>
            <option value="external">External Opportunities</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-source-name" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Source
          </label>
          <select
            id="filter-source-name"
            value={filters.sourceName || 'All'}
            onChange={(e) => update('sourceName', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="All">Any Source</option>
            <option value="OpportunityHub Recruiter">OpportunityHub Recruiter</option>
            <option value="Remotive">Remotive</option>
            <option value="Arbeitnow">Arbeitnow</option>
            <option value="Adzuna India">Adzuna India</option>
            <option value="Community Submission">Community Submission</option>
            <option value="Manual Admin Listing">Manual Admin Listing</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-skill" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Required Skills
          </label>
          <input
            id="filter-skill"
            type="text"
            value={filters.skill}
            onChange={(e) => update('skill', e.target.value)}
            placeholder="e.g. React, Python, Figma"
            className="input-field py-2 text-xs"
          />
        </div>
        <div>
          <label htmlFor="filter-deadline" className="mb-1 block text-xs font-medium text-[#94A3B8]">
            Deadline Before
          </label>
          <input
            id="filter-deadline"
            type="date"
            value={filters.deadlineBefore}
            onChange={(e) => update('deadlineBefore', e.target.value)}
            className="input-field py-2 text-xs"
          />
        </div>
      </div>
    </div>
  );
};

export default OpportunityFilters;
