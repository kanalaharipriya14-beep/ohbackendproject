import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Globe2,
  RefreshCw,
  Link2,
  FileSpreadsheet,
  PlusCircle,
  CheckCircle2,
  XCircle,
  Archive,
  EyeOff,
  ExternalLink,
  Download,
  Upload,
  History,
  Send,
  AlertTriangle,
  Pencil,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { categoryService, importService, submissionService } from '../../services';
import { formatDate, formatDateTime, formatDeadlineLabel } from '../../utils/formatters';

const TABS = [
  { id: 'review', label: 'Review Queue', icon: ShieldCheck },
  { id: 'apis', label: 'External APIs', icon: Globe2 },
  { id: 'url', label: 'Smart URL Import', icon: Link2 },
  { id: 'bulk', label: 'CSV / Excel Import', icon: FileSpreadsheet },
  { id: 'manual', label: 'Manual Listing', icon: PlusCircle },
  { id: 'submissions', label: 'Community Suggestions', icon: Send },
  { id: 'logs', label: 'Import Logs', icon: History },
];

const EMPTY_MANUAL = {
  title: '',
  organization: '',
  category: '',
  description: '',
  eligibility: 'Refer to the official application portal for full eligibility details.',
  requiredSkills: '',
  location: 'Online / India',
  mode: 'Remote',
  paymentType: 'Paid',
  stipend: '',
  duration: '',
  deadline: '',
  sourceName: 'Official Career Portal',
  sourceURL: '',
  externalApplyURL: '',
  publishImmediately: false,
};

