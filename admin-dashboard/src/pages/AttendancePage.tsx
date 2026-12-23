import React, { useEffect, useState } from 'react';
import { Check, Download, Edit3, Search, X } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type {
  ApiEnvelope,
  AttendanceException,
  AttendancePunch,
  AttendanceSummary,
  Branch,
  Department,
  PageResult,
} from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function AttendancePage() {
  const [tab, setTab] = useState<'records' | 'punches' | 'exceptions'>('records');
  const [records, setRecords] = useState<AttendanceSummary[]>([]);
  const [punches, setPunches] = useState<AttendancePunch[]>([]);
  const [exceptions, setExceptions] = useState<AttendanceException[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [search, setSearch] = useState('');
  const [branchId, setBranchId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [correcting, setCorrecting] = useState<AttendanceSummary | null>(null);
  const [corrForm, setCorrForm] = useState({ status: 'PRESENT', totalBreakMinutes: '0', reason: '' });

  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ page: '0', size: '40' });
      if (search.trim()) p.set('search', search.trim());
      if (branchId) p.set('branchId', branchId);
      if (departmentId) p.set('departmentId', departmentId);
      if (status) p.set('status', status);
      if (fromDate) p.set('fromDate', fromDate);
      if (toDate) p.set('toDate', toDate);

      const [rRes, pRes, eRes, bRes, dRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<AttendanceSummary>>>(`/attendance/history?${p.toString()}`),
        api.get<ApiEnvelope<PageResult<AttendancePunch>>>('/attendance/punches?page=0&size=40'),
        api.get<ApiEnvelope<PageResult<AttendanceException>>>('/attendance/exceptions?page=0&size=40'),
        api.get<ApiEnvelope<PageResult<Branch>>>('/branches?page=0&size=50'),
        api.get<ApiEnvelope<PageResult<Department>>>('/departments?page=0&size=50'),
      ]);
      setRecords(rRes.data.data.items);
      setPunches(pRes.data.data.items);
      setExceptions(eRes.data.data.items);
      setBranches(bRes.data.data.items);
      setDepartments(dRes.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [branchId, departmentId, status]);

  const downloadExport = async (fmt: 'xlsx' | 'pdf') => {
    try {
      const p = new URLSearchParams({ format: fmt });
      if (fromDate) p.set('fromDate', fromDate);
      if (toDate) p.set('toDate', toDate);
      const res = await api.get(`/reports/export?${p.toString()}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lexpunch-attendance.${fmt}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const reviewException = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await api.patch(`/attendance/exceptions/${id}/review`, { decision, remarks: `Reviewed via Admin Dashboard (${decision})` });
      setSuccess(`Exception ${decision.toLowerCase()}.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correcting) return;
    try {
      await api.post(`/attendance/${correcting.id}/correct`, {
        status: corrForm.status,
        totalBreakMinutes: Number(corrForm.totalBreakMinutes),
        reason: corrForm.reason,
      });
      setSuccess(`Attendance record for ${correcting.employeeName} updated with audit history.`);
      setCorrecting(null);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Attendance & Punch Logs"
        subtitle="Inspect immutable punch events, review geofence/face exceptions, apply audited corrections, and export."
        actions={
          <>
            <button onClick={() => void downloadExport('xlsx')} className="lex-btn-secondary">
              <Download className="h-4 w-4" />
              <span>Export Excel</span>
            </button>
            <button onClick={() => void downloadExport('pdf')} className="lex-btn-primary">
              <Download className="h-4 w-4" />
              <span>Export PDF</span>
            </button>
          </>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {/* Tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: 'records', label: `Daily Summaries (${records.length})` },
          { id: 'punches', label: `Raw Punches (${punches.length})` },
          { id: 'exceptions', label: `Exceptions (${exceptions.filter((x) => x.status === 'PENDING').length} Pending)` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === t.id
                ? 'bg-[#651A8A] text-white'
                : 'bg-white text-slate-600 hover:bg-purple-50 dark:bg-[#211E29] dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      {tab === 'records' && (
        <div className="lex-card mb-6 grid gap-3 p-4 sm:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input className="lex-input pl-9" placeholder="Search employee..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="lex-input" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="">All Branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select className="lex-input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="lex-input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="PRESENT">Present</option>
            <option value="LATE">Late</option>
            <option value="HALF_DAY">Half Day</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ABSENT">Absent</option>
          </select>
          <div className="flex gap-2">
            <input type="date" className="lex-input" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <button onClick={() => void load()} className="lex-btn-secondary shrink-0">Go</button>
          </div>
        </div>
      )}

      {loading ? <LoadingState /> : tab === 'records' ? (
        records.length === 0 ? <EmptyState title="No attendance records" description="No records match the current filters." /> : (
          <div className="lex-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Check-In</th>
                  <th className="px-5 py-3">Check-Out</th>
                  <th className="px-5 py-3">Work / Break</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Correct</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold">{r.employeeName}</div>
                      <div className="text-xs text-slate-400">{r.employeeCode} · {r.branchName || '-'}</div>
                    </td>
                    <td className="px-5 py-3.5">{r.attendanceDate}</td>
                    <td className="px-5 py-3.5 text-xs">{r.firstCheckInAt ? new Date(r.firstCheckInAt).toLocaleTimeString() : '-'}</td>
                    <td className="px-5 py-3.5 text-xs">{r.lastCheckOutAt ? new Date(r.lastCheckOutAt).toLocaleTimeString() : '-'}</td>
                    <td className="px-5 py-3.5 text-xs">{r.totalWorkMinutes}m / {r.totalBreakMinutes}m</td>
                    <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => {
                          setCorrecting(r);
                          setCorrForm({ status: r.status, totalBreakMinutes: String(r.totalBreakMinutes), reason: '' });
                        }}
                        className="lex-btn-secondary py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === 'punches' ? (
        punches.length === 0 ? <EmptyState title="No punch events" description="Verified punch events will appear here." /> : (
          <div className="lex-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F7FA] uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Server Time</th>
                  <th className="px-4 py-3">Biometric</th>
                  <th className="px-4 py-3">Geofence</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {punches.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">{p.employeeName}</td>
                    <td className="px-4 py-3 font-semibold">{p.punchType}</td>
                    <td className="px-4 py-3">{new Date(p.serverTimestamp).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      {p.faceVerified ? `Match (${Math.round((p.faceConfidence || 0) * 100)}%)` : 'Not verified'} ·{' '}
                      {p.livenessPassed ? 'Live' : 'No live'}
                    </td>
                    <td className="px-4 py-3">
                      {p.geofencePassed ? 'Inside' : 'Outside'} ({p.distanceFromGeofenceMeters ?? 0}m)
                      {p.mockLocationDetected && <span className="ml-1 font-bold text-rose-600">MOCK GPS</span>}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.approvalStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        exceptions.length === 0 ? <EmptyState title="No attendance exceptions" description="Out-of-radius, manual requests, and delayed offline syncs appear here." /> : (
          <div className="lex-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Exception Type</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {exceptions.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-5 py-4 font-medium">{ex.employeeName}</td>
                    <td className="px-5 py-4 text-xs font-semibold">{ex.exceptionType}</td>
                    <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">{ex.reason}</td>
                    <td className="px-5 py-4"><StatusBadge status={ex.status} /></td>
                    <td className="px-5 py-4 text-right">
                      {ex.status === 'PENDING' && (
                        <div className="inline-flex gap-2">
                          <button onClick={() => void reviewException(ex.id, 'APPROVED')} className="lex-btn-secondary py-1 text-xs text-emerald-600"><Check className="h-3.5 w-3.5" /> Approve</button>
                          <button onClick={() => void reviewException(ex.id, 'REJECTED')} className="lex-btn-secondary py-1 text-xs text-rose-600"><X className="h-3.5 w-3.5" /> Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      <Modal open={Boolean(correcting)} title={`Manual Attendance Correction — ${correcting?.employeeName || ''}`} onClose={() => setCorrecting(null)}>
        <form onSubmit={(e) => void submitCorrection(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Updated Status</label>
            <select className="lex-input" value={corrForm.status} onChange={(e) => setCorrForm({ ...corrForm, status: e.target.value })}>
              <option value="PRESENT">PRESENT</option>
              <option value="LATE">LATE</option>
              <option value="HALF_DAY">HALF_DAY</option>
              <option value="ABSENT">ABSENT</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Break Minutes</label>
            <input type="number" className="lex-input" value={corrForm.totalBreakMinutes} onChange={(e) => setCorrForm({ ...corrForm, totalBreakMinutes: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Audit Reason (Required)</label>
            <textarea className="lex-input" required rows={3} value={corrForm.reason} onChange={(e) => setCorrForm({ ...corrForm, reason: e.target.value })} placeholder="Explain why this attendance record is being corrected..." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCorrecting(null)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Apply Correction</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
