import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  Star,
  CheckCircle2,
  Bookmark,
  Bell,
  ArrowRight,
  Calendar,
  Sparkles,
  Target,
  Globe2,
} from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import RecentApplications from '../../components/dashboard/RecentApplications';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { opportunityService, userService } from '../../services';
import useAuth from '../../hooks/useAuth';
import { formatDeadlineLabel } from '../../utils/formatters';

const StudentDashboard = () => {
  const { user, setUnreadCount } = useAuth();
  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      userService.getStudentDashboard(),
      opportunityService.getRecommendations({ limit: 4 }).catch(() => ({ data: { recommendations: [] } })),
    ])
      .then(([dashRes, recRes]) => {
        setData(dashRes.data);
        setRecommendations(recRes.data?.recommendations || []);
        if (dashRes.data?.stats?.unreadNotifications !== undefined) {
          setUnreadCount(dashRes.data.stats.unreadNotifications);
        }
      })
      .catch((err) => toast.error(err.message || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, [setUnreadCount]);

  if (loading) {
    return (
      <DashboardLayout title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}`}>
        <LoadingSpinner label="Loading your student dashboard..." />
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const completion = data?.profileCompletion ?? 0;

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}!`}
      subtitle="Track your applications, deadlines, and recommended opportunities in real time."
      actions={
        <Link to="/explore" className="btn-primary">
          <Sparkles className="h-4 w-4" /> Explore Opportunities
        </Link>
      }
    >
      {/* Profile Completion Banner */}
      <div className="mb-6 rounded-2xl border border-[rgba(139,92,246,0.32)] bg-gradient-to-r from-[rgba(139,92,246,0.16)] via-[#0B1020] to-[rgba(59,130,246,0.16)]/80 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="flex items-center justify-between sm:justify-start sm:gap-3">
              <p className="text-sm font-bold text-[#F8FAFC]">Profile Completion</p>
              <span className="rounded-full bg-[#0B1020]/70 backdrop-blur-xl px-2.5 py-0.5 text-xs font-bold text-[#A78BFA] shadow-sm">
                {completion}%
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-[#0B1020]/65 backdrop-blur-xl">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#94A3B8]">
              {completion < 100
                ? 'Complete your academic info, skills, and bio to boost organizer confidence and recommendations.'
                : 'Your student profile is complete! Keep your resume updated.'}
            </p>
          </div>
          <Link to="/student/profile" className="btn-secondary shrink-0 py-2 text-xs">
            Update Profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Applications" value={stats.totalApplications ?? 0} icon={FileText} color="brand" index={0} />
        <StatCard title="Pending" value={stats.pendingApplications ?? 0} icon={Clock} color="amber" index={1} />
        <StatCard title="Shortlisted" value={stats.shortlistedApplications ?? 0} icon={Star} color="violet" index={2} />
        <StatCard title="Accepted" value={stats.acceptedApplications ?? 0} icon={CheckCircle2} color="emerald" index={3} />
        <StatCard title="Saved" value={stats.savedOpportunities ?? 0} icon={Bookmark} color="sky" index={4} />
      </div>

      {/* Main Content Split */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <RecentApplications
            applications={data?.recentApplications || []}
            viewAllTo="/student/applications"
          />

          {/* Personalized Skill-Based Recommended Opportunities */}
          <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
                  <Target className="h-4 w-4 text-[#22D3EE]" /> Skill-Matched Recommendations
                </h3>
                <p className="text-[11px] text-[#94A3B8]">
                  Calculated deterministically from your profile skills, interests, and branch.
                </p>
              </div>
              <Link to="/explore" className="text-xs font-semibold text-[#A78BFA] hover:underline">
                Browse all
              </Link>
            </div>
            {!(recommendations.length || data?.recommendedOpportunities?.length) ? (
              <p className="py-6 text-center text-sm text-[#94A3B8]">
                No new recommendations yet. Update your skills in Profile to sharpen matches!
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {(recommendations.length ? recommendations : data.recommendedOpportunities)
                  .slice(0, 4)
                  .map((opp) => {
                    const rec = opp.recommendation;
                    return (
                      <Link
                        key={opp._id}
                        to={`/opportunities/${opp._id}`}
                        className="group flex flex-col rounded-xl border border-[rgba(148,163,184,0.16)] p-3.5 transition-all hover:border-[#22D3EE]/45 hover:bg-[#8B5CF6]/10"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: `${opp.category?.color || '#8B5CF6'}15`,
                              color: opp.category?.color || '#8B5CF6',
                            }}
                          >
                            {opp.category?.name || 'Opportunity'}
                          </span>
                          {rec && (
                            <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/20 px-2 py-0.5 text-[10px] font-bold text-[#E9D5FF]">
                              {rec.matchScore}% match
                            </span>
                          )}
                        </div>
                        <p className="mt-2 line-clamp-1 text-sm font-semibold text-[#F8FAFC] group-hover:text-[#A78BFA]">
                          {opp.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#94A3B8]">
                          <span className="truncate">{opp.organization}</span>
                          {opp.sourceType === 'external' && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-cyan-300">
                              <Globe2 className="h-2.5 w-2.5" /> {opp.sourceName}
                            </span>
                          )}
                        </div>
                        {rec && (rec.matchingSkills?.length > 0 || rec.missingSkills?.length > 0) && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {rec.matchingSkills?.slice(0, 2).map((sk) => (
                              <span key={sk} className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                                ✓ {sk}
                              </span>
                            ))}
                            {rec.missingSkills?.slice(0, 1).map((sk) => (
                              <span key={sk} className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                                + {sk}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="mt-auto pt-2 flex items-center gap-1 text-[11px] font-medium text-[#94A3B8]">
                          <Calendar className="h-3 w-3" /> {formatDeadlineLabel(opp.deadline)}
                        </p>
                      </Link>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Upcoming Deadlines */}
          <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
            <h3 className="mb-4 text-base font-bold text-[#F8FAFC]">Upcoming Deadlines (14 Days)</h3>
            {!data?.upcomingDeadlines?.length ? (
              <p className="py-6 text-center text-sm text-[#94A3B8]">
                No urgent deadlines in the next two weeks.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.upcomingDeadlines.map((opp) => (
                  <Link
                    key={opp._id}
                    to={`/opportunities/${opp._id}`}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#0B1020] p-3 transition-colors hover:bg-[#8B5CF6]/10"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F8FAFC]">{opp.title}</p>
                      <p className="truncate text-xs text-[#94A3B8]">{opp.organization}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                      {formatDeadlineLabel(opp.deadline)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Notifications */}
          <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
                <Bell className="h-4 w-4 text-brand-500" /> Recent Notifications
              </h3>
              <Link
                to="/student/notifications"
                className="text-xs font-semibold text-[#A78BFA] hover:underline"
              >
                View all
              </Link>
            </div>
            {!data?.recentNotifications?.length ? (
              <p className="py-6 text-center text-sm text-[#94A3B8]">You’re all caught up!</p>
            ) : (
              <div className="space-y-2.5">
                {data.recentNotifications.map((n) => (
                  <div
                    key={n._id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.isRead
                        ? 'border-[rgba(148,163,184,0.12)] bg-[#0B1020]/70 backdrop-blur-xl text-[#94A3B8]'
                        : 'border-[#8B5CF6]/25 bg-[#8B5CF6]/10 text-[#E2E8F0]'
                    }`}
                  >
                    <p className="font-semibold text-[#F8FAFC]">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
