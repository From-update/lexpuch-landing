import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Power, Shield, Square } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, Company, PageCatalogItem, PageResult } from '../types';
import { AlertBanner, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/UiPrimitives';

const DEFAULT_CORE_PAGES = [
  'overview',
  'branches',
  'departments',
  'employees',
  'attendance',
  'shifts',
  'leaves',
  'geofences',
  'notifications',
  'settings',
];

export function CompaniesPage() {
  const [items, setItems] = useState<Company[]>([]);
  const [catalog, setCatalog] = useState<PageCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [accessCompany, setAccessCompany] = useState<Company | null>(null);
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [savingAccess, setSavingAccess] = useState(false);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    industry: '',
    email: '',
    phone: '',
    timezone: 'Asia/Kolkata',
    adminFullName: '',
    adminEmail: '',
    adminPassword: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [compRes, catRes] = await Promise.all([
        api.get<ApiEnvelope<PageResult<Company>>>('/companies?page=0&size=50'),
        api.get<ApiEnvelope<PageCatalogItem[]>>('/companies/pages-catalog').catch(() => null),
      ]);
      setItems(compRes.data.data.items);
      if (catRes?.data?.data) {
        setCatalog(catRes.data.data);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/companies', form);
      setSuccess(`Company "${form.name}" onboarded with initial admin account.`);
      setModalOpen(false);
      setForm({
        name: '', slug: '', industry: '', email: '', phone: '',
        timezone: 'Asia/Kolkata', adminFullName: '', adminEmail: '', adminPassword: '',
      });
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const toggleStatus = async (c: Company) => {
    const next = c.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await api.patch(`/companies/${c.id}/status`, { status: next });
      setSuccess(`${c.name} marked ${next}.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const openPageAccess = (c: Company) => {
    setAccessCompany(c);
    const current = c.enabledPages && c.enabledPages.length > 0
      ? c.enabledPages
      : catalog.map((item) => item.key);
    setSelectedPages(current);
  };

  const togglePageKey = (key: string) => {
    setSelectedPages((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSavePageAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCompany) return;
    if (selectedPages.length === 0) {
      setError('Select at least one enabled page for the company.');
      return;
    }
    setSavingAccess(true);
    setError('');
    try {
      await api.put(`/companies/${accessCompany.id}/page-access`, {
        enabledPages: selectedPages,
      });
      setSuccess(`Updated page access for ${accessCompany.name} (${selectedPages.length} modules enabled).`);
      setAccessCompany(null);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingAccess(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Tenant Companies"
        subtitle="Onboard businesses, manage active subscriptions, and control account access."
        actions={
          <button onClick={() => setModalOpen(true)} className="lex-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Onboard Company</span>
          </button>
        }
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No companies onboarded" description="Click Onboard Company to provision your first tenant organization." />
      ) : (
        <div className="lex-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Company</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Timezone</th>
                <th className="px-6 py-3">Employees</th>
                <th className="px-6 py-3">Page Access</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {items.map((c) => {
                const enabledCount = c.enabledPages?.length ?? catalog.length ?? 14;
                const totalCount = catalog.length || 14;
                return (
                <tr key={c.id}>
                  <td className="px-6 py-4">
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-xs text-slate-400">/{c.slug}</div>
                  </td>
                  <td className="px-6 py-4">{c.email}</td>
                  <td className="px-6 py-4">{c.timezone}</td>
                  <td className="px-6 py-4 font-semibold">{c.activeEmployees}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-[#651A8A] dark:bg-purple-950/60 dark:text-purple-200">
                      <Shield className="h-3 w-3" />
                      {enabledCount} / {totalCount} pages
                    </span>
                  </td>
                  <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => openPageAccess(c)}
                        className="lex-btn-secondary py-1.5 text-xs text-[#AB2CB3]"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        <span>Page Access</span>
                      </button>
                      <button onClick={() => void toggleStatus(c)} className="lex-btn-secondary py-1.5 text-xs">
                        <Power className="h-3.5 w-3.5" />
                        <span>{c.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Onboard New Company" onClose={() => setModalOpen(false)}>
        <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Company Name</label>
            <input className="lex-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Slug (lowercase)</label>
            <input className="lex-input" required pattern="^[a-z0-9-]+$" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="acme-corp" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Company Email</label>
            <input type="email" className="lex-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Timezone</label>
            <input className="lex-input" required value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Admin Full Name</label>
            <input className="lex-input" required value={form.adminFullName} onChange={(e) => setForm({ ...form, adminFullName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Admin Login Email</label>
            <input type="email" className="lex-input" required value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Initial Admin Password (min 8 chars)</label>
            <input type="password" minLength={8} className="lex-input" required value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setModalOpen(false)} className="lex-btn-secondary">Cancel</button>
            <button type="submit" className="lex-btn-primary">Create Company</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(accessCompany)}
        title={`Page Access Control — ${accessCompany?.name ?? ''}`}
        onClose={() => setAccessCompany(null)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={(e) => void handleSavePageAccess(e)}>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Enable or restrict admin portal pages and corresponding backend APIs for this company. Changes apply immediately on the tenant's next request.
          </p>

          <div className="mb-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedPages(catalog.map((c) => c.key))}
              className="lex-btn-secondary py-1.5 text-xs"
            >
              Enable All ({catalog.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedPages(DEFAULT_CORE_PAGES)}
              className="lex-btn-secondary py-1.5 text-xs"
            >
              Core Attendance Only
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {catalog.map((page) => {
              const checked = selectedPages.includes(page.key);
              return (
                <button
                  key={page.key}
                  type="button"
                  onClick={() => togglePageKey(page.key)}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    checked
                      ? 'border-[#AB2CB3] bg-purple-50/70 dark:border-[#D946EF]/60 dark:bg-purple-950/30'
                      : 'border-slate-200 bg-white opacity-70 hover:opacity-100 dark:border-white/10 dark:bg-[#17151D]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#AB2CB3]" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <div className="text-sm font-semibold">{page.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{page.description}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <span className="text-xs font-medium text-slate-500">
              {selectedPages.length} of {catalog.length} pages enabled
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAccessCompany(null)} className="lex-btn-secondary">Cancel</button>
              <button type="submit" disabled={savingAccess} className="lex-btn-primary">
                {savingAccess ? 'Saving...' : 'Save Page Access'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
