import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ExternalLink, FileText, Undo2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import EmptyState from '../../components/common/EmptyState';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import { applicationService } from '../../services';
import { formatDate } from '../../utils/formatters';

const STATUS_TABS = ['All', 'Pending', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected', 'Withdrawn'];

const MyApplications = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await applicationService.getMy({
        status: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setApplications(res.data?.applications || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await applicationService.withdrawOrDelete(withdrawTarget._id);
      toast.success('Application withdrawn.');
      setWithdrawTarget(null);
      await loadApplications();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <DashboardLayout
      title="My Applications"
      subtitle="Monitor the live status of every opportunity you have applied for."
      actions={
        <Link to="/explore" className="btn-primary">
          Find More Opportunities
        </Link>
      }
    >
      {/* Status Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              statusFilter === tab
                ? 'bg-[#8B5CF6] text-white shadow-sm'
                : 'border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl text-[#94A3B8] hover:border-[#22D3EE]/45'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonLoader count={4} type="table" />
      ) : !applications.length ? (
        <EmptyState
          icon={FileText}
          title="No applications found"
          description={
            statusFilter === 'All'
              ? 'You haven’t applied to any opportunities yet. Explore live listings to get started!'
              : `No applications currently in "${statusFilter}" status.`
          }
          actionLabel="Explore Opportunities"
          onAction={() => navigate('/explore')}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[rgba(148,163,184,0.12)] bg-[#0B1020] text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Opportunity</th>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Applied On</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Last Updated</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                {applications.map((app) => {
                  const canWithdraw = ['Pending', 'Under Review', 'Shortlisted'].includes(app.status);
                  return (
                    <tr key={app._id} className="transition-colors hover:bg-[#0B1020]/60">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#F8FAFC]">
                          {app.opportunity?.title || 'Removed Opportunity'}
                        </p>
                        {app.opportunity?.category?.name && (
                          <p className="text-xs text-[#94A3B8]">{app.opportunity.category.name}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-[#94A3B8]">
                        {app.opportunity?.organization || '—'}
                      </td>
                      <td className="px-5 py-4 text-[#94A3B8]">{formatDate(app.appliedAt)}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-5 py-4 text-[#94A3B8]">{formatDate(app.updatedAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {app.opportunity?._id && (
                            <Link
                              to={`/opportunities/${app.opportunity._id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[rgba(148,163,184,0.16)] px-2.5 py-1.5 text-xs font-semibold text-[#94A3B8] hover:border-[#22D3EE]/45 hover:text-[#A78BFA]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> View
                            </Link>
                          )}
                          {canWithdraw && (
                            <button
                              type="button"
                              onClick={() => setWithdrawTarget(app)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/15"
                            >
                              <Undo2 className="h-3.5 w-3.5" /> Withdraw
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={handleWithdraw}
        loading={withdrawing}
        title="Withdraw Application"
        message={`Are you sure you want to withdraw your application for "${withdrawTarget?.opportunity?.title}"?`}
        confirmLabel="Withdraw"
      />
    </DashboardLayout>
  );
};

export default MyApplications;
