import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatters';

const RecentOpportunities = ({ opportunities = [], viewAllTo }) => {
  return (
    <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-bold text-[#F8FAFC]">Recent Opportunities</h3>
        {viewAllTo && (
          <Link to={viewAllTo} className="text-xs font-semibold text-[#A78BFA] hover:underline">
            View all
          </Link>
        )}
      </div>

      {!opportunities.length ? (
        <p className="py-8 text-center text-sm text-[#94A3B8]">No opportunities posted yet.</p>
      ) : (
        <div className="divide-y divide-[rgba(148,163,184,0.12)]">
          {opportunities.map((opp) => (
            <div
              key={opp._id}
              className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <Link
                  to={`/opportunities/${opp._id}`}
                  className="truncate text-sm font-semibold text-[#F8FAFC] hover:text-[#A78BFA]"
                >
                  {opp.title}
                </Link>
                <p className="truncate text-xs text-[#94A3B8]">
                  {opp.organization} · {opp.category?.name || 'General'} · Deadline {formatDate(opp.deadline)}
                </p>
              </div>
              <StatusBadge status={opp.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentOpportunities;
