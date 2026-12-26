import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  Globe,
  Globe2,
  MapPin,
  Share2,
  Users,
  Award,
  CheckCircle2,
  Upload,
  FileText,
  Send,
  ExternalLink,
  Target,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import {
  applicationService,
  documentService,
  externalAppService,
  opportunityService,
  savedService,
} from '../../services';
import useAuth from '../../hooks/useAuth';
import {
  formatDate,
  formatDeadlineLabel,
  formatFileSize,
  formatReward,
  getDaysRemaining,
} from '../../utils/formatters';

const EXTERNAL_STATUSES = ['Interested', 'Applied', 'Interview Scheduled', 'Selected', 'Rejected'];

const OpportunityDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Apply modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);

  // External self-reported tracker state
  const [extStatus, setExtStatus] = useState('Interested');
  const [extAppliedDate, setExtAppliedDate] = useState('');
  const [extNotes, setExtNotes] = useState('');
  const [savingExt, setSavingExt] = useState(false);

  const loadOpportunity = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await opportunityService.getById(id);
      const opp = res.data?.opportunity || null;
      setOpportunity(opp);
      if (opp?.externalApplication) {
        setExtStatus(opp.externalApplication.status || 'Interested');
        setExtAppliedDate(
          opp.externalApplication.appliedDate
            ? new Date(opp.externalApplication.appliedDate).toISOString().slice(0, 10)
            : ''
        );
        setExtNotes(opp.externalApplication.notes || '');
      }
    } catch (err) {
      setError(err.message || 'Opportunity not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOpportunity();
  }, [loadOpportunity]);

  const loadResumes = async () => {
    try {
      const res = await documentService.getMy({ documentType: 'resume' });
      const list = res.data?.documents || [];
      setResumes(list);
      if (list.length > 0 && !selectedResumeId) {
        setSelectedResumeId(list[0]._id);
      }
    } catch {
      // Silently fail; student can still upload a new resume
    }
  };

  const handleOpenApply = () => {
    if (!user) {
      toast.info('Please log in as a student to apply.');
      navigate('/login');
      return;
    }
    if (user.role !== 'student') {
      toast.error('Only student accounts can apply for opportunities.');
      return;
    }
    loadResumes();
    setApplyOpen(true);
  };

  const handleToggleSave = async () => {
    if (!user) {
      toast.info('Please log in as a student to save opportunities.');
      navigate('/login');
      return;
    }
    if (user.role !== 'student') {
      toast.error('Only student accounts can save opportunities.');
      return;
    }
    setSaving(true);
    try {
      if (opportunity.isSaved) {
        await savedService.remove(opportunity._id);
        setOpportunity((prev) => ({ ...prev, isSaved: false }));
        toast.success('Removed from saved opportunities.');
      } else {
        await savedService.save(opportunity._id);
        setOpportunity((prev) => ({ ...prev, isSaved: true }));
        toast.success('Opportunity saved!');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Opportunity link copied to clipboard!');
    } catch {
      toast.info(window.location.href);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const res = await documentService.upload(file, 'resume');
      const doc = res.data?.document;
      setResumes((prev) => [doc, ...prev]);
      setSelectedResumeId(doc._id);
      toast.success('Resume uploaded and selected!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setSubmittingApp(true);
    try {
      await applicationService.apply({
        opportunityId: opportunity._id,
        resumeId: selectedResumeId || undefined,
        coverLetter,
      });
      toast.success('Application submitted successfully! Check My Applications for live updates.');
      setApplyOpen(false);
      setCoverLetter('');
      await loadOpportunity();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleSaveExternalTracker = async (e) => {
    e.preventDefault();
    if (!user || user.role !== 'student') {
      toast.error('Only student accounts can track external applications.');
      return;
    }
    setSavingExt(true);
    try {
      await externalAppService.upsert({
        opportunityId: opportunity._id,
        status: extStatus,
        appliedDate: extAppliedDate || undefined,
        notes: extNotes,
      });
      toast.success('External application tracker updated (self-reported).');
      await loadOpportunity();
    } catch (err) {
      toast.error(err.message || 'Failed to save tracking status.');
    } finally {
      setSavingExt(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#070812]">
        <Navbar />
        <div className="flex-1 py-20">
          <LoadingSpinner label="Loading opportunity details..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="flex min-h-screen flex-col bg-[#070812]">
        <Navbar />
        <main className="mx-auto max-w-3xl flex-1 px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Opportunity Unavailable</h1>
          <p className="mt-2 text-sm text-[#94A3B8]">{error || 'This listing could not be found.'}</p>
          <Link to="/explore" className="btn-primary mt-6">
            Back to Explore
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const daysLeft = getDaysRemaining(opportunity.deadline);
  const isDeadlinePassed = daysLeft !== null && daysLeft < 0;
  const isExternal = opportunity.sourceType === 'external';
  const officialApplyUrl = opportunity.externalApplyURL || opportunity.sourceURL || '';
  const org = opportunity.createdBy;
  const rec = opportunity.recommendation;

  return (
    <div className="flex min-h-screen flex-col bg-[#070812]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/explore"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#94A3B8] transition-colors hover:text-[#A78BFA]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Opportunities
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main content */}
          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-soft sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: `${opportunity.category?.color || '#8B5CF6'}15`,
                    color: opportunity.category?.color || '#8B5CF6',
                  }}
                >
                  {opportunity.category?.name || 'Opportunity'}
                </span>
                <StatusBadge status={opportunity.mode} />
                <StatusBadge status={opportunity.status} />
                {isExternal ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-300">
                    <Globe2 className="h-3.5 w-3.5" />
                    External · {opportunity.sourceName || 'Official Feed'}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    OpportunityHub Recruiter
                  </span>
                )}
                {isExternal && opportunity.reviewStatus === 'Approved' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 px-2.5 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                    Admin Reviewed
                  </span>
                )}
                {opportunity.isDemo && (
                  <span className="rounded-full bg-[rgba(148,163,184,0.12)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                    Demo Data
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-3xl">
                {opportunity.title}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#E2E8F0]">
                <span>{opportunity.organization}</span>
                {isExternal ? (
                  <span className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-200">
                    External Organization
                  </span>
                ) : org?.isVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified Organizer
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                    Pending Verification
                  </span>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-[#0B1020] p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">
                    Location
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#F8FAFC]">
                    <MapPin className="h-3.5 w-3.5 text-[#64748B]" />
                    <span className="truncate">{opportunity.location}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">
                    Reward
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-emerald-300">
                    <Award className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="truncate">{formatReward(opportunity)}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">
                    Duration
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#F8FAFC]">
                    <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                    {opportunity.duration || 'Flexible'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[#94A3B8]">
                    Openings
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#F8FAFC]">
                    <Users className="h-3.5 w-3.5 text-[#64748B]" />
                    {opportunity.openings}
                  </p>
                </div>
              </div>

              <section className="mt-8">
                <h2 className="text-lg font-bold text-[#F8FAFC]">About This Opportunity</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#94A3B8]">
                  {opportunity.description}
                </p>
              </section>

              <section className="mt-8">
                <h2 className="text-lg font-bold text-[#F8FAFC]">Eligibility Criteria</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#94A3B8]">
                  {opportunity.eligibility}
                </p>
              </section>

              {opportunity.requiredSkills?.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-lg font-bold text-[#F8FAFC]">Required Skills</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {opportunity.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-[#C4B5FD]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {rec && user?.role === 'student' && (
                <section className="mt-8 rounded-2xl border border-[#8B5CF6]/30 bg-gradient-to-br from-[#8B5CF6]/10 via-[#0B1020] to-[#22D3EE]/10 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
                      <Target className="h-4 w-4 text-[#22D3EE]" /> Skill Match Breakdown
                    </h2>
                    <span className="rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/20 px-3 py-0.5 text-xs font-extrabold text-[#E9D5FF]">
                      {rec.matchScore}% Match
                    </span>
                  </div>
                  {rec.matchReasons?.length > 0 && (
                    <p className="mt-2 text-xs text-[#94A3B8]">{rec.matchReasons.join(' • ')}</p>
                  )}
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                        Matching Skills ({rec.matchingSkills?.length || 0})
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {rec.matchingSkills?.length ? (
                          rec.matchingSkills.map((sk) => (
                            <span key={sk} className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                              {sk}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#64748B]">None listed yet</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                        Missing / To Build ({rec.missingSkills?.length || 0})
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {rec.missingSkills?.length ? (
                          rec.missingSkills.map((sk) => (
                            <span key={sk} className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                              {sk}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#64748B]">No gaps detected</span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {opportunity.instructions && (
                <section className="mt-8 rounded-2xl border border-[rgba(34,211,238,0.28)] bg-[rgba(59,130,246,0.16)]/55 p-5">
                  <h2 className="text-sm font-bold text-[#F8FAFC]">Application Instructions</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#94A3B8]">
                    {opportunity.instructions}
                  </p>
                </section>
              )}
            </div>
          </div>

          {/* Sidebar CTA */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="sticky top-24 space-y-5">
              <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-card">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-[#94A3B8]">
                    <Calendar className="h-4 w-4" /> Deadline
                  </span>
                  <span className={`font-bold ${isDeadlinePassed ? 'text-red-400' : 'text-[#F8FAFC]'}`}>
                    {opportunity.deadline ? formatDate(opportunity.deadline) : formatDeadlineLabel(null)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>{isExternal ? 'Imported on' : 'Posted on'}</span>
                  <span>{formatDate(isExternal ? opportunity.importedAt || opportunity.createdAt : opportunity.createdAt)}</span>
                </div>

                <div className="mt-6 space-y-3">
                  {isExternal ? (
                    <>
                      {officialApplyUrl ? (
                        <a
                          href={officialApplyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-center"
                        >
                          Apply on Official Website
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      ) : (
                        <Button className="w-full py-3" disabled>
                          Official Link Unavailable
                        </Button>
                      )}
                      <p className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-2.5 text-[11px] leading-relaxed text-cyan-200">
                        You will be redirected to the official external portal. OpportunityHub never
                        collects third-party credentials.
                      </p>
                    </>
                  ) : opportunity.hasApplied ? (
                    <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
                      <p className="mt-1.5 text-sm font-bold text-emerald-200">Already Applied</p>
                      <p className="mt-0.5 text-xs text-emerald-300">
                        Status: <strong>{opportunity.myApplication?.status || 'Pending'}</strong>
                      </p>
                      <Link
                        to="/student/applications"
                        className="mt-3 inline-block text-xs font-semibold text-emerald-300 underline"
                      >
                        Track in My Applications
                      </Link>
                    </div>
                  ) : (
                    <Button
                      className="w-full py-3"
                      icon={Send}
                      disabled={isDeadlinePassed || (user && user.role !== 'student')}
                      onClick={handleOpenApply}
                    >
                      {isDeadlinePassed ? 'Deadline Passed' : 'Apply Now'}
                    </Button>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={saving}
                      icon={opportunity.isSaved ? BookmarkCheck : Bookmark}
                      onClick={handleToggleSave}
                    >
                      {opportunity.isSaved ? 'Saved' : 'Save'}
                    </Button>
                    <Button variant="secondary" size="sm" icon={Share2} onClick={handleShare}>
                      Share
                    </Button>
                  </div>
                </div>
              </div>

              {isExternal && user?.role === 'student' && (
                <form
                  onSubmit={handleSaveExternalTracker}
                  className="rounded-2xl border border-cyan-500/25 bg-[#0B1020]/75 backdrop-blur-xl p-5 shadow-soft"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#F8FAFC]">Track External Application</h3>
                    <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                      Self-Reported
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    Keep personal notes after applying on the official website. This is separate from
                    recruiter-managed applications.
                  </p>
                  <div className="mt-3 space-y-3">
                    <div>
                      <label htmlFor="ext-status" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        Status
                      </label>
                      <select
                        id="ext-status"
                        value={extStatus}
                        onChange={(e) => setExtStatus(e.target.value)}
                        className="input-field py-2 text-xs"
                      >
                        {EXTERNAL_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ext-date" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        Application Date
                      </label>
                      <input
                        id="ext-date"
                        type="date"
                        value={extAppliedDate}
                        onChange={(e) => setExtAppliedDate(e.target.value)}
                        className="input-field py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="ext-notes" className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                        Personal Notes
                      </label>
                      <textarea
                        id="ext-notes"
                        rows={3}
                        value={extNotes}
                        onChange={(e) => setExtNotes(e.target.value)}
                        placeholder="Referral name, portal link, interview prep notes..."
                        className="input-field resize-y text-xs"
                        maxLength={2000}
                      />
                    </div>
                    <Button type="submit" size="sm" loading={savingExt} className="w-full">
                      {opportunity.externalApplication ? 'Update Tracker' : 'Save to External Tracker'}
                    </Button>
                    {opportunity.externalApplication && (
                      <Link
                        to="/student/external-tracker"
                        className="block text-center text-xs font-semibold text-[#22D3EE] hover:underline"
                      >
                        View all tracked external applications →
                      </Link>
                    )}
                  </div>
                </form>
              )}

              {isExternal ? (
                <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-soft">
                  <h3 className="text-sm font-bold text-[#F8FAFC]">Source Attribution</h3>
                  <p className="mt-2 text-sm font-semibold text-cyan-300">
                    {opportunity.sourceName || 'External Source'}
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {opportunity.sourceAttribution ||
                      `Imported via ${opportunity.importMethod || 'external feed'}. Verify details on the official portal.`}
                  </p>
                  {opportunity.sourceURL && (
                    <a
                      href={opportunity.sourceURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" /> View Original Source
                    </a>
                  )}
                </div>
              ) : org ? (
                <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-soft">
                  <h3 className="text-sm font-bold text-[#F8FAFC]">About the Organizer</h3>
                  <p className="mt-2 text-sm font-semibold text-[#C4B5FD]">
                    {org.organizationName || opportunity.organization}
                  </p>
                  {org.organizationType && (
                    <p className="text-xs text-[#94A3B8]">{org.organizationType}</p>
                  )}
                  {org.organizationDescription && (
                    <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                      {org.organizationDescription}
                    </p>
                  )}
                  {org.organizationWebsite && (
                    <a
                      href={
                        org.organizationWebsite.startsWith('http')
                          ? org.organizationWebsite
                          : `https://${org.organizationWebsite}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A78BFA] hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" /> Visit Website
                    </a>
                  )}
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </main>

      {/* Apply Modal */}
      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply: ${opportunity.title}`}
        subtitle={opportunity.organization}
        size="lg"
      >
        <form onSubmit={handleSubmitApplication} className="space-y-5">
          {/* Resume Selection / Upload */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="label-text mb-0">Select Resume (optional for events)</label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-semibold text-[#A78BFA] hover:bg-brand-100">
                <Upload className="h-3.5 w-3.5" />
                {uploadingResume ? 'Uploading...' : 'Upload New Resume'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleResumeUpload}
                  className="hidden"
                  disabled={uploadingResume}
                />
              </label>
            </div>

            {resumes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[rgba(148,163,184,0.22)] bg-[#0B1020] p-4 text-center text-xs text-[#94A3B8]">
                No uploaded resumes yet. Upload a PDF, DOC, or DOCX (max 5 MB) above.
              </div>
            ) : (
              <div className="space-y-2">
                {resumes.map((doc) => (
                  <label
                    key={doc._id}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                      selectedResumeId === doc._id
                        ? 'border-brand-400 bg-[#8B5CF6]/10'
                        : 'border-[rgba(148,163,184,0.16)] hover:bg-[#0B1020]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="resume"
                        value={doc._id}
                        checked={selectedResumeId === doc._id}
                        onChange={() => setSelectedResumeId(doc._id)}
                        className="text-[#A78BFA]"
                      />
                      <FileText className="h-4 w-4 text-brand-500" />
                      <div>
                        <p className="text-sm font-medium text-[#F8FAFC]">{doc.originalName}</p>
                        <p className="text-xs text-[#94A3B8]">{formatFileSize(doc.fileSize)}</p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Cover Letter */}
          <div>
            <label htmlFor="coverLetter" className="label-text">
              Cover Letter / Pitch
            </label>
            <textarea
              id="coverLetter"
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly explain why you are a great fit, share project links, or note relevant experience..."
              className="input-field resize-y"
              maxLength={3000}
            />
            <p className="mt-1 text-right text-xs text-[#64748B]">{coverLetter.length} / 3000</p>
          </div>

          <div className="rounded-xl bg-[#0B1020] p-3.5 text-xs text-[#94A3B8]">
            <strong>Review before submitting:</strong> Applying as <strong>{user?.name}</strong> ({user?.email}).
            Duplicate applications are prevented automatically.
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingApp} icon={Send}>
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
};

export default OpportunityDetails;
