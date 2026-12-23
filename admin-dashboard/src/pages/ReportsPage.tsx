import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope } from '../types';
import { AlertBanner, EmptyState, LoadingState, PageHeader } from '../components/UiPrimitives';

interface MonthlyRow {
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  branchName: string;
  presentDays: number;
  lateDays: number;
  halfDays: number;
  absentDays: number;
  leaveDays: number;
  totalWorkMinutes: number;
  totalOvertimeMinutes: number;
}

export function ReportsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [rows, setRows] = useState<MonthlyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiEnvelope<MonthlyRow[]>>(`/reports/monthly?year=${year}&month=${month}`);
      setRows(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [year, month]);

  const exportFile = async (format: 'xlsx' | 'pdf') => {
    try {
      const start = `${year}-${String(month).padStart(2, '0')}-01`;
      const endDate = new Date(year, month, 0).toISOString().slice(0, 10);
      const res = await api.get(`/reports/export?format=${format}&fromDate=${start}&toDate=${endDate}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lexpunch-report-${year}-${month}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Monthly Attendance Reports"
        subtitle="Verified employee attendance rollups with Excel and PDF exports."
        actions={
          <>
            <button onClick={() => void exportFile('xlsx')} className="lex-btn-secondary">
              <Download className="h-4 w-4" /> Export Excel
            </button>
            <button onClick={() => void exportFile('pdf')} className="lex-btn-primary">
              <Download className="h-4 w-4" /> Export PDF
            </button>
          </>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="lex-card mb-6 flex flex-wrap items-center gap-3 p-4">
        <label className="text-xs font-semibold">Year:</label>
        <input type="number" className="lex-input w-28" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        <label className="text-xs font-semibold">Month:</label>
        <select className="lex-input w-40" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>{new Date(2026, m - 1, 1).toLocaleString('en', { month: 'long' })}</option>
          ))}
        </select>
      </div>

      {loading ? <LoadingState /> : rows.length === 0 ? (
        <EmptyState title="No monthly data" description="Attendance summaries will populate once employees check in." />
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Branch / Dept</th>
                <th className="px-5 py-3">Present</th>
                <th className="px-5 py-3">Late</th>
                <th className="px-5 py-3">Half Day</th>
                <th className="px-5 py-3">Absent</th>
                <th className="px-5 py-3">Work Hrs</th>
                <th className="px-5 py-3">OT Mins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {rows.map((r) => (
                <tr key={r.employeeCode}>
                  <td className="px-5 py-3 font-mono text-xs">{r.employeeCode}</td>
                  <td className="px-5 py-3 font-semibold">{r.employeeName}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">{r.branchName} / {r.departmentName}</td>
                  <td className="px-5 py-3 font-semibold text-emerald-600">{r.presentDays}</td>
                  <td className="px-5 py-3 text-amber-600">{r.lateDays}</td>
                  <td className="px-5 py-3">{r.halfDays}</td>
                  <td className="px-5 py-3 text-rose-600">{r.absentDays}</td>
                  <td className="px-5 py-3">{(r.totalWorkMinutes / 60).toFixed(1)}h</td>
                  <td className="px-5 py-3">{r.totalOvertimeMinutes}m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
