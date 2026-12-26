import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Briefcase,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Lock,
  PlusCircle,
  Trash2,
  Users,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import EmptyState from '../../components/common/EmptyState';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import { opportunityService } from '../../services';
import { formatDate } from '../../utils/formatters';

const ManageOpportunities = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isApproved =
    user?.role === 'admin' ||
    (user?.verificationStatus === 'verified' && user?.isVerified && user?.isActive !== false);
  const [opportunities, setOpportunities] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await opportunityService.getAll({
        mine: 'true',
        limit: 50,
        status: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setOpportunities(res.data?.opportunities || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleTogglePublish = async (opp) => {
    const nextStatus = opp.status === 'Published' ? 'Unpublished' : 'Published';
    try {
      await opportunityService.updateStatus(opp._id, { status: nextStatus });
      toast.success(`Opportunity marked as ${nextStatus}.`);
      await loadListings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await opportunityService.remove(deleteTarget._id);
      toast.success('Opportunity deleted.');
      setDeleteTarget(null);
      await loadListings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Manage Opportunities"
      subtitle="Publish, edit, unpublish, or review applicants for listings created by your organization."
      actions={
        isApproved ? (
          <Link to="/organizer/opportunities/create" className="btn-primary">
            <PlusCircle className="h-4 w-4" /> Create Opportunity
          </Link>
        ) : (
          <span
            title="Your organization must be approved by an administrator before creating opportunities."
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#64748B]"
          >
            <Lock className="h-4 w-4" /> Create Opportunity (Locked)
          </span>
        )
      }
    >
      {!isApproved && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-200">
          <Lock className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            Creating, editing, publishing, and deleting opportunities are locked until your organization is approved by an administrator.
          </span>
        </div>
      )}
      <div className="mb-5 flex flex-wrap gap-2">
        {['All', 'Published', 'Draft', 'Unpublished', 'Closed'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              statusFilter === tab
                ? 'bg-[#8B5CF6] text-white'
                : 'border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl text-[#94A3B8] hover:border-[#22D3EE]/45'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonLoader count={4} type="table" />
      ) : !opportunities.length ? (
        <EmptyState
          icon={Briefcase}
          title="No opportunities yet"
          description="Create your first internship, hackathon, workshop, or scholarship listing."
          actionLabel={isApproved ? 'Create Opportunity' : 'View Verification Status'}
          onAction={() =>
            navigate(isApproved ? '/organizer/opportunities/create' : '/organizer/dashboard')
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[rgba(148,163,184,0.12)] bg-[#0B1020] text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Deadline</th>
                  <th className="px-5 py-3.5">Applicants</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                {opportunities.map((opp) => (
                  <tr key={opp._id} className="hover:bg-[#0B1020]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#F8FAFC]">{opp.title}</p>
                      <p className="text-xs text-[#94A3B8]">
                        {opp.mode} · {opp.location}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#94A3B8]">{opp.category?.name || '—'}</td>
                    <td className="px-5 py-4 text-[#94A3B8]">{formatDate(opp.deadline)}</td>
                    <td className="px-5 py-4">
                      <Link
                        to={`/organizer/applicants?opportunityId=${opp._id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#8B5CF6]/15 px-2.5 py-1 text-xs font-semibold text-[#C4B5FD] hover:bg-brand-100"
                      >
                        <Users className="h-3.5 w-3.5" /> {opp.applicantCount ?? 0}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={opp.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/opportunities/${opp._id}`}
                          title="View Details"
                          className="rounded-lg border border-[rgba(148,163,184,0.16)] p-1.5 text-[#94A3B8] hover:border-[#22D3EE]/45 hover:text-[#A78BFA]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          to={`/organizer/opportunities/${opp._id}/edit`}
                          title="Edit"
                          className="rounded-lg border border-[rgba(148,163,184,0.16)] p-1.5 text-[#94A3B8] hover:border-[#22D3EE]/45 hover:text-[#A78BFA]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(opp)}
                          title={opp.status === 'Published' ? 'Unpublish' : 'Publish'}
                          className="rounded-lg border border-[rgba(148,163,184,0.16)] p-1.5 text-[#94A3B8] hover:border-emerald-300 hover:text-emerald-600"
                        >
                          {opp.status === 'Published' ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Globe className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(opp)}
                          title="Delete"
                          className="rounded-lg border border-red-400/30 p-1.5 text-red-400 hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Opportunity"
        message={`Delete "${deleteTarget?.title}"? All applications and saved entries linked to this listing will also be removed.`}
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
};

export default ManageOpportunities;
