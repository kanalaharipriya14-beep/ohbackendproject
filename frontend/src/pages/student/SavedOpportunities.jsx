import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Bookmark, Calendar, MapPin, Trash2, ArrowUpRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import EmptyState from '../../components/common/EmptyState';
import { savedService } from '../../services';
import { formatDeadlineLabel, formatReward } from '../../utils/formatters';

const SavedOpportunities = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);

  const loadSaved = async () => {
    try {
      const res = await savedService.getAll();
      setItems(res.data?.saved || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleRemove = async (savedId) => {
    setRemovingId(savedId);
    try {
      await savedService.remove(savedId);
      setItems((prev) => prev.filter((item) => item._id !== savedId));
      toast.success('Removed from saved opportunities.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Saved Opportunities"
      subtitle="Keep bookmarked internships, hackathons, and scholarships handy for when you’re ready to apply."
    >
      {loading ? (
        <SkeletonLoader count={3} type="card" />
      ) : !items.length ? (
        <EmptyState
          icon={Bookmark}
          title="No saved opportunities yet"
          description="Bookmark listings while browsing to compare deadlines and apply later."
          actionLabel="Browse Opportunities"
          onAction={() => navigate('/explore')}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const opp = item.opportunity;
            if (!opp) return null;
            return (
              <div
                key={item._id}
                className="flex flex-col rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft transition-all hover:border-[#8B5CF6]/35 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: `${opp.category?.color || '#8B5CF6'}15`,
                      color: opp.category?.color || '#8B5CF6',
                    }}
                  >
                    {opp.category?.name || 'Opportunity'}
                  </span>
                  <button
                    type="button"
                    disabled={removingId === item._id}
                    onClick={() => handleRemove(item._id)}
                    aria-label="Remove saved opportunity"
                    className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <Link
                  to={`/opportunities/${opp._id}`}
                  className="mt-3 line-clamp-2 text-base font-bold text-[#F8FAFC] hover:text-[#A78BFA]"
                >
                  {opp.title}
                </Link>
                <p className="mt-1 text-sm text-[#94A3B8]">{opp.organization}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {opp.location}
                  </span>
                  <StatusBadge status={opp.mode} />
                </div>

                <p className="mt-2 text-xs font-semibold text-emerald-300">{formatReward(opp)}</p>

                <div className="mt-auto flex items-center justify-between border-t border-[rgba(148,163,184,0.12)] pt-4">
                  <span className="flex items-center gap-1 text-xs text-[#94A3B8]">
                    <Calendar className="h-3.5 w-3.5" /> {formatDeadlineLabel(opp.deadline)}
                  </span>
                  <Link
                    to={`/opportunities/${opp._id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-semibold text-[#A78BFA] transition-colors hover:bg-[#8B5CF6] hover:text-white"
                  >
                    {item.applicationStatus ? `Applied (${item.applicationStatus})` : 'Apply Now'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default SavedOpportunities;
