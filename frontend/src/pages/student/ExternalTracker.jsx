import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ExternalLink, Trash2, Save, Globe2, Calendar, Compass } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import { externalAppService } from '../../services';
import { formatDate, formatDeadlineLabel } from '../../utils/formatters';

const STATUSES = ['Interested', 'Applied', 'Interview Scheduled', 'Selected', 'Rejected'];

const STATUS_BADGE = {
  Interested: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
  Applied: 'border-[#8B5CF6]/35 bg-[#8B5CF6]/20 text-[#E9D5FF]',
  'Interview Scheduled': 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Selected: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Rejected: 'border-red-500/30 bg-red-500/15 text-red-300',
};

const ExternalTracker = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [editing, setEditing] = useState({});
  const [savingId, setSavingId] = useState(null);

  const loadTracker = useCallback(async () => {
    setLoading(true);
    try {
      const res = await externalAppService.getMy(
        statusFilter !== 'All' ? { status: statusFilter } : {}
      );
      const list = res.data?.applications || [];
      setItems(list);
      const map = {};
      list.forEach((a) => {
        map[a._id] = {
          status: a.status,
          appliedDate: a.appliedDate ? new Date(a.appliedDate).toISOString().slice(0, 10) : '',
          notes: a.notes || '',
        };
      });
      setEditing(map);
    } catch (err) {
      toast.error(err.message || 'Failed to load external tracker.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadTracker();
  }, [loadTracker]);

  const handleSave = async (id) => {
    setSavingId(id);
    try {
      const draft = editing[id];
      await externalAppService.update(id, {
        status: draft.status,
        appliedDate: draft.appliedDate || null,
        notes: draft.notes,
      });
      toast.success('Tracker entry saved.');
      await loadTracker();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await externalAppService.remove(id);
      toast.success('Removed from external tracker.');
      setItems((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout
      title="External Application Tracker"
      subtitle="Manually track applications you submitted on official external websites. These self-reported statuses are completely separate from recruiter-managed OpportunityHub applications."
      actions={
        <Link to="/explore?sourceType=external" className="btn-primary">
          <Compass className="h-4 w-4" /> Browse External
        </Link>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {['All', ...STATUSES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              statusFilter === st
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-glow'
                : 'border border-white/10 bg-[#0B1020]/70 text-[#94A3B8] hover:text-white'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tracked external applications..." />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B1020]/60 py-16 text-center">
          <Globe2 className="mx-auto h-10 w-10 text-[#64748B]" />
          <h3 className="mt-3 text-base font-bold text-[#F8FAFC]">No external applications tracked yet</h3>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Open any external opportunity and use “Track External Application” to log your progress.
          </p>
          <Link to="/explore?sourceType=external" className="btn-primary mt-5 inline-flex">
            Discover External Opportunities
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const opp = item.opportunity;
            const draft = editing[item._id] || { status: item.status, appliedDate: '', notes: '' };
            return (
              <div
                key={item._id}
                className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-5 backdrop-blur-xl"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                        <Globe2 className="h-3 w-3" /> {opp?.sourceName || 'External'} · Self-Reported
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                          STATUS_BADGE[item.status] || STATUS_BADGE.Interested
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <Link
                      to={`/opportunities/${opp?._id}`}
                      className="mt-2 block text-base font-bold text-[#F8FAFC] hover:text-[#22D3EE]"
                    >
                      {opp?.title || 'Opportunity Removed'}
                    </Link>
                    <p className="text-xs text-[#94A3B8]">
                      {opp?.organization} · Deadline:{' '}
                      {opp?.deadline ? formatDate(opp.deadline) : formatDeadlineLabel(null)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {opp?.externalApplyURL && (
                      <a
                        href={opp.externalApplyURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Official Portal <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      aria-label="Remove tracked entry"
                      className="rounded-lg border border-red-500/25 bg-red-500/10 p-2 text-red-300 transition-colors hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-medium text-[#94A3B8]">
                      Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [item._id]: { ...prev[item._id], status: e.target.value },
                        }))
                      }
                      className="input-field py-2 text-xs"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[#94A3B8]">
                      <Calendar className="h-3 w-3" /> Application Date
                    </label>
                    <input
                      type="date"
                      value={draft.appliedDate}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [item._id]: { ...prev[item._id], appliedDate: e.target.value },
                        }))
                      }
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-medium text-[#94A3B8]">
                      Personal Notes
                    </label>
                    <input
                      type="text"
                      value={draft.notes}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [item._id]: { ...prev[item._id], notes: e.target.value },
                        }))
                      }
                      placeholder="Notes, contacts, interview reminders..."
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2">
                    <Button
                      size="sm"
                      icon={Save}
                      loading={savingId === item._id}
                      onClick={() => handleSave(item._id)}
                      className="w-full py-2 text-xs"
                    >
                      Save
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default ExternalTracker;
