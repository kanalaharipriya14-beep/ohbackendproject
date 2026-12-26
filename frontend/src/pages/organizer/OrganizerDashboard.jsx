import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Globe,
  FileEdit,
  Users,
  Clock,
  Star,
  CheckCircle2,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  Ban,
  Bell,
  Lock,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import RecentApplications from '../../components/dashboard/RecentApplications';
import RecentOpportunities from '../../components/dashboard/RecentOpportunities';
import OpportunityChart from '../../components/charts/OpportunityChart';
import ApplicationChart from '../../components/charts/ApplicationChart';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { userService } from '../../services';
import useAuth from '../../hooks/useAuth';
import { formatDate, formatDateTime } from '../../utils/formatters';

const OrganizerDashboard = () => {
  const { user, setUser, setUnreadCount } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Resubmit modal state for rejected organizers
  const [resubmitOpen, setResubmitOpen] = useState(false);
  const [resubmitForm, setResubmitForm] = useState({
    organizationName: '',
    organizationType: '',
    organizationWebsite: '',
    organizationDescription: '',
    note: '',
  });
  const [resubmitting, setResubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await userService.getOrganizerDashboard();
      const d = res.data;
      setData(d);
      if (d?.unreadNotifications !== undefined) {
        setUnreadCount(d.unreadNotifications);
      }
      // Keep AuthContext verification snapshot fresh from MongoDB
      setUser((prev) =>
        prev
          ? {
              ...prev,
              verificationStatus: d.verificationStatus,
              isVerified: d.isVerified,
              isActive: d.isActive,
            }
          : prev
      );
      setResubmitForm({
        organizationName: d.organizationName || '',
        organizationType: d.organizationType || '',
        organizationWebsite: d.organizationWebsite || '',
        organizationDescription: d.organizationDescription || '',
        note: '',
      });
    } catch (err) {
      toast.error(err.message || 'Failed to load organizer dashboard.');
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount, setUser]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleResubmit = async (e) => {
    e.preventDefault();
    setResubmitting(true);
    try {
      const res = await userService.resubmitVerification(resubmitForm);
      toast.success(res.message || 'Verification request resubmitted!');
      setResubmitOpen(false);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setResubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Organizer Dashboard">
        <LoadingSpinner label="Loading organizer dashboard..." />
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const vStatus = data?.verificationStatus || 'pending';
  const isApproved = vStatus === 'verified' && data?.isVerified && data?.isActive !== false;

  const progressSteps = [
    { label: 'Account Registered', done: true },
    { label: 'Admin Review', done: vStatus !== 'pending', active: vStatus === 'pending' },
    { label: 'Approved & Unlocked', done: isApproved },
  ];

  return (
    <DashboardLayout
      title={data?.organizationName || user?.organizationName || 'Organizer Dashboard'}
      subtitle="Manage opportunities, monitor performance, and track verification status."
      actions={
        isApproved ? (
          <Link to="/organizer/opportunities/create" className="btn-primary">
            <PlusCircle className="h-4 w-4" /> Create Opportunity
          </Link>
        ) : (
          <span
            title="Your organization must be approved by an administrator before creating or publishing opportunities."
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#64748B]"
          >
            <Lock className="h-4 w-4" /> Create Opportunity (Locked)
          </span>
        )
      }
    >
      {/* VERIFICATION STATUS CARD */}
      {!isApproved ? (
        <div
          className={`gradient-border-card mb-6 overflow-hidden rounded-3xl p-6 depth-shadow sm:p-8 ${
            vStatus === 'pending'
              ? 'border-amber-400/35'
              : 'border-red-400/35'
          }`}
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
                  vStatus === 'pending'
                    ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                    : vStatus === 'rejected'
                    ? 'border-red-400/40 bg-red-500/15 text-red-300'
                    : 'border-red-400/40 bg-slate-500/20 text-red-300'
                }`}
              >
                {vStatus === 'pending' ? (
                  <Clock className="h-7 w-7" />
                ) : vStatus === 'rejected' ? (
                  <XCircle className="h-7 w-7" />
                ) : (
                  <Ban className="h-7 w-7" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-xl font-extrabold text-[#F8FAFC] sm:text-2xl">
                    {vStatus === 'pending'
                      ? 'Account Verification Pending'
                      : vStatus === 'rejected'
                      ? 'Verification Request Rejected'
                      : 'Organization Account Suspended'}
                  </h2>
                  <StatusBadge status={vStatus} />
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
                  {vStatus === 'pending'
                    ? 'Your organization details have been submitted successfully. Our admin team is reviewing your account. You will be able to publish opportunities once your account is approved.'
                    : vStatus === 'rejected'
                    ? 'Your verification request was declined by the administrator. Review the reason below, update your organization details, and submit a new verification request.'
                    : 'Your organization account has been suspended by an administrator. Opportunity creation, publishing, and applicant actions are temporarily locked.'}
                </p>

                {/* Rejection / Suspension Reason */}
                {vStatus === 'rejected' && (data?.rejectionReason || data?.verificationNote) && (
                  <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3.5 text-xs text-red-200">
                    <strong className="text-red-300">Rejection Reason:</strong>{' '}
                    {data.rejectionReason || data.verificationNote}
                  </div>
                )}
                {vStatus === 'suspended' && (data?.suspensionReason || data?.verificationNote) && (
                  <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3.5 text-xs text-red-200">
                    <strong className="text-red-300">Suspension Reason:</strong>{' '}
                    {data.suspensionReason || data.verificationNote}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 lg:flex-col lg:items-end">
              <Link to="/organizer/profile" className="btn-secondary py-2 text-xs">
                <Building2 className="h-3.5 w-3.5" /> Edit Organization Profile
              </Link>
              {vStatus === 'rejected' && (
                <Button
                  size="sm"
                  icon={RefreshCw}
                  onClick={() => setResubmitOpen(true)}
                >
                  Resubmit Verification
                </Button>
              )}
              <Link to="/organizer/notifications" className="btn-secondary py-2 text-xs">
                <Bell className="h-3.5 w-3.5" /> Notifications
              </Link>
            </div>
          </div>

          {/* Metadata row */}
          <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-[#070812]/55 p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[#64748B]">Organization</p>
              <p className="mt-0.5 font-semibold text-[#F8FAFC]">{data?.organizationName || '—'}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Registration Date</p>
              <p className="mt-0.5 font-semibold text-[#F8FAFC]">{formatDate(data?.createdAt)}</p>
            </div>
            <div>
              <p className="text-[#64748B]">Verification Requested</p>
              <p className="mt-0.5 font-semibold text-[#F8FAFC]">
                {formatDateTime(data?.verificationRequestedAt || data?.createdAt)}
              </p>
            </div>
          </div>

          {/* 3-Step Verification Progress Bar */}
          <div className="mt-6">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#94A3B8]">
              Verification Progress
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {progressSteps.map((step, i) => (
                <div
                  key={step.label}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-xs font-semibold ${
                    step.done
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                      : step.active
                      ? 'border-amber-400/40 bg-amber-500/10 text-amber-200'
                      : 'border-white/10 bg-white/5 text-[#64748B]'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      step.done
                        ? 'bg-emerald-500 text-white'
                        : step.active
                        ? 'bg-amber-500 text-[#070812]'
                        : 'bg-white/10 text-[#94A3B8]'
                    }`}
                  >
                    {step.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  {step.label}
                </div>
              ))}
            </div>
          </div>

          {/* Disabled Restricted Actions Hint */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5">
            <span className="mr-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8]">
              <ShieldAlert className="h-4 w-4 text-amber-300" /> Restricted until approved:
            </span>
            {['Create Opportunity', 'Save Drafts', 'Publish Listing', 'Manage Applicants'].map((label) => (
              <span
                key={label}
                title="Locked until an administrator approves your organization."
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-[#64748B]"
              >
                <Lock className="h-3 w-3" /> {label}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-200">
                Congratulations! Your organization has been verified.
              </p>
              <p className="text-xs text-emerald-300/85">
                You can now create and publish opportunities on OpportunityHub.
              </p>
            </div>
          </div>
          <StatusBadge status="verified" />
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Opportunities" value={stats.totalOpportunities ?? 0} icon={Briefcase} color="brand" index={0} />
        <StatCard title="Published" value={stats.publishedOpportunities ?? 0} icon={Globe} color="emerald" index={1} />
        <StatCard title="Drafts" value={stats.draftOpportunities ?? 0} icon={FileEdit} color="navy" index={2} />
        <StatCard title="Total Applicants" value={stats.totalApplicants ?? 0} icon={Users} color="violet" index={3} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <StatCard title="Pending Review" value={stats.pendingApplications ?? 0} icon={Clock} color="amber" index={4} />
        <StatCard title="Shortlisted" value={stats.shortlistedApplicants ?? 0} icon={Star} color="violet" index={5} />
        <StatCard title="Accepted" value={stats.acceptedApplicants ?? 0} icon={CheckCircle2} color="emerald" index={6} />
      </div>

      {/* Notifications preview for unverified or active organizers */}
      {data?.recentNotifications?.length > 0 && (
        <div className="gradient-border-card mt-6 rounded-2xl p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
              <Bell className="h-4 w-4 text-[#22D3EE]" /> Recent Notifications
            </h3>
            <Link to="/organizer/notifications" className="text-xs font-semibold text-[#22D3EE] hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recentNotifications.slice(0, 4).map((n) => (
              <div
                key={n._id}
                className={`rounded-xl border p-3 text-xs ${
                  n.isRead
                    ? 'border-white/10 bg-[#070812]/50 text-[#94A3B8]'
                    : 'border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#CBD5E1]'
                }`}
              >
                <p className="font-semibold text-[#F8FAFC]">{n.title}</p>
                <p className="mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <OpportunityChart
            data={data?.charts?.opportunityPerformance || []}
            title="Opportunity Performance (Applicants vs Views)"
            variant="bar"
          />
        </div>
        <div className="lg:col-span-5">
          <ApplicationChart
            data={data?.charts?.applicationStatus || []}
            title="Applicant Pipeline"
            variant="donut"
          />
        </div>
      </div>

      {/* Recent lists */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <RecentApplications
          applications={data?.recentApplications || []}
          viewAllTo={isApproved ? '/organizer/applicants' : undefined}
          showStudent
        />
        <RecentOpportunities
          opportunities={data?.recentOpportunities || []}
          viewAllTo="/organizer/opportunities"
        />
      </div>

      {/* Resubmit Verification Modal */}
      <Modal
        isOpen={resubmitOpen}
        onClose={() => setResubmitOpen(false)}
        title="Resubmit Verification Request"
        subtitle="Update your organization details and submit for a fresh admin review."
        size="lg"
      >
        <form onSubmit={handleResubmit} className="space-y-4">
          <Input
            label="Organization Name"
            required
            value={resubmitForm.organizationName}
            onChange={(e) => setResubmitForm({ ...resubmitForm, organizationName: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="resubType" className="label-text">
                Organization Type
              </label>
              <select
                id="resubType"
                className="input-field"
                value={resubmitForm.organizationType}
                onChange={(e) => setResubmitForm({ ...resubmitForm, organizationType: e.target.value })}
              >
                <option value="Technology Company">Technology Company</option>
                <option value="Startup">Startup</option>
                <option value="University / College Club">University / College Club</option>
                <option value="Startup Incubator">Startup Incubator</option>
                <option value="Non-Profit / Foundation">Non-Profit / Foundation</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <Input
              label="Organization Website"
              value={resubmitForm.organizationWebsite}
              onChange={(e) => setResubmitForm({ ...resubmitForm, organizationWebsite: e.target.value })}
              placeholder="https://yourcompany.com"
            />
          </div>
          <div>
            <label htmlFor="resubDesc" className="label-text">
              Organization Description <span className="text-red-400">*</span>
            </label>
            <textarea
              id="resubDesc"
              rows={3}
              required
              className="input-field resize-y"
              value={resubmitForm.organizationDescription}
              onChange={(e) =>
                setResubmitForm({ ...resubmitForm, organizationDescription: e.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="resubNote" className="label-text">
              Note for Admin Reviewer (optional)
            </label>
            <textarea
              id="resubNote"
              rows={2}
              className="input-field resize-y"
              placeholder="Explain what details you updated..."
              value={resubmitForm.note}
              onChange={(e) => setResubmitForm({ ...resubmitForm, note: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setResubmitOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={resubmitting} icon={RefreshCw}>
              Submit for Review
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default OrganizerDashboard;
