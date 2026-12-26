import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  ShieldCheck,
  Clock,
  Briefcase,
  Globe,
  ClipboardList,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import ApplicationChart from '../../components/charts/ApplicationChart';
import OpportunityChart from '../../components/charts/OpportunityChart';
import RecentOpportunities from '../../components/dashboard/RecentOpportunities';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { adminService } from '../../services';
import { formatDate } from '../../utils/formatters';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.message || 'Failed to load admin analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Admin Overview">
        <LoadingSpinner label="Aggregating platform metrics..." />
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};

  return (
    <DashboardLayout
      title="Platform Overview"
      subtitle="Real-time metrics calculated from MongoDB Atlas aggregations."
      actions={
        <Link to="/admin/analytics" className="btn-primary">
          <Download className="h-4 w-4" /> Analytics & CSV Exports
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Students" value={stats.totalStudents ?? 0} icon={Users} color="brand" index={0} />
        <StatCard title="Total Organizers" value={stats.totalOrganizers ?? 0} icon={Building2} color="violet" index={1} />
        <StatCard title="Verified Organizers" value={stats.verifiedOrganizers ?? 0} icon={ShieldCheck} color="emerald" index={2} />
        <StatCard title="Pending Verifications" value={stats.pendingOrganizers ?? 0} icon={Clock} color="amber" index={3} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <StatCard title="Total Opportunities" value={stats.totalOpportunities ?? 0} icon={Briefcase} color="navy" index={4} />
        <StatCard title="Published Listings" value={stats.publishedOpportunities ?? 0} icon={Globe} color="emerald" index={5} />
        <StatCard title="Total Applications" value={stats.totalApplications ?? 0} icon={ClipboardList} color="sky" index={6} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <OpportunityChart
            data={data?.monthlyTrends || []}
            title="Monthly Opportunities & Applications"
            variant="trend"
          />
        </div>
        <div className="lg:col-span-5">
          <ApplicationChart
            data={data?.applicationStatusBreakdown || []}
            title="Applications by Status"
            variant="donut"
          />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <OpportunityChart
          data={data?.opportunitiesByCategory || []}
          title="Opportunities by Category"
          variant="category"
        />
        <ApplicationChart
          data={data?.usersByRole || []}
          title="Users by Role"
          variant="bar"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Recent Registrations */}
        <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F8FAFC]">Recent Registrations</h3>
            <Link to="/admin/users" className="text-xs font-semibold text-[#A78BFA] hover:underline">
              Manage users
            </Link>
          </div>
          {!data?.recentRegistrations?.length ? (
            <p className="py-6 text-center text-sm text-[#94A3B8]">No registrations yet.</p>
          ) : (
            <div className="divide-y divide-[rgba(148,163,184,0.12)]">
              {data.recentRegistrations.map((u) => (
                <div key={u._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC]">{u.name}</p>
                    <p className="truncate text-xs text-[#94A3B8]">
                      {u.email} · <span className="capitalize">{u.role}</span> · {formatDate(u.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={u.isActive ? u.verificationStatus || 'active' : 'suspended'} />
                </div>
              ))}
            </div>
          )}
        </div>

        <RecentOpportunities
          opportunities={data?.recentOpportunities || []}
          viewAllTo="/admin/opportunities"
        />
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
