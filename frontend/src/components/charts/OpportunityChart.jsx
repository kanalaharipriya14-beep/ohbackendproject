import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(11, 16, 32, 0.94)',
  border: '1px solid rgba(34, 211, 238, 0.35)',
  borderRadius: '12px',
  color: '#F8FAFC',
  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
};

const OpportunityChart = ({ data = [], title = 'Opportunities Overview', variant = 'bar' }) => {
  return (
    <div className="gradient-border-card rounded-2xl p-5 shadow-card">
      <h3 className="mb-4 text-base font-bold text-[#F8FAFC]">{title}</h3>
      {!data.length ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
          No data available yet.
        </div>
      ) : variant === 'trend' ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={{ stroke: 'rgba(148,163,184,0.2)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={{ stroke: 'rgba(148,163,184,0.2)' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
              <Line
                type="monotone"
                dataKey="opportunities"
                name="Opportunities"
                stroke="#8B5CF6"
                strokeWidth={3}
                dot={{ r: 4, fill: '#8B5CF6' }}
                activeDot={{ r: 6, fill: '#A78BFA' }}
              />
              <Line
                type="monotone"
                dataKey="applications"
                name="Applications"
                stroke="#22D3EE"
                strokeWidth={3}
                dot={{ r: 4, fill: '#22D3EE' }}
                activeDot={{ r: 6, fill: '#67E8F9' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : variant === 'category' ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
              <defs>
                <linearGradient id="catGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="100%" stopColor="#3B82F6" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                interval={0}
                angle={-18}
                textAnchor="end"
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Opportunities" fill="url(#catGrad)" radius={[8, 8, 0, 0]}>
                {data.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color || 'url(#catGrad)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
              <defs>
                <linearGradient id="oppAppGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#3B82F6" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
              <Bar dataKey="applicants" name="Applicants" fill="url(#oppAppGrad)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="views" name="Views" fill="#22D3EE" fillOpacity={0.7} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default OpportunityChart;