const ImportCentre = () => {
  const [activeTab, setActiveTab] = useState('review');
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [sources, setSources] = useState([]);
  const [logs, setLogs] = useState([]);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('Pending Review');
  const [submissions, setSubmissions] = useState([]);
  const [subFilter, setSubFilter] = useState('Pending Review');
  const [loading, setLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingId, setSyncingId] = useState(null);

  // URL importer state
  const [urlInput, setUrlInput] = useState('');
  const [extractingUrl, setExtractingUrl] = useState(false);
  const [urlMessage, setUrlMessage] = useState('');
  const [urlDuplicate, setUrlDuplicate] = useState(false);
  const [urlDraft, setUrlDraft] = useState(null);
  const [savingUrlDraft, setSavingUrlDraft] = useState(false);

  // Manual listing state
  const [manualForm, setManualForm] = useState(EMPTY_MANUAL);
  const [savingManual, setSavingManual] = useState(false);

  // Bulk import state
  const [bulkPreview, setBulkPreview] = useState(null);
  const [uploadingBulk, setUploadingBulk] = useState(false);
  const [committingBulk, setCommittingBulk] = useState(false);

  // Review / Reject / Edit modal state
  const [editOpp, setEditOpp] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const [statsRes, catRes, srcRes, logRes] = await Promise.all([
        importService.getStats(),
        categoryService.getAll(),
        importService.getSources(),
        importService.getLogs({ limit: 30 }),
      ]);
      setStats(statsRes.data?.stats || null);
      const cats = catRes.data?.categories || [];
      setCategories(cats);
      setSources(srcRes.data?.sources || []);
      setLogs(logRes.data?.logs || []);
      if (cats.length > 0 && !manualForm.category) {
        setManualForm((prev) => ({ ...prev, category: cats[0]._id }));
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load Import Centre data.');
    } finally {
      setLoading(false);
    }
  }, [manualForm.category]);

  const loadReviewQueue = useCallback(async () => {
    try {
      const res = await importService.getReviewQueue({
        reviewStatus: reviewFilter,
        archived: reviewFilter === 'All' ? 'true' : 'false',
      });
      setReviewQueue(res.data?.opportunities || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load review queue.');
    }
  }, [reviewFilter]);

  const loadSubmissions = useCallback(async () => {
    try {
      const res = await submissionService.getAll({ status: subFilter });
      setSubmissions(res.data?.submissions || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load community submissions.');
    }
  }, [subFilter]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadReviewQueue();
  }, [loadReviewQueue]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      const res = await importService.syncAll();
      toast.success(
        `Sync completed! Fetched from ${(res.data?.results || []).length} enabled source(s).`
      );
      await Promise.all([loadOverview(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || 'Synchronization failed.');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleSyncOne = async (source) => {
    setSyncingId(source._id);
    try {
      const res = await importService.syncOne(source._id);
      toast.success(res.message || `${source.name} synced.`);
      await Promise.all([loadOverview(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || `Failed to sync ${source.name}.`);
    } finally {
      setSyncingId(null);
    }
  };

  const handleToggleSource = async (source) => {
    try {
      await importService.updateSource(source._id, { isEnabled: !source.isEnabled });
      toast.success(`${source.name} ${!source.isEnabled ? 'enabled' : 'disabled'}.`);
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateSourceField = async (source, patch) => {
    try {
      await importService.updateSource(source._id, patch);
      toast.success(`Updated ${source.name} settings.`);
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExtractUrl = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setExtractingUrl(true);
    setUrlMessage('');
    try {
      const res = await importService.urlPreview(urlInput.trim());
      const p = res.data?.preview || {};
      setUrlMessage(res.message || '');
      setUrlDuplicate(Boolean(res.data?.isDuplicate));
      setUrlDraft({
        title: p.title || '',
        organization: p.organization || '',
        category: categories[0]?._id || '',
        description: p.description || '',
        eligibility: 'Refer to the official application website for full eligibility criteria.',
        requiredSkills: (p.requiredSkills || []).join(', '),
        location: p.location || 'Online / Not specified',
        mode: p.mode || 'Remote',
        paymentType: 'Paid',
        stipend: '',
        duration: '',
        deadline: p.deadline ? String(p.deadline).slice(0, 10) : '',
        sourceName: 'Official Career Portal',
        sourceURL: p.sourceURL || urlInput.trim(),
        externalApplyURL: p.officialApplyURL || urlInput.trim(),
      });
    } catch (err) {
      toast.error(err.message || 'URL preview failed.');
    } finally {
      setExtractingUrl(false);
    }
  };

  const handleSaveUrlDraft = async (e) => {
    e.preventDefault();
    if (!urlDraft) return;
    setSavingUrlDraft(true);
    try {
      await importService.createManual({
        ...urlDraft,
        importMethod: 'url_import',
        deadline: urlDraft.deadline || undefined,
      });
      toast.success('External opportunity saved to Review Queue!');
      setUrlDraft(null);
      setUrlInput('');
      setUrlMessage('');
      setActiveTab('review');
      await Promise.all([loadOverview(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || 'Failed to save listing.');
    } finally {
      setSavingUrlDraft(false);
    }
  };

  const handleSaveManual = async (e) => {
    e.preventDefault();
    setSavingManual(true);
    try {
      await importService.createManual({
        ...manualForm,
        importMethod: 'manual',
        deadline: manualForm.deadline || undefined,
      });
      toast.success(
        manualForm.publishImmediately
          ? 'External opportunity created and published!'
          : 'External opportunity added to Review Queue!'
      );
      setManualForm({ ...EMPTY_MANUAL, category: categories[0]?._id || '' });
      setActiveTab('review');
      await Promise.all([loadOverview(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || 'Failed to create external listing.');
    } finally {
      setSavingManual(false);
    }
  };

  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBulk(true);
    try {
      const res = await importService.bulkPreview(file);
      setBulkPreview(res.data || null);
      toast.success('Spreadsheet validated! Review summary below before importing.');
    } catch (err) {
      toast.error(err.message || 'Failed to parse spreadsheet.');
    } finally {
      setUploadingBulk(false);
      e.target.value = '';
    }
  };

  const handleCommitBulk = async () => {
    if (!bulkPreview?.rows) return;
    const validRows = bulkPreview.rows.filter((r) => r.state === 'valid');
    if (validRows.length === 0) {
      toast.info('No valid non-duplicate rows available to import.');
      return;
    }
    setCommittingBulk(true);
    try {
      const res = await importService.bulkCommit(validRows);
      toast.success(res.message);
      setBulkPreview(null);
      setActiveTab('review');
      await Promise.all([loadOverview(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || 'Failed to commit bulk import.');
    } finally {
      setCommittingBulk(false);
    }
  };

  const handleReviewAction = async (oppId, action, extra = {}) => {
    try {
      await importService.reviewOpportunity(oppId, { action, ...extra });
      toast.success(`Opportunity ${action}d successfully.`);
      setRejectTarget(null);
      setRejectReason('');
      setEditOpp(null);
      await Promise.all([loadOverview(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || 'Review action failed.');
    }
  };

  const handleReviewSubmission = async (subId, action, adminNote = '') => {
    try {
      await submissionService.review(subId, { action, adminNote });
      toast.success(
        action === 'approve'
          ? 'Community suggestion approved & published!'
          : 'Community suggestion rejected.'
      );
      await Promise.all([loadOverview(), loadSubmissions(), loadReviewQueue()]);
    } catch (err) {
      toast.error(err.message || 'Failed to review submission.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Opportunity Import Centre">
        <LoadingSpinner label="Loading Opportunity Import Centre..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Opportunity Import Centre"
      subtitle="Synchronize verified external APIs, import via Smart URL or CSV/Excel, review community suggestions, and approve listings before publication."
      actions={
        <Button icon={RefreshCw} loading={syncingAll} onClick={handleSyncAll}>
          Sync All Sources
        </Button>
      }
    >
      {/* Live MongoDB KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Imported" value={stats?.totalImported ?? 0} icon={Globe2} color="brand" index={0} />
        <StatCard title="Published External" value={stats?.publishedOpportunities ?? 0} icon={CheckCircle2} color="emerald" index={1} />
        <StatCard title="Pending Review" value={stats?.pendingReview ?? 0} icon={Clock} color="amber" index={2} />
        <StatCard title="Duplicates Prevented" value={stats?.duplicatesPrevented ?? 0} icon={ShieldCheck} color="sky" index={3} />
      </div>

      <div className="mt-3 mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#0B1020]/60 px-4 py-2.5 text-xs">
          <span className="text-[#94A3B8]">Rejected:</span>{' '}
          <strong className="text-red-300">{stats?.rejectedOpportunities ?? 0}</strong>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0B1020]/60 px-4 py-2.5 text-xs">
          <span className="text-[#94A3B8]">Expired:</span>{' '}
          <strong className="text-amber-300">{stats?.expiredOpportunities ?? 0}</strong>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0B1020]/60 px-4 py-2.5 text-xs">
          <span className="text-[#94A3B8]">Failed Imports:</span>{' '}
          <strong className="text-red-300">{stats?.failedImports ?? 0}</strong>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0B1020]/60 px-4 py-2.5 text-xs">
          <span className="text-[#94A3B8]">Last Sync:</span>{' '}
          <strong className="text-[#E2E8F0]">
            {stats?.lastSyncTime ? formatDateTime(stats.lastSyncTime) : 'Never'}
          </strong>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow'
                  : 'border border-white/10 bg-[#0B1020]/65 text-[#94A3B8] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {t.id === 'review' && (stats?.pendingReview ?? 0) > 0 && (
                <span className="rounded-full bg-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-200">
                  {stats.pendingReview}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB: Review Queue */}
      {activeTab === 'review' && (
        <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-5 backdrop-blur-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#F8FAFC]">External Opportunity Review Queue</h2>
            <div className="flex flex-wrap gap-1.5">
              {['Pending Review', 'Approved', 'Rejected', 'All'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReviewFilter(st)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    reviewFilter === st
                      ? 'bg-[#8B5CF6]/25 text-[#E9D5FF] ring-1 ring-[#8B5CF6]/50'
                      : 'bg-white/5 text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {reviewQueue.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#94A3B8]">
              No external opportunities in “{reviewFilter}”.
            </p>
          ) : (
            <div className="space-y-3">
              {reviewQueue.map((opp) => (
                <div
                  key={opp._id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#070812]/60 p-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                        {opp.sourceName} · {opp.importMethod}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          opp.reviewStatus === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : opp.reviewStatus === 'Rejected'
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {opp.reviewStatus}
                      </span>
                      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-[#94A3B8]">
                        {opp.status}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[#F8FAFC]">{opp.title}</h3>
                    <p className="text-xs text-[#94A3B8]">
                      {opp.organization} · {opp.category?.name || 'Uncategorized'} · {opp.location} ·{' '}
                      {opp.deadline ? formatDate(opp.deadline) : formatDeadlineLabel(null)}
                    </p>
                    {opp.rejectionReason && (
                      <p className="mt-1 text-xs text-red-300">Reason: {opp.rejectionReason}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(opp.sourceURL || opp.externalApplyURL) && (
                      <a
                        href={opp.externalApplyURL || opp.sourceURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Source <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setEditOpp({
                          ...opp,
                          category: opp.category?._id || opp.category || '',
                          deadline: opp.deadline ? new Date(opp.deadline).toISOString().slice(0, 10) : '',
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:bg-white/10"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    {opp.reviewStatus !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => handleReviewAction(opp._id, 'approve')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                      </button>
                    )}
                    {opp.status === 'Published' && (
                      <button
                        type="button"
                        onClick={() => handleReviewAction(opp._id, 'unpublish')}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                      >
                        <EyeOff className="h-3.5 w-3.5" /> Unpublish
                      </button>
                    )}
                    {opp.reviewStatus !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(opp);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                    {!opp.isArchived && (
                      <button
                        type="button"
                        onClick={() => handleReviewAction(opp._id, 'archive')}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-[#94A3B8] hover:text-white"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: External APIs */}
      {activeTab === 'apis' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {sources.map((src) => (
            <div
              key={src._id}
              className="flex flex-col rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-5 backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#F8FAFC]">{src.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        src.isEnabled
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {src.isEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">{src.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!src.isEnabled && src.requiresApiKey && !src.credentialsConfigured}
                  title={
                    !src.isEnabled && src.requiresApiKey && !src.credentialsConfigured
                      ? `Add ${src.envKeys.join(' and ')} to backend/.env first`
                      : undefined
                  }
                  onClick={() => handleToggleSource(src)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity ${
                    !src.isEnabled && src.requiresApiKey && !src.credentialsConfigured
                      ? 'cursor-not-allowed border border-amber-500/30 bg-amber-500/10 text-amber-300 opacity-70'
                      : src.isEnabled
                      ? 'border border-red-500/30 bg-red-500/15 text-red-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {!src.isEnabled && src.requiresApiKey && !src.credentialsConfigured
                    ? 'Keys Required'
                    : src.isEnabled
                    ? 'Disable'
                    : 'Enable'}
                </button>
              </div>

              {src.requiresApiKey && !src.credentialsConfigured && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Missing API credentials in <code>backend/.env</code>:{' '}
                    <strong>{src.envKeys.join(', ')}</strong>. Get free keys from{' '}
                    <a
                      href={src.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {src.docsUrl}
                    </a>
                    .
                  </span>
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
                <div>
                  <label className="mb-1 block text-[#94A3B8]">Keyword</label>
                  <input
                    defaultValue={src.searchKeyword}
                    onBlur={(e) => {
                      if (e.target.value !== src.searchKeyword) {
                        handleUpdateSourceField(src, { searchKeyword: e.target.value });
                      }
                    }}
                    placeholder="e.g. intern"
                    className="input-field py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#94A3B8]">Interval (hrs)</label>
                  <input
                    type="number"
                    min={6}
                    max={168}
                    defaultValue={src.syncIntervalHours}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val && val !== src.syncIntervalHours) {
                        handleUpdateSourceField(src, { syncIntervalHours: val });
                      }
                    }}
                    className="input-field py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#94A3B8]">Max Results</label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    defaultValue={src.maxResultsPerSync}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val && val !== src.maxResultsPerSync) {
                        handleUpdateSourceField(src, { maxResultsPerSync: val });
                      }
                    }}
                    className="input-field py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-[#94A3B8]">
                <div>
                  <p>Coverage: {src.geographicCoverage}</p>
                  <p>Last Sync: {src.lastSyncedAt ? formatDateTime(src.lastSyncedAt) : 'Never'}</p>
                  {src.lastError && src.credentialsConfigured && (
                    <p className="text-red-300">Last error: {src.lastError}</p>
                  )}
                </div>
                <Button
                  size="sm"
                  icon={RefreshCw}
                  loading={syncingId === src._id}
                  disabled={src.requiresApiKey && !src.credentialsConfigured}
                  title={
                    src.requiresApiKey && !src.credentialsConfigured
                      ? `Configure ${src.envKeys.join(' and ')} in backend/.env to sync ${src.name}`
                      : `Sync ${src.name} now`
                  }
                  onClick={() => handleSyncOne(src)}
                >
                  {src.requiresApiKey && !src.credentialsConfigured ? 'Add Keys First' : 'Sync Now'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: Smart URL Importer */}
      {activeTab === 'url' && (
        <div className="space-y-5 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-6 backdrop-blur-xl">
          <form onSubmit={handleExtractUrl} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste official opportunity URL (https://...)"
              className="input-field flex-1"
            />
            <Button type="submit" loading={extractingUrl} icon={Link2}>
              Extract Details
            </Button>
          </form>

          {urlMessage && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                urlDuplicate
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                  : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
              }`}
            >
              {urlMessage}
              {urlDuplicate && ' Note: A matching listing already exists in MongoDB.'}
            </div>
          )}

          {urlDraft && (
            <form onSubmit={handleSaveUrlDraft} className="space-y-4 border-t border-white/10 pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Title *</label>
                  <input
                    required
                    value={urlDraft.title}
                    onChange={(e) => setUrlDraft({ ...urlDraft, title: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Organization *</label>
                  <input
                    required
                    value={urlDraft.organization}
                    onChange={(e) => setUrlDraft({ ...urlDraft, organization: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Category *</label>
                  <select
                    value={urlDraft.category}
                    onChange={(e) => setUrlDraft({ ...urlDraft, category: e.target.value })}
                    className="input-field"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Location</label>
                  <input
                    value={urlDraft.location}
                    onChange={(e) => setUrlDraft({ ...urlDraft, location: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Mode</label>
                  <select
                    value={urlDraft.mode}
                    onChange={(e) => setUrlDraft({ ...urlDraft, mode: e.target.value })}
                    className="input-field"
                  >
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Onsite">Onsite</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Deadline (leave blank if unspecified)</label>
                  <input
                    type="date"
                    value={urlDraft.deadline}
                    onChange={(e) => setUrlDraft({ ...urlDraft, deadline: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Description *</label>
                <textarea
                  required
                  rows={4}
                  value={urlDraft.description}
                  onChange={(e) => setUrlDraft({ ...urlDraft, description: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setUrlDraft(null)}>
                  Clear
                </Button>
                <Button type="submit" loading={savingUrlDraft}>
                  Save to Review Queue
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB: CSV / Excel Bulk Import */}
      {activeTab === 'bulk' && (
        <div className="space-y-5 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-6 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC]">CSV / Excel Bulk Import</h2>
              <p className="text-xs text-[#94A3B8]">
                Upload up to 200 rows (.csv, .xlsx). Records are validated and deduplicated
                before saving to Pending Review.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Download} onClick={() => importService.downloadTemplate()}>
                Download Template
              </Button>
              <label className="btn-primary inline-flex cursor-pointer items-center gap-2">
                <Upload className="h-4 w-4" />
                {uploadingBulk ? 'Parsing...' : 'Upload Spreadsheet'}
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleBulkUpload}
                  disabled={uploadingBulk}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {bulkPreview && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-xl bg-white/5 p-3">
                  Total: <strong className="text-white">{bulkPreview.summary.totalRecords}</strong>
                </div>
                <div className="rounded-xl bg-emerald-500/15 p-3 text-emerald-300">
                  Valid: <strong>{bulkPreview.summary.validRecords}</strong>
                </div>
                <div className="rounded-xl bg-amber-500/15 p-3 text-amber-300">
                  Duplicates: <strong>{bulkPreview.summary.duplicateRecords}</strong>
                </div>
                <div className="rounded-xl bg-red-500/15 p-3 text-red-300">
                  Invalid: <strong>{bulkPreview.summary.invalidRecords}</strong>
                </div>
              </div>

              <div className="max-h-80 overflow-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#0B1020] text-[#94A3B8]">
                    <tr>
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">State</th>
                      <th className="px-3 py-2">Title</th>
                      <th className="px-3 py-2">Organization</th>
                      <th className="px-3 py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {bulkPreview.rows.map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="px-3 py-2 text-[#94A3B8]">{r.rowNumber}</td>
                        <td className="px-3 py-2 font-semibold capitalize">
                          <span
                            className={
                              r.state === 'valid'
                                ? 'text-emerald-300'
                                : r.state === 'duplicate'
                                ? 'text-amber-300'
                                : 'text-red-300'
                            }
                          >
                            {r.state}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[#F8FAFC]">{r.title || '—'}</td>
                        <td className="px-3 py-2 text-[#CBD5E1]">{r.organization || '—'}</td>
                        <td className="px-3 py-2 text-[#94A3B8]">
                          {r.errors?.length ? r.errors.join(', ') : r.state === 'duplicate' ? 'Duplicate URL/title' : 'Ready'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setBulkPreview(null)}>
                  Cancel
                </Button>
                <Button
                  loading={committingBulk}
                  disabled={bulkPreview.summary.validRecords === 0}
                  onClick={handleCommitBulk}
                >
                  Import {bulkPreview.summary.validRecords} Valid Record(s)
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: Manual Listing */}
      {activeTab === 'manual' && (
        <form
          onSubmit={handleSaveManual}
          className="space-y-4 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-6 backdrop-blur-xl"
        >
          <h2 className="text-base font-bold text-[#F8FAFC]">Add Manual External Listing</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Title *</label>
              <input
                required
                value={manualForm.title}
                onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Organization *</label>
              <input
                required
                value={manualForm.organization}
                onChange={(e) => setManualForm({ ...manualForm, organization: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Category *</label>
              <select
                required
                value={manualForm.category}
                onChange={(e) => setManualForm({ ...manualForm, category: e.target.value })}
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Official Application URL *</label>
              <input
                type="url"
                required
                value={manualForm.externalApplyURL}
                onChange={(e) => setManualForm({ ...manualForm, externalApplyURL: e.target.value })}
                placeholder="https://..."
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Source Name</label>
              <input
                value={manualForm.sourceName}
                onChange={(e) => setManualForm({ ...manualForm, sourceName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Location</label>
              <input
                value={manualForm.location}
                onChange={(e) => setManualForm({ ...manualForm, location: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Mode</label>
              <select
                value={manualForm.mode}
                onChange={(e) => setManualForm({ ...manualForm, mode: e.target.value })}
                className="input-field"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className="label-text">Deadline (optional)</label>
              <input
                type="date"
                value={manualForm.deadline}
                onChange={(e) => setManualForm({ ...manualForm, deadline: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Stipend / Prize</label>
              <input
                value={manualForm.stipend}
                onChange={(e) => setManualForm({ ...manualForm, stipend: e.target.value })}
                placeholder="e.g. ₹25,000 / month"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Skills (comma separated)</label>
              <input
                value={manualForm.requiredSkills}
                onChange={(e) => setManualForm({ ...manualForm, requiredSkills: e.target.value })}
                placeholder="React, Node.js, Python"
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">Description *</label>
            <textarea
              required
              rows={4}
              value={manualForm.description}
              onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
              className="input-field"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={manualForm.publishImmediately}
              onChange={(e) => setManualForm({ ...manualForm, publishImmediately: e.target.checked })}
            />
            Approve & publish immediately (Admin verified)
          </label>
          <div className="flex justify-end">
            <Button type="submit" loading={savingManual} icon={PlusCircle}>
              Save External Listing
            </Button>
          </div>
        </form>
      )}

      {/* TAB: Community Submissions */}
      {activeTab === 'submissions' && (
        <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-5 backdrop-blur-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">Community Opportunity Suggestions</h2>
            <div className="flex gap-1.5">
              {['Pending Review', 'Approved', 'Rejected', 'All'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSubFilter(st)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    subFilter === st
                      ? 'bg-[#8B5CF6]/25 text-[#E9D5FF]'
                      : 'bg-white/5 text-[#94A3B8]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {submissions.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#94A3B8]">
              No community submissions in “{subFilter}”.
            </p>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#070812]/60 p-4 lg:flex-row lg:items-center"
                >
                  <div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">{sub.title}</h3>
                    <p className="text-xs text-[#94A3B8]">
                      {sub.organization} · {sub.category?.name} · Submitted by{' '}
                      <strong>{sub.submittedBy?.name || 'Student'}</strong>
                    </p>
                    {sub.additionalInfo && (
                      <p className="mt-1 text-xs text-[#CBD5E1]">{sub.additionalInfo}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={sub.officialURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary py-1.5 text-xs"
                    >
                      Verify Link <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    {sub.status === 'Pending Review' && (
                      <>
                        <Button
                          size="sm"
                          icon={CheckCircle2}
                          onClick={() => handleReviewSubmission(sub._id, 'approve')}
                        >
                          Approve & Publish
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          icon={XCircle}
                          onClick={() => handleReviewSubmission(sub._id, 'reject', 'Did not meet verification criteria.')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Import Logs */}
      {activeTab === 'logs' && (
        <div className="overflow-x-auto rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-5 backdrop-blur-xl">
          <h2 className="mb-4 text-base font-bold text-[#F8FAFC]">Import History & Error Logs</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[#94A3B8]">
              <tr>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Method</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Imported</th>
                <th className="py-2 pr-3">Updated</th>
                <th className="py-2 pr-3">Duplicates</th>
                <th className="py-2 pr-3">Time</th>
                <th className="py-2">Notes / Errors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2.5 pr-3 font-semibold text-[#F8FAFC]">{log.sourceName}</td>
                  <td className="py-2.5 pr-3 text-[#94A3B8]">{log.importMethod}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        log.status === 'success'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : log.status === 'partial'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-red-500/15 text-red-300'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-emerald-300">{log.importedCount}</td>
                  <td className="py-2.5 pr-3 text-cyan-300">{log.updatedCount}</td>
                  <td className="py-2.5 pr-3 text-amber-300">{log.duplicateCount}</td>
                  <td className="py-2.5 pr-3 text-[#94A3B8]">{formatDateTime(log.createdAt)}</td>
                  <td className="py-2.5 text-[#94A3B8]">
                    {log.errorMessage || (log.details || []).slice(0, 1).join('; ') || '—'}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#94A3B8]">
                    No import logs recorded yet. Click “Sync All Sources” to start.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject External Opportunity"
        subtitle={rejectTarget?.title}
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejecting this external listing..."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                handleReviewAction(rejectTarget._id, 'reject', {
                  rejectionReason: rejectReason || 'Did not meet verification criteria.',
                })
              }
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editOpp)}
        onClose={() => setEditOpp(null)}
        title="Edit External Opportunity"
        size="lg"
      >
        {editOpp && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={editOpp.title}
                onChange={(e) => setEditOpp({ ...editOpp, title: e.target.value })}
                placeholder="Title"
                className="input-field"
              />
              <input
                value={editOpp.organization}
                onChange={(e) => setEditOpp({ ...editOpp, organization: e.target.value })}
                placeholder="Organization"
                className="input-field"
              />
              <input
                value={editOpp.location}
                onChange={(e) => setEditOpp({ ...editOpp, location: e.target.value })}
                placeholder="Location"
                className="input-field"
              />
              <input
                type="date"
                value={editOpp.deadline}
                onChange={(e) => setEditOpp({ ...editOpp, deadline: e.target.value })}
                className="input-field"
              />
            </div>
            <textarea
              rows={4}
              value={editOpp.description}
              onChange={(e) => setEditOpp({ ...editOpp, description: e.target.value })}
              className="input-field"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditOpp(null)}>
                Cancel
              </Button>
              <Button
                onClick={() =>
                  handleReviewAction(editOpp._id, 'edit', {
                    title: editOpp.title,
                    organization: editOpp.organization,
                    location: editOpp.location,
                    description: editOpp.description,
                    deadline: editOpp.deadline || null,
                  })
                }
              >
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default ImportCentre;
