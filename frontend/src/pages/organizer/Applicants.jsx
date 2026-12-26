import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Eye, Lock, Search, Users } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { applicationService, documentService, opportunityService } from '../../services';
import { formatDate, formatFileSize } from '../../utils/formatters';

const EDITABLE_STATUSES = ['Pending', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'];

const Applicants = () => {
  const { user } = useAuth();
  const isApproved =
    user?.role === 'admin' ||
    (user?.verificationStatus === 'verified' && user?.isVerified && user?.isActive !== false);
  const [searchParams] = useSearchParams();
  const [opportunities, setOpportunities] = useState([]);
  const [selectedOppId, setSelectedOppId] = useState(searchParams.get('opportunityId') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [detailApp, setDetailApp] = useState(null);
  const [nextStatus, setNextStatus] = useState('Pending');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!isApproved) {
      setLoading(false);
      return;
    }
    opportunityService
      .getAll({ mine: 'true', limit: 50 })
      .then((res) => setOpportunities(res.data?.opportunities || []))
      .catch(() => {});
  }, [isApproved]);

  const loadApplicants = useCallback(async () => {
    if (!isApproved) return;
    setLoading(true);
    try {
      const res = await applicationService.getAll({
        opportunityId: selectedOppId || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      setApplications(res.data?.applications || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedOppId, statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadApplicants, 250);
    return () => clearTimeout(t);
  }, [loadApplicants]);

  const openDetail = (app) => {
    setDetailApp(app);
    setNextStatus(app.status === 'Withdrawn' ? 'Withdrawn' : app.status);
    setStatusNote(app.organizerNote || '');
  };

  const handleUpdateStatus = async () => {
    if (!detailApp) return;
    setUpdating(true);
    try {
      await applicationService.updateStatus(detailApp._id, {
        status: nextStatus,
        note: statusNote,
      });
      toast.success(`Application updated to ${nextStatus}. Student notified!`);
      setDetailApp(null);
      await loadApplicants();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  if (!isApproved) {
    return (
      <DashboardLayout
        title="Applicants"
        subtitle="Admin approval is required before managing applicants."
      >
        <div className="gradient-border-card mx-auto max-w-xl rounded-3xl p-8 text-center depth-shadow">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#F8FAFC]">
            Applicant Management Locked
          </h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Your organization must be approved by an administrator before you can view applicants,
            download resumes, or update application statuses.
          </p>
          <Link to="/organizer/dashboard" className="btn-primary mt-6">
            Check Verification Status
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Applicants"
      subtitle="Review student profiles, download resumes securely, and update application statuses."
    >
      {/* Filters bar */}
      <div className="mb-6 grid gap-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-4 shadow-soft sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or college..."
            className="input-field py-2 pl-9 text-xs"
          />
        </div>

        <select
          value={selectedOppId}
          onChange={(e) => setSelectedOppId(e.target.value)}
          className="input-field py-2 text-xs"
          aria-label="Filter by opportunity"
        >
          <option value="">All My Opportunities</option>
          {opportunities.map((opp) => (
            <option key={opp._id} value={opp._id}>
              {opp.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field py-2 text-xs"
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {[...EDITABLE_STATUSES, 'Withdrawn'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonLoader count={4} type="table" />
      ) : !applications.length ? (
        <EmptyState
          icon={Users}
          title="No applicants found"
          description="Applications submitted to your published opportunities will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[rgba(148,163,184,0.12)] bg-[#0B1020] text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Opportunity</th>
                  <th className="px-5 py-3.5">Academic Info</th>
                  <th className="px-5 py-3.5">Applied On</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-[#0B1020]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#F8FAFC]">{app.student?.name}</p>
                      <p className="text-xs text-[#94A3B8]">{app.student?.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="max-w-[200px] truncate font-medium text-[#E2E8F0]">
                        {app.opportunity?.title}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      <p>{app.student?.college || '—'}</p>
                      <p className="text-[#64748B]">
                        {[app.student?.degree, app.student?.branch].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-[#94A3B8]">{formatDate(app.appliedAt)}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button size="sm" variant="secondary" icon={Eye} onClick={() => openDetail(app)}>
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Applicant Modal */}
      <Modal
        isOpen={Boolean(detailApp)}
        onClose={() => setDetailApp(null)}
        title={detailApp?.student?.name || 'Applicant Details'}
        subtitle={detailApp?.opportunity?.title}
        size="lg"
      >
        {detailApp && (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-2xl bg-[#0B1020] p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#94A3B8]">Email</p>
                <p className="font-semibold text-[#F8FAFC]">{detailApp.student?.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Phone</p>
                <p className="font-semibold text-[#F8FAFC]">{detailApp.student?.phone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">College / University</p>
                <p className="font-semibold text-[#F8FAFC]">{detailApp.student?.college || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">Degree & Year</p>
                <p className="font-semibold text-[#F8FAFC]">
                  {[detailApp.student?.degree, detailApp.student?.branch, detailApp.student?.academicYear]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </p>
              </div>
            </div>

            {detailApp.student?.skills?.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#94A3B8]">
                  Skills
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {detailApp.student.skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg bg-[#8B5CF6]/15 px-2.5 py-1 text-xs font-semibold text-[#C4B5FD]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {detailApp.resume && (
              <div className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.16)] p-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    {detailApp.resume.originalName}
                  </p>
                  <p className="text-xs text-[#94A3B8]">{formatFileSize(detailApp.resume.fileSize)}</p>
                </div>
                <a
                  href={documentService.getDownloadUrl(detailApp.resume._id)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Download Resume
                </a>
              </div>
            )}

            <div>
              <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#94A3B8]">
                Cover Letter
              </h4>
              <p className="whitespace-pre-line rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/60 p-4 text-sm text-[#E2E8F0]">
                {detailApp.coverLetter || 'No cover letter provided.'}
              </p>
            </div>

            {detailApp.status !== 'Withdrawn' && (
              <div className="space-y-3 border-t border-[rgba(148,163,184,0.12)] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="nextStatus" className="label-text">
                      Update Application Status
                    </label>
                    <select
                      id="nextStatus"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="input-field"
                    >
                      {EDITABLE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="statusNote" className="label-text">
                    Feedback / Note (included in student notification)
                  </label>
                  <textarea
                    id="statusNote"
                    rows={2}
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional message for the applicant..."
                    className="input-field resize-y"
                  />
                </div>
                <div className="flex justify-end gap-2.5">
                  <Button variant="secondary" onClick={() => setDetailApp(null)}>
                    Close
                  </Button>
                  <Button loading={updating} onClick={handleUpdateStatus}>
                    Save Status & Notify Student
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default Applicants;
