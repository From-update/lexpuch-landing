import React, { useEffect, useState } from 'react';
import { CalendarClock, Camera, HardDrive, History, Images, Pencil, Plus, ScanFace, Search, SlidersHorizontal, Upload, UserX, X } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type {
  ApiEnvelope,
  AttendanceSummary,
  Branch,
  Company,
  CompanyMediaStats,
  Department,
  Employee,
  MediaCaptureItem,
  PageResult,
  Shift,
} from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';
import { LiveFaceScanner } from '../components/LiveFaceScanner';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function AuthMediaImage({
  url,
  alt,
  className,
  fallbackText,
}: {
  url: string | null;
  alt: string;
  className: string;
  fallbackText?: string;
}) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    if (!url) {
      setSrc('');
      return;
    }
    let active = true;
    let objectUrl = '';
    api
      .get<Blob>(url, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (!src) {
    return (
      <div className={`${className} flex items-center justify-center bg-purple-100 text-xs font-bold text-[#651A8A] dark:bg-[#AB2CB3]/25 dark:text-fuchsia-200`}>
        {fallbackText || 'LP'}
      </div>
    );
  }
  return <img src={src} alt={alt} className={`${className} object-cover`} />;
}

function prepareFacePhotoDataUrl(file: File): Promise<{ previewUrl: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        const commaIdx = dataUrl.indexOf(',');
        resolve({ previewUrl: dataUrl, base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl });
      };
      img.onload = () => {
        const maxEdge = 960;
        const scale = Math.min(1, maxEdge / Math.max(img.width || maxEdge, img.height || maxEdge));
        const targetW = Math.max(1, Math.round((img.width || 640) * scale));
        const targetH = Math.max(1, Math.round((img.height || 640) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const commaIdx = dataUrl.indexOf(',');
          resolve({ previewUrl: dataUrl, base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const jpegUrl = canvas.toDataURL('image/jpeg', 0.9);
        const commaIdx = jpegUrl.indexOf(',');
        resolve({ previewUrl: jpegUrl, base64: commaIdx >= 0 ? jpegUrl.slice(commaIdx + 1) : jpegUrl });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function accuracyLabel(value: number, lowCutoff: number, highCutoff: number): string {
  if (value <= lowCutoff) return 'Lenient';
  if (value >= highCutoff) return 'Strict';
  return 'Balanced';
}

export function EmployeesPage() {
  const { hasPermission } = useAuth();
  const canAdjustAccuracy = hasPermission('COMPANY_SETTINGS_MANAGE');

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [detectionThreshold, setDetectionThreshold] = useState(0.85);
  const [matchThreshold, setMatchThreshold] = useState(0.65);
  const [savedThresholds, setSavedThresholds] = useState({ detection: 0.85, match: 0.65 });
  const [accuracyLoaded, setAccuracyLoaded] = useState(false);
  const [savingAccuracy, setSavingAccuracy] = useState(false);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [modalError, setModalError] = useState('');
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [biometricMode, setBiometricMode] = useState<'LIVE_CAMERA' | 'UPLOAD_PHOTO'>('LIVE_CAMERA');
  const [shiftModalEmp, setShiftModalEmp] = useState<Employee | null>(null);
  const [historyModalEmp, setHistoryModalEmp] = useState<Employee | null>(null);
  const [empHistory, setEmpHistory] = useState<AttendanceSummary[]>([]);
  const [mediaStats, setMediaStats] = useState<CompanyMediaStats | null>(null);
  const [mediaModalEmp, setMediaModalEmp] = useState<Employee | null>(null);
  const [empMedia, setEmpMedia] = useState<MediaCaptureItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);

  const [form, setForm] = useState({
    employeeCode: '', firstName: '', lastName: '', workEmail: '', initialPassword: '',
    phone: '', designation: '', employmentType: 'FULL_TIME',
    joiningDate: new Date().toISOString().slice(0, 10),
    branchId: '', departmentId: '', roleName: 'EMPLOYEE', status: 'ACTIVE', manualAttendanceAllowed: true,
    annualCtcInr: '0', pfApplicable: true, esiApplicable: true,
    facePhotoB64: '', faceFramesB64: [] as string[], biometricConsentConfirmed: true,
  });

  const [shiftAssign, setShiftAssign] = useState({
    shiftId: '', effectiveFrom: new Date().toISOString().slice(0, 10), effectiveTo: '', primary: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: '0', size: '50' });
      if (search.trim()) params.set('search', search.trim());
      if (branchFilter) params.set('branchId', branchFilter);
      if (deptFilter) params.set('departmentId', deptFilter);
      if (statusFilter) params.set('status', statusFilter);

      const [eRes, bRes, dRes, sRes, settingsRes, mediaRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<Employee>>>(`/employees?${params.toString()}`),
        api.get<ApiEnvelope<PageResult<Branch>>>('/branches?page=0&size=50').catch(() => null),
        api.get<ApiEnvelope<PageResult<Department>>>('/departments?page=0&size=50').catch(() => null),
        api.get<ApiEnvelope<PageResult<Shift>>>('/shifts?page=0&size=50').catch(() => null),
        api.get<ApiEnvelope<Company>>('/settings').catch(() => null),
        api.get<ApiEnvelope<CompanyMediaStats>>('/media/stats').catch(() => null),
      ]);
      setEmployees(eRes.data.data.items);
      setBranches(bRes?.data?.data.items || []);
      setDepartments(dRes?.data?.data.items || []);
      setShifts(sRes?.data?.data.items || []);
      if (mediaRes?.data?.data) {
        setMediaStats(mediaRes.data.data);
      }
      if (settingsRes?.data?.data) {
        const det = Number(settingsRes.data.data.faceDetectionThreshold ?? 0.85);
        const match = Number(settingsRes.data.data.faceMatchThreshold ?? 0.65);
        setDetectionThreshold(det);
        setMatchThreshold(match);
        setSavedThresholds({ detection: det, match });
        setAccuracyLoaded(true);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [branchFilter, deptFilter, statusFilter]);

  const saveAccuracy = async () => {
    setError('');
    setSuccess('');
    setSavingAccuracy(true);
    try {
      const res = await api.patch<ApiEnvelope<Company>>('/settings/face-accuracy', {
        faceDetectionThreshold: Number(detectionThreshold.toFixed(2)),
        faceMatchThreshold: Number(matchThreshold.toFixed(2)),
      });
      const det = Number(res.data.data.faceDetectionThreshold ?? detectionThreshold);
      const match = Number(res.data.data.faceMatchThreshold ?? matchThreshold);
      setDetectionThreshold(det);
      setMatchThreshold(match);
      setSavedThresholds({ detection: det, match });
      setSuccess(`Face accuracy updated: Detection ${Math.round(det * 100)}%, Match ${Math.round(match * 100)}%.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingAccuracy(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setModalError('');
    setPhotoPreviewUrl('');
    setPhotoName('');
    setBiometricMode('LIVE_CAMERA');
    setForm({
      employeeCode: '', firstName: '', lastName: '', workEmail: '', initialPassword: '',
      phone: '', designation: '', employmentType: 'FULL_TIME',
      joiningDate: new Date().toISOString().slice(0, 10),
      branchId: branches[0]?.id || '', departmentId: departments[0]?.id || '',
      roleName: 'EMPLOYEE', status: 'ACTIVE', manualAttendanceAllowed: true,
      annualCtcInr: '0', pfApplicable: true, esiApplicable: true,
      facePhotoB64: '', faceFramesB64: [], biometricConsentConfirmed: true,
    });
    setFormOpen(true);
  };

  const openEdit = (e: Employee, startCamera = false) => {
    setEditing(e);
    setModalError('');
    setPhotoPreviewUrl('');
    setPhotoName('');
    setBiometricMode(startCamera ? 'LIVE_CAMERA' : 'LIVE_CAMERA');
    setForm({
      employeeCode: e.employeeCode, firstName: e.firstName, lastName: e.lastName,
      workEmail: e.workEmail, initialPassword: '', phone: e.phone || '',
      designation: e.designation || '', employmentType: e.employmentType,
      joiningDate: e.joiningDate, branchId: e.branchId || '', departmentId: e.departmentId || '',
      roleName: e.roleName, status: e.status, manualAttendanceAllowed: e.manualAttendanceAllowed,
      annualCtcInr: String(e.annualCtcInr ?? 0),
      pfApplicable: e.pfApplicable ?? true,
      esiApplicable: e.esiApplicable ?? true,
      facePhotoB64: '', faceFramesB64: [], biometricConsentConfirmed: true,
    });
    setFormOpen(true);
  };

  const handlePhotoSelect = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setModalError('');
    if (!file.type.startsWith('image/')) {
      setModalError('Please choose a JPEG, PNG, or WebP portrait image.');
      return;
    }
    try {
      const prepared = await prepareFacePhotoDataUrl(file);
      setPhotoPreviewUrl(prepared.previewUrl);
      setPhotoName(file.name);
      setForm((prev) => ({
        ...prev,
        facePhotoB64: prepared.base64,
        faceFramesB64: [],
        biometricConsentConfirmed: true,
      }));
    } catch (err) {
      setModalError(extractErrorMessage(err));
    }
  };

  const clearSelectedPhoto = () => {
    setPhotoPreviewUrl('');
    setPhotoName('');
    setForm((prev) => ({ ...prev, facePhotoB64: '', faceFramesB64: [] }));
  };

  const handleLiveFramesCaptured = (framesB64: string[], previewUrl: string) => {
    setModalError('');
    setPhotoPreviewUrl(previewUrl);
    setPhotoName(framesB64.length > 0 ? `${framesB64.length} live camera frames` : '');
    setForm((prev) => ({
      ...prev,
      faceFramesB64: framesB64,
      facePhotoB64: '',
      biometricConsentConfirmed: true,
    }));
  };

  const handleSave = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    setModalError('');
    const hasBiometrics = form.faceFramesB64.length > 0 || Boolean(form.facePhotoB64);
    if (hasBiometrics && !form.biometricConsentConfirmed) {
      setModalError('Confirm employee biometric consent before enrolling face biometrics.');
      return;
    }
    setSavingEmployee(true);
    try {
      if (editing) {
        await api.put(`/employees/${editing.id}`, {
          firstName: form.firstName, lastName: form.lastName, phone: form.phone,
          designation: form.designation, employmentType: form.employmentType,
          branchId: form.branchId || null, departmentId: form.departmentId || null,
          status: form.status, roleName: form.roleName, manualAttendanceAllowed: form.manualAttendanceAllowed,
          newPassword: form.initialPassword.trim() || null,
          annualCtcInr: Number(form.annualCtcInr || 0),
          pfApplicable: form.pfApplicable,
          esiApplicable: form.esiApplicable,
          facePhotoB64: form.facePhotoB64 || null,
          faceFramesB64: form.faceFramesB64.length > 0 ? form.faceFramesB64 : null,
          biometricConsentConfirmed: hasBiometrics ? form.biometricConsentConfirmed : null,
        });
        setSuccess(hasBiometrics ? 'Employee updated and face biometrics enrolled.' : 'Employee updated.');
      } else {
        await api.post('/employees', {
          ...form,
          annualCtcInr: Number(form.annualCtcInr || 0),
          pfApplicable: form.pfApplicable,
          esiApplicable: form.esiApplicable,
          branchId: form.branchId || null,
          departmentId: form.departmentId || null,
          facePhotoB64: form.facePhotoB64 || null,
          faceFramesB64: form.faceFramesB64.length > 0 ? form.faceFramesB64 : null,
          biometricConsentConfirmed: hasBiometrics ? form.biometricConsentConfirmed : null,
        });
        setSuccess(hasBiometrics ? 'Employee created and face biometrics enrolled.' : 'Employee created.');
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setModalError(extractErrorMessage(err));
    } finally {
      setSavingEmployee(false);
    }
  };

  const deactivate = async (e: Employee) => {
    try {
      await api.delete(`/employees/${e.id}`);
      setSuccess(`${e.fullName} deactivated.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const assignShift = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!shiftModalEmp) return;
    try {
      await api.post('/shifts/assign', {
        employeeId: shiftModalEmp.id,
        shiftId: shiftAssign.shiftId,
        effectiveFrom: shiftAssign.effectiveFrom,
        effectiveTo: shiftAssign.effectiveTo || null,
        primary: shiftAssign.primary,
      });
      setSuccess(`Shift assigned to ${shiftModalEmp.fullName}.`);
      setShiftModalEmp(null);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const openHistory = async (emp: Employee) => {
    setHistoryModalEmp(emp);
    try {
      const res = await api.get<ApiEnvelope<PageResult<AttendanceSummary>>>(`/attendance/history?employeeId=${emp.id}&page=0&size=20`);
      setEmpHistory(res.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const openMediaGallery = async (emp: Employee) => {
    setMediaModalEmp(emp);
    setMediaLoading(true);
    setEmpMedia([]);
    try {
      const res = await api.get<ApiEnvelope<MediaCaptureItem[]>>(`/employees/${emp.id}/media`);
      setEmpMedia(res.data.data || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setMediaLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Manage workforce profiles, roles, branches, shifts, and biometric enrollment."
        actions={
          <button onClick={openCreate} className="lex-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Add Employee</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {/* Face Detection & Match Accuracy Bar */}
      {accuracyLoaded && (
        <div className="lex-card mb-5 p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[#AB2CB3] dark:bg-[#AB2CB3]/20">
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-heading text-sm font-semibold">Face Detection & Match Accuracy</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Adjust YuNet face detection strictness and SFace match accuracy across enrollment and attendance checks.
                </p>
              </div>
            </div>

            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:max-w-2xl">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                  <span>Face Detection Accuracy</span>
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] text-[#651A8A] dark:bg-[#AB2CB3]/25 dark:text-fuchsia-200">
                    {Math.round(detectionThreshold * 100)}% · {accuracyLabel(detectionThreshold, 0.72, 0.90)}
                  </span>
                </div>
                <input
                  aria-label="Face Detection Accuracy"
                  type="range"
                  min={50}
                  max={95}
                  step={1}
                  disabled={!canAdjustAccuracy || savingAccuracy}
                  value={Math.round(detectionThreshold * 100)}
                  onChange={(e) => setDetectionThreshold(Number(e.target.value) / 100)}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#AB2CB3] dark:bg-white/15"
                />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>50%</span>
                  <span>75%</span>
                  <span>95%</span>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                  <span>Face Match Accuracy</span>
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] text-[#651A8A] dark:bg-[#AB2CB3]/25 dark:text-fuchsia-200">
                    {Math.round(matchThreshold * 100)}% · {accuracyLabel(matchThreshold, 0.55, 0.80)}
                  </span>
                </div>
                <input
                  aria-label="Face Match Accuracy"
                  type="range"
                  min={30}
                  max={98}
                  step={1}
                  disabled={!canAdjustAccuracy || savingAccuracy}
                  value={Math.round(matchThreshold * 100)}
                  onChange={(e) => setMatchThreshold(Number(e.target.value) / 100)}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#AB2CB3] dark:bg-white/15"
                />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>30%</span>
                  <span>65%</span>
                  <span>98%</span>
                </div>
              </div>
            </div>

            {canAdjustAccuracy && (
              <button
                type="button"
                onClick={() => void saveAccuracy()}
                disabled={
                  savingAccuracy ||
                  (Math.abs(detectionThreshold - savedThresholds.detection) < 0.001 &&
                    Math.abs(matchThreshold - savedThresholds.match) < 0.001)
                }
                className="lex-btn-primary shrink-0"
              >
                {savingAccuracy ? 'Saving...' : 'Apply Accuracy'}
              </button>
            )}
          </div>
          {mediaStats && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-purple-100/70 pt-3 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <HardDrive className="h-3.5 w-3.5 text-[#AB2CB3]" />
                <span>
                  Media Folder: <code className="rounded bg-purple-50 px-1.5 py-0.5 text-[11px] text-[#651A8A] dark:bg-white/10 dark:text-fuchsia-200">media/{mediaStats.companyFolder}</code>
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span>{mediaStats.totalImages} WebP image(s) · {formatBytes(mediaStats.totalBytes)}</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  320px WebP + SHA-256 Deduplicated
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="lex-card mb-6 grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            className="lex-input pl-9"
            placeholder="Search name, code, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void load()}
          />
        </div>
        <select className="lex-input" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select className="lex-input" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <div className="flex gap-2">
          <select className="lex-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>
          <button onClick={() => void load()} className="lex-btn-secondary shrink-0">Filter</button>
        </div>
      </div>

      {loading ? <LoadingState /> : employees.length === 0 ? (
        <EmptyState title="No employees found" description="Add employees or clear active search filters." />
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Branch / Dept</th>
                <th className="px-5 py-3">Role / CTC</th>
                <th className="px-5 py-3">Face Enrollment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {employees.map((e) => (
                <tr key={e.id}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <AuthMediaImage
                        url={e.hasPhoto ? `/employees/${e.id}/photo` : null}
                        alt={e.fullName}
                        className="h-9 w-9 shrink-0 rounded-full border border-purple-200 dark:border-white/15"
                        fallbackText={`${e.firstName?.[0] || ''}${e.lastName?.[0] || ''}`.toUpperCase()}
                      />
                      <div>
                        <div className="font-semibold">{e.fullName}</div>
                        <div className="text-xs text-slate-400">{e.employeeCode} · {e.workEmail}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <div>{e.branchName || '-'}</div>
                    <div className="text-slate-400">{e.departmentName || '-'}</div>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <div className="font-medium">{e.roleName}</div>
                    <div className="text-slate-500">
                      CTC: ₹{Number(e.annualCtcInr || 0).toLocaleString('en-IN')}/yr
                    </div>
                  </td>
                  <td className="px-5 py-4"><StatusBadge status={e.faceEnrollmentStatus} /></td>
                  <td className="px-5 py-4"><StatusBadge status={e.status} /></td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <button title="Live Face Scan / Edit" onClick={() => openEdit(e, true)} className="lex-btn-secondary py-1.5 text-xs text-[#AB2CB3]"><ScanFace className="h-3.5 w-3.5" /></button>
                      <button title="Captured Media Archive" onClick={() => void openMediaGallery(e)} className="lex-btn-secondary py-1.5 text-xs"><Images className="h-3.5 w-3.5" /></button>
                      <button title="Edit" onClick={() => openEdit(e)} className="lex-btn-secondary py-1.5 text-xs"><Pencil className="h-3.5 w-3.5" /></button>
                      <button title="Assign Shift" onClick={() => { setShiftModalEmp(e); setShiftAssign({ shiftId: shifts[0]?.id || '', effectiveFrom: new Date().toISOString().slice(0, 10), effectiveTo: '', primary: true }); }} className="lex-btn-secondary py-1.5 text-xs"><CalendarClock className="h-3.5 w-3.5" /></button>
                      <button title="Attendance History" onClick={() => void openHistory(e)} className="lex-btn-secondary py-1.5 text-xs"><History className="h-3.5 w-3.5" /></button>
                      <button title="Deactivate" onClick={() => void deactivate(e)} className="lex-btn-secondary py-1.5 text-xs text-rose-600"><UserX className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal open={formOpen} title={editing ? 'Edit Employee' : 'Add Employee'} onClose={() => setFormOpen(false)} maxWidth="max-w-2xl">
        <AlertBanner type="error" message={modalError} onClose={() => setModalError('')} />
        <form onSubmit={(e) => void handleSave(e)} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Employee Code</label>
            <input className="lex-input" required disabled={Boolean(editing)} value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} placeholder="LEX-001" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Work Email</label>
            <input type="email" className="lex-input" required disabled={Boolean(editing)} value={form.workEmail} onChange={(e) => setForm({ ...form, workEmail: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">First Name</label>
            <input className="lex-input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Last Name</label>
            <input className="lex-input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          {!editing ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold">Initial Password</label>
                <input type="password" minLength={8} className="lex-input" required value={form.initialPassword} onChange={(e) => setForm({ ...form, initialPassword: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Joining Date</label>
                <input type="date" className="lex-input" required value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
              </div>
            </>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold">Reset Password (optional, min 8 chars)</label>
              <input
                type="password"
                minLength={8}
                className="lex-input"
                value={form.initialPassword}
                onChange={(e) => setForm({ ...form, initialPassword: e.target.value })}
                placeholder="Leave blank to keep existing"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold">Branch</label>
            <select className="lex-input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              <option value="">Select Branch</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Department</label>
            <select className="lex-input" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">Select Department</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Role</label>
            <select className="lex-input" value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value })}>
              <option value="EMPLOYEE">EMPLOYEE</option>
              <option value="DEPARTMENT_MANAGER">DEPARTMENT_MANAGER</option>
              <option value="HR_MANAGER">HR_MANAGER</option>
              <option value="COMPANY_ADMIN">COMPANY_ADMIN</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Designation</label>
            <input className="lex-input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Total Annual CTC (INR)</label>
            <input
              type="number"
              min={0}
              step="1000"
              className="lex-input"
              value={form.annualCtcInr}
              onChange={(e) => setForm({ ...form, annualCtcInr: e.target.value })}
              placeholder="e.g. 480000"
            />
          </div>
          <div className="flex items-end gap-4 pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.pfApplicable}
                onChange={(e) => setForm({ ...form, pfApplicable: e.target.checked })}
                className="h-4 w-4 accent-[#AB2CB3]"
              />
              PF Applicable
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.esiApplicable}
                onChange={(e) => setForm({ ...form, esiApplicable: e.target.checked })}
                className="h-4 w-4 accent-[#AB2CB3]"
              />
              ESI Applicable
            </label>
          </div>

          {/* Employee Face Biometrics: Live Camera Scan OR Photo Upload */}
          <div className="rounded-2xl border border-dashed border-purple-200 bg-[#F8F7FA] p-4 dark:border-white/15 dark:bg-white/5 sm:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold">Employee Face Enrollment (Live Scan or Photo Upload)</span>
                {editing && <StatusBadge status={editing.faceEnrollmentStatus} />}
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs dark:border-white/15 dark:bg-[#17151D]">
                <button
                  type="button"
                  onClick={() => setBiometricMode('LIVE_CAMERA')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition ${
                    biometricMode === 'LIVE_CAMERA'
                      ? 'bg-[#AB2CB3] text-white'
                      : 'text-slate-600 hover:text-[#17151D] dark:text-slate-300'
                  }`}
                >
                  <ScanFace className="h-3.5 w-3.5" />
                  <span>Live Camera Scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBiometricMode('UPLOAD_PHOTO')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition ${
                    biometricMode === 'UPLOAD_PHOTO'
                      ? 'bg-[#AB2CB3] text-white'
                      : 'text-slate-600 hover:text-[#17151D] dark:text-slate-300'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photo</span>
                </button>
              </div>
            </div>

            {biometricMode === 'LIVE_CAMERA' && formOpen ? (
              <LiveFaceScanner
                targetDetectionPct={Math.round(detectionThreshold * 100)}
                capturedFrames={form.faceFramesB64}
                previewUrl={photoPreviewUrl}
                onFramesCaptured={handleLiveFramesCaptured}
                verifyEmployeeId={editing?.faceEnrollmentStatus === 'ENROLLED' ? editing.id : undefined}
              />
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  {photoPreviewUrl && form.facePhotoB64 ? (
                    <img
                      src={photoPreviewUrl}
                      alt="Employee face preview"
                      className="h-16 w-16 rounded-2xl border border-purple-200 object-cover dark:border-white/20"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-[#AB2CB3] dark:bg-[#AB2CB3]/20">
                      <Camera className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold">Portrait Upload</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {photoName && form.facePhotoB64
                        ? `Selected: ${photoName} (validated at ${Math.round(detectionThreshold * 100)}% detection accuracy)`
                        : 'Upload a clear front-facing portrait photo to enroll face biometrics.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="lex-btn-secondary cursor-pointer py-2 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{photoPreviewUrl && form.facePhotoB64 ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handlePhotoSelect(e)}
                    />
                  </label>
                  {photoPreviewUrl && form.facePhotoB64 && (
                    <button type="button" onClick={clearSelectedPhoto} className="lex-btn-secondary py-2 text-xs text-rose-600">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {(form.facePhotoB64 || form.faceFramesB64.length > 0) && (
              <label className="mt-3 flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={form.biometricConsentConfirmed}
                  onChange={(e) => setForm({ ...form, biometricConsentConfirmed: e.target.checked })}
                />
                Employee consent confirmed to extract and encrypt their biometric face template
              </label>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
            <input type="checkbox" checked={form.manualAttendanceAllowed} onChange={(e) => setForm({ ...form, manualAttendanceAllowed: e.target.checked })} />
            Allow non-biometric manual attendance exception requests
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setFormOpen(false)} className="lex-btn-secondary" disabled={savingEmployee}>Cancel</button>
            <button type="submit" className="lex-btn-primary" disabled={savingEmployee}>
              {savingEmployee
                ? form.facePhotoB64 || form.faceFramesB64.length > 0
                  ? 'Saving & Enrolling Face...'
                  : 'Saving...'
                : 'Save Employee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Shift Modal */}
      <Modal open={Boolean(shiftModalEmp)} title={`Assign Shift — ${shiftModalEmp?.fullName || ''}`} onClose={() => setShiftModalEmp(null)}>
        <form onSubmit={(e) => void assignShift(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Shift</label>
            <select className="lex-input" required value={shiftAssign.shiftId} onChange={(e) => setShiftAssign({ ...shiftAssign, shiftId: e.target.value })}>
              {shifts.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.startTime} - {s.endTime})</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Effective From</label>
              <input type="date" className="lex-input" required value={shiftAssign.effectiveFrom} onChange={(e) => setShiftAssign({ ...shiftAssign, effectiveFrom: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Effective To (Optional)</label>
              <input type="date" className="lex-input" value={shiftAssign.effectiveTo} onChange={(e) => setShiftAssign({ ...shiftAssign, effectiveTo: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShiftModalEmp(null)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Assign Shift</button>
          </div>
        </form>
      </Modal>

      {/* History Modal */}
      <Modal open={Boolean(historyModalEmp)} title={`Attendance History — ${historyModalEmp?.fullName || ''}`} onClose={() => setHistoryModalEmp(null)} maxWidth="max-w-2xl">
        {empHistory.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No attendance history recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-white/5">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Work Mins</th>
                  <th className="px-3 py-2">Late Mins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {empHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="px-3 py-2 font-medium">{h.attendanceDate}</td>
                    <td className="px-3 py-2"><StatusBadge status={h.status} /></td>
                    <td className="px-3 py-2">{h.totalWorkMinutes}m</td>
                    <td className="px-3 py-2">{h.lateMinutes}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
      {/* Captured Media Gallery Modal */}
      <Modal
        open={Boolean(mediaModalEmp)}
        title={`Captured Media — ${mediaModalEmp?.fullName || ''} (${mediaModalEmp?.employeeCode || ''})`}
        onClose={() => setMediaModalEmp(null)}
        maxWidth="max-w-3xl"
      >
        {mediaLoading ? (
          <LoadingState />
        ) : empMedia.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No captured WebP images stored yet for this employee.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F7FA] px-3 py-2 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
              <span>
                Employee ID: <code className="text-[11px]">{mediaModalEmp?.id}</code>
              </span>
              <span>
                {empMedia.length} capture(s) · Total {formatBytes(empMedia.reduce((acc, m) => acc + m.sizeBytes, 0))}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {empMedia.map((item) => (
                <div key={item.key} className="overflow-hidden rounded-xl border border-purple-100 bg-white dark:border-white/10 dark:bg-[#17151D]">
                  <AuthMediaImage
                    url={`/media/file?key=${encodeURIComponent(item.key)}`}
                    alt={item.fileName}
                    className="h-36 w-full"
                    fallbackText={item.format}
                  />
                  <div className="space-y-1 p-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-purple-100 px-1.5 py-0.5 font-semibold text-[#651A8A] dark:bg-[#AB2CB3]/25 dark:text-fuchsia-200">
                        {item.category}
                      </span>
                      <span className="text-slate-400">{formatBytes(item.sizeBytes)} · {item.format}</span>
                    </div>
                    <div className="truncate font-mono text-[10px] text-slate-500" title={item.key}>
                      {item.fileName}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {new Date(item.capturedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
