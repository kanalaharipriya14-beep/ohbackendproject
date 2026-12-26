import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download, Users, Building2, Briefcase, ClipboardList } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ApplicationChart from '../../components/charts/ApplicationChart';
import OpportunityChart from '../../components/charts/OpportunityChart';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { adminService } from '../../services';

const EXPORTS = [
  {
    entity: 'users',
    title: 'Export All Users',
    desc: 'Students, organizers, and admins streamed directly from MongoDB cursor to CSV.',
    icon: Users,
  },
  {
    entity: 'organizers',
    title: 'Export Organizers',
    desc: 'Organization profiles, websites, and verification statuses.',
    icon: Building2,
  },
  {
    entity: 'opportunities',
    title: 'Export Opportunities',
    desc: 'Complete listing catalog with categories, deadlines, skills, and status.',
    icon: Briefcase,
  },
  {
    entity: 'applications',
    title: 'Export Applications',
    desc: 'Application submissions with student details, opportunity names, and statuses.',
    icon: ClipboardList,
  },
];

const AdminAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportingEntity, setExportingEntity] = useState(null);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async (entity) => {
    setExportingEntity(entity);
    try {
      await adminService.downloadCsv(entity);
      toast.success(`${entity}.csv downloaded successfully via Node.js streams!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExportingEntity(null);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Analytics & CSV Exports">
        <LoadingSpinner label="Preparing analytics charts..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Analytics & Streaming Exports"
      subtitle="Deep platform insights powered by MongoDB aggregation pipelines and memory-efficient Node.js CSV streams."
    >
      {/* CSV Export Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {EXPORTS.map((exp) => {
          const Icon = exp.icon;
          return (
            <div
              key={exp.entity}
              className="flex flex-col rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#C4B5FD]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#F8FAFC]">{exp.title}</h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-[#94A3B8]">{exp.desc}</p>
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                loading={exportingEntity === exp.entity}
                onClick={() => handleExport(exp.entity)}
                className="mt-4 w-full"
              >
                Download CSV
              </Button>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <OpportunityChart
          data={data?.monthlyTrends || []}
          title="6-Month Creation & Application Trends"
          variant="trend"
        />
        <OpportunityChart
          data={data?.opportunitiesByCategory || []}
          title="Opportunities by Category"
          variant="category"
        />
        <ApplicationChart
          data={data?.applicationStatusBreakdown || []}
          title="Applications by Status"
          variant="donut"
        />
        <ApplicationChart
          data={data?.usersByRole || []}
          title="Users Distribution by Role"
          variant="bar"
        />
      </div>
    </DashboardLayout>
  );
};

export default AdminAnalytics;
