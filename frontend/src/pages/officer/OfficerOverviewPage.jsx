import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  Users,
} from 'lucide-react';
import { getOfficerOverviewApi } from '../../api/analyticsApi';
import { getApiErrorMessage } from '../../api/client';
import { StatCardSkeleton } from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';

const PIE_COLORS = ['#2563EB', '#64748B'];

export default function OfficerOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getOfficerOverviewApi();
      setOverview(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load placement analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="space-y-6">
        <StatCardSkeleton count={4} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
          <div className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadOverview} />;
  }

  const stats = overview?.stats || {};
  const charts = overview?.charts || {};
  const registrationsPerCompany = charts.registrationsPerCompany || [];
  const driveDistribution = charts.driveDistribution || [];
  const registrationTrends = charts.registrationTrends || [];

  const statCards = [
    {
      label: 'Registered Students',
      value: stats.totalStudents ?? 0,
      hint: 'Active student accounts',
      icon: Users,
      iconBg: 'bg-brand-50 text-brand-600',
    },
    {
      label: 'Total Drives',
      value: stats.totalDrives ?? 0,
      hint: 'All campus drives',
      icon: Briefcase,
      iconBg: 'bg-navy-900 text-white',
    },
    {
      label: 'Open Drives',
      value: stats.openDrives ?? 0,
      hint: 'Accepting applications',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Closed Drives',
      value: stats.closedDrives ?? 0,
      hint: 'Deadline passed',
      icon: Clock,
      iconBg: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Total Registrations',
      value: stats.totalRegistrations ?? 0,
      hint: 'Submitted applications',
      icon: ClipboardList,
      iconBg: 'bg-accent-50 text-accent-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            Placement Cell Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time recruitment metrics, drive participation, and registration analytics.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/officer/registrations"
            className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Applicants
          </Link>
          <Link
            to="/officer/drives"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Manage Drives
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <section
        aria-label="Placement cell key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg}`}
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-navy-900 tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
            </div>
          );
        })}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Registrations per Company */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900">
              Registrations per Company
            </h2>
            <p className="text-xs text-slate-500">
              Applicant volume across active and recent campus placement drives.
            </p>
          </div>

          {registrationsPerCompany.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
              Create drives and receive registrations to populate this chart.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={registrationsPerCompany}
                  margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="companyName"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#E2E8F0',
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Bar
                    dataKey="registrations"
                    name="Registrations"
                    fill="#2563EB"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Drive Distribution */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900">Drive Distribution</h2>
            <p className="text-xs text-slate-500">
              Proportion of open vs. closed recruitment drives.
            </p>
          </div>

          {(stats.totalDrives ?? 0) === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
              No placement drives created yet.
            </div>
          ) : (
            <div className="h-72 flex flex-col items-center justify-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={driveDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {driveDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#E2E8F0',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-6 text-xs font-semibold text-slate-700">
                {driveDistribution.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span>
                      {item.name}: <strong className="tabular-nums">{item.value}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Registration Trends */}
        <section className="lg:col-span-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900">Registration Trends</h2>
            <p className="text-xs text-slate-500">
              Daily student registration volume across campus drives.
            </p>
          </div>

          {registrationTrends.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
              Daily registration trend data will appear once students start registering.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={registrationTrends}
                  margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#E2E8F0',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="registrations"
                    name="Registrations"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#trendGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
