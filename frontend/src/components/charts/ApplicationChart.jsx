import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

const STATUS_COLORS = {
  Pending: '#F59E0B',
  'Under Review': '#3B82F6',
  Shortlisted: '#8B5CF6',
  Accepted: '#22D3EE',
  Rejected: '#EF4444',
  Withdrawn: '#64748B',
};

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(11, 16, 32, 0.94)',
  border: '1px solid rgba(139, 92, 246, 0.35)',
  borderRadius: '12px',
  color: '#F8FAFC',
  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
};

const ApplicationChart = ({ data = [], title = 'Application Status Breakdown', variant = 'donut' }) => {
  const filtered = data.filter((d) => d.value > 0);

  return (
    <div className="gradient-border-card rounded-2xl p-5 shadow-card">
      <h3 className="mb-4 text-base font-bold text-[#F8FAFC]">{title}</h3>
      {filtered.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
          No application data yet.
        </div>
      ) : variant === 'bar' ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <defs>
                <linearGradient id="appBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#3B82F6" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={{ stroke: 'rgba(148,163,184,0.2)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={{ stroke: 'rgba(148,163,184,0.2)' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#F8FAFC' }} />
              <Bar dataKey="value" fill="url(#appBarGrad)" radius={[8, 8, 0, 0]}>
                {data.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color || STATUS_COLORS[entry.name] || 'url(#appBarGrad)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={filtered}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={56}
                outerRadius={86}
                paddingAngle={4}
                stroke="rgba(7,8,18,0.8)"
                strokeWidth={2}
              >
                {filtered.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color || STATUS_COLORS[entry.name] || '#8B5CF6'} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#F8FAFC' }} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default ApplicationChart;
