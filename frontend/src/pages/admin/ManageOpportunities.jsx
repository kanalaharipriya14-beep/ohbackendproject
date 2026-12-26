import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Download,
  Eye,
  EyeOff,
  Globe,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import Button from '../../components/common/Button';
import { adminService, opportunityService } from '../../services';
import { formatDate } from '../../utils/formatters';

const AdminManageOpportunities = () => {
  const [opportunities, setOpportunities] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getOpportunities({
        status: statusFilter !== 'All' ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      setOpportunities(res.data?.opportunities || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadAll, 250);
    return () => clearTimeout(t);
  }, [loadAll]);

  const handleStatusUpdate = async (opp, payload, successMsg) => {
    try {
      await opportunityService.updateStatus(opp._id, payload);
      toast.success(successMsg);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await opportunityService.remove(deleteTarget._id);
      toast.success('Opportunity deleted permanently.');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Moderate Opportunities"
      subtitle="Feature, publish, unpublish, or remove opportunity listings across the entire platform."
      actions={
        <Button
          variant="secondary"
          icon={Download}
          onClick={() =>
            adminService
              .downloadCsv('opportunities')
              .then(() => toast.success('Opportunities CSV exported!'))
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
            placeholder="Search title, org, or location..."
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field py-2 text-xs"
        >
          <option value="All">All Statuses</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Unpublished">Unpublished</option>
          <option value="Closed">Closed</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <SkeletonLoader count={5} type="table" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[rgba(148,163,184,0.12)] bg-[#0B1020] text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Opportunity</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Applicants</th>
                  <th className="px-5 py-3.5">Deadline</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                {opportunities.map((opp) => (
                  <tr key={opp._id} className="hover:bg-[#0B1020]/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[#F8FAFC]">{opp.title}</p>
                        {opp.isFeatured && (
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" title="Featured" />
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8]">{opp.organization}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">{opp.category?.name || '—'}</td>
                    <td className="px-5 py-4 text-xs font-semibold text-[#E2E8F0]">
                      {opp.applicantCount ?? 0}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">{formatDate(opp.deadline)}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={opp.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/opportunities/${opp._id}`}
                          title="View Details"
                          className="rounded-lg border border-[rgba(148,163,184,0.16)] p-1.5 text-[#94A3B8] hover:border-[#22D3EE]/45"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          title={opp.isFeatured ? 'Remove Featured' : 'Mark Featured'}
                          onClick={() =>
                            handleStatusUpdate(
                              opp,
                              { isFeatured: !opp.isFeatured },
                              opp.isFeatured ? 'Removed from featured.' : 'Highlighted as featured!'
                            )
                          }
                          className={`rounded-lg border p-1.5 ${
                            opp.isFeatured
                              ? 'border-amber-300 bg-amber-500/15 text-amber-600'
                              : 'border-[rgba(148,163,184,0.16)] text-[#94A3B8] hover:border-amber-300 hover:text-amber-600'
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title={opp.status === 'Published' ? 'Unpublish' : 'Publish'}
                          onClick={() =>
                            handleStatusUpdate(
                              opp,
                              { status: opp.status === 'Published' ? 'Unpublished' : 'Published' },
                              `Opportunity status updated.`
                            )
                          }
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
                          title="Delete Opportunity"
                          onClick={() => setDeleteTarget(opp)}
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
        title="Remove Opportunity"
        message={`Permanently delete "${deleteTarget?.title}" and all linked applications?`}
        confirmLabel="Delete"
      />
    </DashboardLayout>
  );
};

export default AdminManageOpportunities;
