import React, { useEffect, useState } from 'react';
import {
  Activity,
  Briefcase,
  Building2,
  Clock,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, extractErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ApiEnvelope, Company, OverviewStats, PageResult } from '../types';
import { AlertBanner, LoadingState, PageHeader, StatCard, StatusBadge } from '../components/UiPrimitives';

export function OverviewPage() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (user?.companyId) {
          const res = await api.get<ApiEnvelope<OverviewStats>>('/reports/overview');
          setStats(res.data.data);
        } else if (hasRole('SUPER_ADMIN')) {
          const res = await api.get<ApiEnvelope<PageResult<Company>>>('/companies?page=0&size=20');
          setCompanies(res.data.data.items);
        }
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [user?.companyId]);

  if (loading) return <LoadingState label="Loading attendance analytics..." />;

  if (!user?.companyId && hasRole('SUPER_ADMIN')) {
    const totalEmployees = companies.reduce((acc, c) => acc + c.activeEmployees, 0);
    const activeCompanies = companies.filter((c) => c.status === 'ACTIVE' || c.status === 'TRIAL').length;
    return (
      <div>
        <PageHeader
          title="Platform Overview"
          subtitle="Multi-tenant LexPunch SaaS administration across all registered organizations."
        />
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered Companies" value={companies.length} icon={Building2} accent="purple" />
          <StatCard label="Active / Trial Tenants" value={activeCompanies} icon={Activity} accent="emerald" />
          <StatCard label="Total Active Workforce" value={totalEmployees} icon={Users} accent="indigo" />
          <StatCard label="Platform Status" value="Healthy" icon={TrendingUp} accent="amber" />
        </div>
        <div className="lex-card overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4 dark:border-white/10">
            <h2 className="font-heading text-base font-semibold">Tenant Organizations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Company</th>
                  <th className="px-6 py-3">Slug</th>
                  <th className="px-6 py-3">Timezone</th>
                  <th className="px-6 py-3">Active Employees</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-purple-50/30 dark:hover:bg-white/5">
                    <td className="px-6 py-4 font-medium">{c.name}</td>
                    <td className="px-6 py-4 text-slate-500">{c.slug}</td>
                    <td className="px-6 py-4 text-slate-500">{c.timezone}</td>
                    <td className="px-6 py-4 font-semibold">{c.activeEmployees}</td>
                    <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Workforce Attendance Overview"
        subtitle={`Live attendance pulse for ${user?.companyName || 'your organization'} (${user?.companyTimezone || 'Asia/Kolkata'}).`}
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {stats && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Employees" value={stats.totalEmployees} icon={Users} accent="purple" />
            <StatCard
              label="Present Today"
              value={stats.presentToday}
              hint={`${stats.attendancePercentage}% attendance rate`}
              icon={UserCheck}
              accent="emerald"
            />
            <StatCard label="Currently Working" value={stats.currentlyWorking} icon={Briefcase} accent="indigo" />
            <StatCard label="Late Arrivals" value={stats.lateArrivalsToday} icon={Clock} accent="amber" />
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <StatCard label="Absent Today" value={stats.absentToday} icon={UserMinus} accent="rose" />
            <StatCard label="On Approved Leave" value={stats.onLeaveToday} icon={Activity} accent="purple" />
            <StatCard label="Attendance %" value={`${stats.attendancePercentage}%`} icon={TrendingUp} accent="emerald" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="lex-card p-6">
              <h3 className="mb-4 font-heading text-base font-semibold">Weekly Attendance & Late Trends</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.weeklyTrend}>
                    <defs>
                      <linearGradient id="lexGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#AB2CB3" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#AB2CB3" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="present" stroke="#AB2CB3" fill="url(#lexGrad)" name="Present" />
                    <Area type="monotone" dataKey="late" stroke="#F59E0B" fillOpacity={0.1} fill="#F59E0B" name="Late" />
                    <Area type="monotone" dataKey="absent" stroke="#EF4444" fillOpacity={0.08} fill="#EF4444" name="Absent" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lex-card p-6">
              <h3 className="mb-4 font-heading text-base font-semibold">Department-wise Attendance</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.departmentBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="departmentName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="presentCount" fill="#651A8A" radius={[6, 6, 0, 0]} name="Present" />
                    <Bar dataKey="lateCount" fill="#D946EF" radius={[6, 6, 0, 0]} name="Late" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lex-card p-6 lg:col-span-2">
              <h3 className="mb-4 font-heading text-base font-semibold">Branch-wise Attendance Breakdown</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.branchBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="branchName" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalEmployees" fill="#94A3B8" radius={[6, 6, 0, 0]} name="Total Workforce" />
                    <Bar dataKey="presentCount" fill="#AB2CB3" radius={[6, 6, 0, 0]} name="Present" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
