import React, { useEffect, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { ApiEnvelope, AuditLogItem, Company, NotificationItem, PageResult } from '../types';
import { AlertBanner, EmptyState, LoadingState, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<ApiEnvelope<PageResult<NotificationItem>>>('/notifications?page=0&size=40');
      setItems(res.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Notifications" subtitle="Attendance exception alerts, leave updates, and system notices." />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      {loading ? <LoadingState /> : items.length === 0 ? (
        <EmptyState title="All caught up" description="You have no notifications right now." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className={`lex-card flex items-start justify-between gap-4 p-4 ${!n.read ? 'border-l-4 border-l-[#AB2CB3]' : 'opacity-80'}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-[#651A8A]">{n.category}</span>
                  <span className="text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <h4 className="mt-1 font-heading text-sm font-semibold">{n.title}</h4>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
              </div>
              {!n.read && (
                <button onClick={() => void markRead(n.id)} className="lex-btn-secondary shrink-0 py-1.5 text-xs">
                  <CheckCheck className="h-3.5 w-3.5" /> Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { darkMode, toggleDarkMode } = useAuth();
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<ApiEnvelope<Company>>('/settings');
        setCompany(res.data.data);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setError('');
    setSuccess('');
    try {
      await api.put('/settings', {
        name: company.name,
        legalName: company.legalName,
        industry: company.industry,
        email: company.email,
        phone: company.phone,
        website: company.website,
        address: company.address,
        timezone: company.timezone,
        geofenceEnabled: company.geofenceEnabled,
        allowGeofenceException: company.allowGeofenceException,
        requireFaceLiveness: company.requireFaceLiveness,
        faceMatchThreshold: company.faceMatchThreshold,
        faceDetectionThreshold: company.faceDetectionThreshold,
        biometricRetentionDays: company.biometricRetentionDays,
      });
      setSuccess('Company & biometric policies saved.');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Company & Biometric Settings" subtitle="Configure tenant timezone, geofencing policy, face thresholds, and privacy retention." />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {company && (
        <form onSubmit={(e) => void save(e)} className="lex-card grid gap-5 p-6 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Company Name</label>
            <input className="lex-input" value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Display Timezone</label>
            <input className="lex-input" value={company.timezone} onChange={(e) => setCompany({ ...company, timezone: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Contact Email</label>
            <input type="email" className="lex-input" value={company.email} onChange={(e) => setCompany({ ...company, email: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold">
              <span>Face Detection Accuracy</span>
              <span className="text-[#AB2CB3]">{Math.round((company.faceDetectionThreshold ?? 0.85) * 100)}%</span>
            </label>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.01}
              className="mt-2 w-full accent-[#AB2CB3]"
              value={company.faceDetectionThreshold ?? 0.85}
              onChange={(e) => setCompany({ ...company, faceDetectionThreshold: Number(e.target.value) })}
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>50% (Lenient)</span>
              <span>85% (Recommended)</span>
              <span>95% (Strict)</span>
            </div>
          </div>
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold">
              <span>Face Match Threshold</span>
              <span className="text-[#AB2CB3]">{Math.round(company.faceMatchThreshold * 100)}%</span>
            </label>
            <input
              type="range"
              min={0.3}
              max={0.98}
              step={0.01}
              className="mt-2 w-full accent-[#AB2CB3]"
              value={company.faceMatchThreshold}
              onChange={(e) => setCompany({ ...company, faceMatchThreshold: Number(e.target.value) })}
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>30% (Lenient)</span>
              <span>65% (Balanced)</span>
              <span>98% (Strict)</span>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Biometric Retention (Days)</label>
            <input type="number" min={7} max={3650} className="lex-input" value={company.biometricRetentionDays} onChange={(e) => setCompany({ ...company, biometricRetentionDays: Number(e.target.value) })} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-white/10">
            <span className="text-xs font-semibold">Dashboard Theme</span>
            <button type="button" onClick={toggleDarkMode} className="lex-btn-secondary py-1.5 text-xs">
              {darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={company.geofenceEnabled} onChange={(e) => setCompany({ ...company, geofenceEnabled: e.target.checked })} /> Enable office geofence validation
          </label>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input type="checkbox" checked={company.allowGeofenceException} onChange={(e) => setCompany({ ...company, allowGeofenceException: e.target.checked })} /> Allow out-of-radius exception workflow
          </label>
          <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
            <input type="checkbox" checked={company.requireFaceLiveness} onChange={(e) => setCompany({ ...company, requireFaceLiveness: e.target.checked })} /> Require liveness verification during face enrollment and punching
          </label>
          <div className="flex justify-end sm:col-span-2">
            <button type="submit" className="lex-btn-primary">Save Settings</button>
          </div>
        </form>
      )}
    </div>
  );
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<ApiEnvelope<PageResult<AuditLogItem>>>('/audit-logs?page=0&size=50');
        setLogs(res.data.data.items);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle="Immutable security, attendance correction, biometric consent, and billing audit trail." />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      {loading ? <LoadingState /> : logs.length === 0 ? (
        <EmptyState title="No audit logs" description="System actions will be logged here." />
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F7FA] uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Timestamp (UTC)</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Entity</th>
                <th className="px-5 py-3">Actor Role</th>
                <th className="px-5 py-3">Reason / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-5 py-3.5 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={l.action} /></td>
                  <td className="px-5 py-3.5 font-mono">{l.entityType}</td>
                  <td className="px-5 py-3.5">{l.actorRole || 'SYSTEM'}</td>
                  <td className="px-5 py-3.5 text-slate-500">{l.reason || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
