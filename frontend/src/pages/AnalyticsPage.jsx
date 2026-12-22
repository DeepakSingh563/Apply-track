import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, Send, Calendar, Trophy, XCircle, Percent } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { STATUS_MAP } from '../utils/constants';
import { EmptyState, PageLoader } from '../components/Feedback';

const SOURCE_COLORS = ['#2563EB', '#4F46E5', '#16A34A', '#F59E0B', '#64748B', '#0EA5E9'];

export default function AnalyticsPage() {
  const { refreshTick } = useOutletContext();
  const [range, setRange] = useState('30d');
  const [overview, setOverview] = useState(null);
  const [statusData, setStatusData] = useState([]);
  const [trends, setTrends] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadAnalytics() {
      setLoading(true);
      setError('');
      try {
        const [ovRes, stRes, trRes, srcRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/status'),
          api.get('/analytics/trends', { params: { range } }),
          api.get('/analytics/sources'),
        ]);
        if (!active) return;
        setOverview(ovRes.data.data);
        setStatusData(
          (stRes.data.data.items || []).map((row) => ({
            ...row,
            label: STATUS_MAP[row.status]?.label || row.status,
            fill: STATUS_MAP[row.status]?.chartColor || '#64748B',
          }))
        );
        setTrends(
          (trRes.data.data.items || []).map((row) => ({
            ...row,
            shortDate: row.date.length === 10 ? row.date.slice(5) : row.date,
          }))
        );
        setSources(srcRes.data.data.items || []);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load analytics'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAnalytics();
    return () => {
      active = false;
    };
  }, [range, refreshTick]);

  if (loading) return <PageLoader label="Computing analytics..." />;

  const hasData = (overview?.totalApplications || 0) > 0;
  const activeStatuses = statusData.filter((s) => s.count > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Analytics</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Insights generated strictly from your actual application records.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {[
            { value: '7d', label: '7D' },
            { value: '30d', label: '30D' },
            { value: '90d', label: '90D' },
            { value: '180d', label: '6M' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                range === opt.value
                  ? 'bg-primary text-white'
                  : 'text-ink-secondary hover:bg-slate-50 hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {[
          { label: 'Total Tracked', value: overview?.totalApplications ?? 0, icon: BarChart3, tint: 'text-slate-700 bg-slate-100' },
          { label: 'Submitted', value: overview?.totalSubmitted ?? 0, icon: Send, tint: 'text-primary bg-primary-soft' },
          { label: 'Interviews', value: overview?.totalInterviews ?? 0, icon: Calendar, tint: 'text-indigo-600 bg-indigo-50' },
          { label: 'Offers', value: overview?.totalOffers ?? 0, icon: Trophy, tint: 'text-success bg-green-50' },
          { label: 'Response Rate', value: `${overview?.responseRate ?? 0}%`, icon: Percent, tint: 'text-amber-600 bg-amber-50' },
        ].map(({ label, value, icon: Icon, tint }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-secondary">{label}</span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tint}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-ink">{value}</p>
          </div>
        ))}
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="Add a few applications to see your status breakdown, submission trends, and platform performance."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Trends */}
          <section className="card p-5 lg:col-span-2">
            <h2 className="text-base font-semibold text-ink">Applications Over Time</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Total opportunities tracked vs. submitted over the selected range
            </p>
            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Added"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#fillTotal)"
                  />
                  <Area
                    type="monotone"
                    dataKey="submitted"
                    name="Submitted"
                    stroke="#16A34A"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Status Distribution */}
          <section className="card p-5">
            <h2 className="text-base font-semibold text-ink">Applications by Status</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">Current stage across all applications</p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeStatuses} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Applications" radius={[6, 6, 0, 0]}>
                    {activeStatuses.map((entry) => (
                      <Cell key={entry.status} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Source Distribution */}
          <section className="card p-5">
            <h2 className="text-base font-semibold text-ink">Applications by Platform</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">Where your opportunities come from</p>
            {sources.length === 0 ? (
              <p className="py-20 text-center text-xs text-ink-secondary">No source data yet.</p>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sources}
                      dataKey="count"
                      nameKey="source"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={2}
                    >
                      {sources.map((entry, idx) => (
                        <Cell key={entry.source} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Job Type breakdown */}
          <section className="card p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">Applications by Job Type</h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Breakdown across internships, full-time roles, and other categories
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                <XCircle className="h-3.5 w-3.5 text-danger" />
                Rejections: <strong className="text-ink">{overview?.totalRejections ?? 0}</strong>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {(overview?.byJobType || []).map((row) => (
                <div key={row.jobType} className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-xs font-medium capitalize text-ink-secondary">{row.jobType}</p>
                  <p className="mt-1 text-xl font-bold text-ink">{row.count}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
