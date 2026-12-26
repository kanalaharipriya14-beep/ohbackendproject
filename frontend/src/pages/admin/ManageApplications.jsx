import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download, Search } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import Button from '../../components/common/Button';
import { adminService } from '../../services';
import { formatDate } from '../../utils/formatters';

const ManageApplications = () => {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadApps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getApplications({
        status: statusFilter !== 'All' ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      setApplications(res.data?.applications || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadApps, 250);
    return () => clearTimeout(t);
  }, [loadApps]);

  return (
    <DashboardLayout
      title="Monitor Applications"
      subtitle="Oversee all student applications across every organizer and category."
      actions={
        <Button
          variant="secondary"
          icon={Download}
          onClick={() =>
            adminService
              .downloadCsv('applications')
              .then(() => toast.success('Applications CSV exported!'))
              .catch((e) => toast.error(e.message))
          }
        >
          Export CSV
        </Button>
      }
    >
      <div className="mb-6 grid gap-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-4 shadow-soft sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, opportunity, or org..."
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field py-2 text-xs"
        >
          <option value="All">All Statuses</option>
          {['Pending', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected', 'Withdrawn'].map(
            (st) => (
              <option key={st} value={st}>
                {st}
              </option>
            )
          )}
        </select>
      </div>

      {loading ? (
        <SkeletonLoader count={5} type="table" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[rgba(148,163,184,0.12)] bg-[#0B1020] text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Opportunity</th>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Applied On</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-[#0B1020]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#F8FAFC]">{app.student?.name || '—'}</p>
                      <p className="text-xs text-[#94A3B8]">{app.student?.email || '—'}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-[#E2E8F0]">
                      {app.opportunity?.title || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      {app.opportunity?.organization || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">{formatDate(app.appliedAt)}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ManageApplications;
