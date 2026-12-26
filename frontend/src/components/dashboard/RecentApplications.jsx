import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatters';

const RecentApplications = ({ applications = [], viewAllTo, showStudent = false }) => {
  return (
    <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-bold text-[#F8FAFC]">Recent Applications</h3>
        {viewAllTo && (
          <Link to={viewAllTo} className="text-xs font-semibold text-[#A78BFA] hover:underline">
            View all
          </Link>
        )}
      </div>

      {!applications.length ? (
        <p className="py-8 text-center text-sm text-[#94A3B8]">No applications recorded yet.</p>
      ) : (
        <div className="divide-y divide-[rgba(148,163,184,0.12)]">
          {applications.map((app) => (
            <div
              key={app._id}
              className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                  {showStudent ? app.student?.name || 'Student' : app.opportunity?.title || 'Opportunity'}
                </p>
                <p className="truncate text-xs text-[#94A3B8]">
                  {showStudent
                    ? `Applied to ${app.opportunity?.title || 'Opportunity'}`
                    : app.opportunity?.organization || 'Organization'}{' '}
                  · {formatDate(app.appliedAt)}
                </p>
              </div>
              <StatusBadge status={app.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentApplications;
