import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Globe,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { adminService } from '../../services';
import { formatDate, formatDateTime, resolveAssetUrl } from '../../utils/formatters';

const FILTER_TABS = [
  { key: 'All', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'verified', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'suspended', label: 'Suspended' },
];

const ManageOrganizers = () => {
  const [organizers, setOrganizers] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, verified: 0, rejected: 0, suspended: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filterStatus, setFilterStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Review Details Modal
  const [reviewOrg, setReviewOrg] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  // Confirmation Modal for Approve / Reject / Suspend / Reactivate
  const [confirmState, setConfirmState] = useState(null); // { org, action, status, requiresReason, title }
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOrganizers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getOrganizers({
        verificationStatus: filterStatus !== 'All' ? filterStatus : undefined,
        search: search.trim() || undefined,
        sort,
        page,
        limit: 12,
      });
      setOrganizers(res.data?.organizers || []);
      if (res.data?.stats) setStats(res.data.stats);
      if (res.data?.pagination) setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search, sort, page]);

  useEffect(() => {
    const t = setTimeout(loadOrganizers, 220);
    return () => clearTimeout(t);
  }, [loadOrganizers]);

  const openReview = async (org) => {
    setReviewOrg(org);
    setReviewLoading(true);
    try {
      const res = await adminService.getOrganizerById(org._id);
      if (res.data?.organizer) setReviewOrg(res.data.organizer);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  const openActionConfirm = (org, action) => {
    setReason('');
    const map = {
      approve: {
        title: 'Approve Recruiter',
        status: 'verified',
        requiresReason: false,
        description: `Approve "${org.organizationName || org.name}"? They will immediately be able to create and publish opportunities with a verified badge.`,
        confirmLabel: 'Approve Recruiter',
        variant: 'success',
      },
      reject: {
        title: 'Reject Verification Request',
        status: 'rejected',
        requiresReason: true,
        description: `Provide a clear reason for rejecting "${org.organizationName || org.name}". They will be notified and allowed to update and resubmit.`,
        confirmLabel: 'Reject Request',
        variant: 'danger',
      },
      suspend: {
        title: 'Suspend Recruiter',
        status: 'suspended',
        requiresReason: true,
        description: `Suspend "${org.organizationName || org.name}"? Their published listings will immediately be hidden from students without deleting any data.`,
        confirmLabel: 'Suspend Recruiter',
        variant: 'danger',
      },
      reactivate: {
        title: 'Reactivate Recruiter',
        status: 'reactivate',
        requiresReason: false,
        description: `Reactivate "${org.organizationName || org.name}" and restore their permitted access?`,
        confirmLabel: 'Reactivate Account',
        variant: 'primary',
      },
    };
    setConfirmState({ org, action, ...map[action] });
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    if (confirmState.requiresReason && !reason.trim()) {
      toast.error('Please enter a reason before continuing.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminService.verifyOrganizer(confirmState.org._id, {
        verificationStatus: confirmState.status,
        action: confirmState.action,
        reason: reason.trim(),
        note: reason.trim(),
      });
      toast.success(res.message || 'Verification status updated.');
      setConfirmState(null);
      setReason('');
      if (reviewOrg && reviewOrg._id === confirmState.org._id) {
        setReviewOrg(res.data?.organizer || null);
      }
      await loadOrganizers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Organizer Verification"
      subtitle="Approve, reject, suspend, or reactivate recruiter accounts with full audit history."
      actions={
        <Button
          variant="secondary"
          icon={Download}
          onClick={() =>
            adminService
              .downloadCsv('organizers')
              .then(() => toast.success('Organizers CSV exported!'))
              .catch((e) => toast.error(e.message))
          }
        >
          Export CSV
        </Button>
      }
    >
      {/* Live Verification KPI Stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Recruiters" value={stats.total} icon={Building2} color="brand" index={0} />
        <StatCard title="Pending Requests" value={stats.pending} icon={Clock} color="amber" index={1} />
        <StatCard title="Approved" value={stats.verified} icon={ShieldCheck} color="emerald" index={2} />
        <StatCard title="Rejected" value={stats.rejected} icon={XCircle} color="red" index={3} />
        <StatCard title="Suspended" value={stats.suspended} icon={Ban} color="navy" index={4} />
      </div>

      {/* Filters & Controls */}
      <div className="gradient-border-card mb-6 space-y-4 rounded-2xl p-4 shadow-card">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setFilterStatus(tab.key);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                filterStatus === tab.key
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow'
                  : 'border border-white/10 bg-white/5 text-[#94A3B8] hover:border-[#22D3EE]/40 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search recruiter name, organization, type, or email..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input-field py-2 text-xs"
            aria-label="Sort verification requests"
          >
            <option value="newest">Newest Registered</option>
            <option value="requested">Recently Requested</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Organization Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Verification Table */}
      {loading ? (
        <SkeletonLoader count={4} type="table" />
      ) : !organizers.length ? (
        <EmptyState
          icon={ShieldCheck}
          title="No recruiters match your filter"
          description="Try clearing the search or switching verification status tabs."
        />
      ) : (
        <div className="gradient-border-card overflow-hidden rounded-2xl shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-white/10 bg-[#070812]/65 text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Recruiter</th>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Registered</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {organizers.map((org) => (
                  <tr key={org._id} className="transition-colors hover:bg-white/5">
                    <td className="px-5 py-4 font-semibold text-[#F8FAFC]">{org.name}</td>
                    <td className="px-5 py-4 text-[#E2E8F0]">
                      {org.organizationName || 'Unnamed Org'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      {org.organizationType || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">{org.email}</td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      {formatDate(org.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={org.verificationStatus || 'pending'} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Eye}
                          onClick={() => openReview(org)}
                        >
                          View
                        </Button>
                        {org.verificationStatus !== 'verified' &&
                          org.verificationStatus !== 'suspended' && (
                            <Button
                              size="sm"
                              variant="success"
                              icon={CheckCircle2}
                              onClick={() => openActionConfirm(org, 'approve')}
                            >
                              Approve
                            </Button>
                          )}
                        {org.verificationStatus === 'pending' && (
                          <Button
                            size="sm"
                            variant="danger"
                            icon={XCircle}
                            onClick={() => openActionConfirm(org, 'reject')}
                          >
                            Reject
                          </Button>
                        )}
                        {org.verificationStatus === 'suspended' && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={RefreshCw}
                            onClick={() => openActionConfirm(org, 'reactivate')}
                          >
                            Reactivate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={(p) => setPage(p)}
      />

      {/* ADMIN REVIEW DETAILS MODAL */}
      <Modal
        isOpen={Boolean(reviewOrg)}
        onClose={() => setReviewOrg(null)}
        title={reviewOrg?.organizationName || 'Recruiter Review'}
        subtitle={`Submitted by ${reviewOrg?.name || ''}`}
        size="xl"
      >
        {reviewOrg && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#070812]/60 p-4">
              <div className="flex items-center gap-4">
                {reviewOrg.organizationLogo ? (
                  <img
                    src={resolveAssetUrl(reviewOrg.organizationLogo)}
                    alt={reviewOrg.organizationName}
                    className="h-14 w-14 rounded-2xl object-cover ring-1 ring-[#22D3EE]/40"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B5CF6]/15 text-[#A78BFA]">
                    <Building2 className="h-7 w-7" />
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">
                    {reviewOrg.organizationName || 'Unnamed Organization'}
                  </h3>
                  <p className="text-xs text-[#22D3EE]">{reviewOrg.organizationType || 'Organization'}</p>
                </div>
              </div>
              <StatusBadge status={reviewOrg.verificationStatus || 'pending'} />
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[#64748B]">Full Name</p>
                <p className="mt-0.5 font-semibold text-[#F8FAFC]">{reviewOrg.name}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Work Email</p>
                <p className="mt-0.5 font-semibold text-[#F8FAFC]">{reviewOrg.email}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Phone Number</p>
                <p className="mt-0.5 font-semibold text-[#F8FAFC]">{reviewOrg.phone || '—'}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Registration Date</p>
                <p className="mt-0.5 font-semibold text-[#F8FAFC]">{formatDateTime(reviewOrg.createdAt)}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Opportunities Posted</p>
                <p className="mt-0.5 font-semibold text-[#F8FAFC]">{reviewOrg.opportunityCount ?? 0}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Website</p>
                {reviewOrg.organizationWebsite ? (
                  <a
                    href={
                      reviewOrg.organizationWebsite.startsWith('http')
                        ? reviewOrg.organizationWebsite
                        : `https://${reviewOrg.organizationWebsite}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#22D3EE] hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" /> {reviewOrg.organizationWebsite}
                  </a>
                ) : (
                  <p className="mt-0.5 text-[#94A3B8]">—</p>
                )}
              </div>
            </div>

            <div>
              <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                Organization Description
              </h4>
              <p className="whitespace-pre-line rounded-xl border border-white/10 bg-[#070812]/55 p-4 text-sm text-[#CBD5E1]">
                {reviewOrg.organizationDescription || 'No description provided.'}
              </p>
            </div>

            {/* Verification History */}
            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                <History className="h-3.5 w-3.5 text-[#22D3EE]" /> Verification History
              </h4>
              {reviewLoading ? (
                <p className="text-xs text-[#64748B]">Loading history...</p>
              ) : !reviewOrg.verificationHistory?.length ? (
                <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-[#94A3B8]">
                  No previous review history recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {[...reviewOrg.verificationHistory].reverse().map((h, i) => (
                    <div
                      key={i}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-[#070812]/50 p-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={h.status} />
                          <span className="text-[#94A3B8]">{formatDateTime(h.changedAt)}</span>
                        </div>
                        {h.note && <p className="mt-1 text-[#CBD5E1]">{h.note}</p>}
                      </div>
                      {h.changedBy?.name && (
                        <span className="text-[11px] text-[#64748B]">Reviewed by {h.changedBy.name}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 pt-4">
              {reviewOrg.verificationStatus !== 'verified' &&
                reviewOrg.verificationStatus !== 'suspended' && (
                  <Button
                    variant="success"
                    icon={CheckCircle2}
                    onClick={() => openActionConfirm(reviewOrg, 'approve')}
                  >
                    Approve Recruiter
                  </Button>
                )}
              {reviewOrg.verificationStatus !== 'rejected' &&
                reviewOrg.verificationStatus !== 'suspended' && (
                  <Button
                    variant="danger"
                    icon={XCircle}
                    onClick={() => openActionConfirm(reviewOrg, 'reject')}
                  >
                    Reject Recruiter
                  </Button>
                )}
              {reviewOrg.verificationStatus !== 'suspended' && (
                <Button
                  variant="secondary"
                  icon={Ban}
                  onClick={() => openActionConfirm(reviewOrg, 'suspend')}
                >
                  Suspend Recruiter
                </Button>
              )}
              {reviewOrg.verificationStatus === 'suspended' && (
                <Button
                  variant="primary"
                  icon={RefreshCw}
                  onClick={() => openActionConfirm(reviewOrg, 'reactivate')}
                >
                  Reactivate Recruiter
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* CONFIRMATION + REASON MODAL */}
      <Modal
        isOpen={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title || 'Confirm Action'}
        size="md"
      >
        {confirmState && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[#CBD5E1]">{confirmState.description}</p>
            <div>
              <label htmlFor="verifyReason" className="label-text">
                {confirmState.requiresReason ? (
                  <>
                    Reason <span className="text-red-400">*</span>
                  </>
                ) : (
                  'Note (optional)'
                )}
              </label>
              <textarea
                id="verifyReason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required={confirmState.requiresReason}
                placeholder={
                  confirmState.requiresReason
                    ? 'Explain clearly why this action is being taken...'
                    : 'Optional note included in the recruiter notification...'
                }
                className="input-field resize-y"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" onClick={() => setConfirmState(null)}>
                Cancel
              </Button>
              <Button
                variant={confirmState.variant}
                loading={submitting}
                onClick={handleConfirmAction}
              >
                {confirmState.confirmLabel}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default ManageOrganizers;
