import React from 'react';
import { AlertCircle, CheckCircle2, Inbox, Loader2, X } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#17151D] dark:text-[#F8F7FA]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'purple',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'purple' | 'emerald' | 'amber' | 'rose' | 'indigo';
}) {
  const palette: Record<string, string> = {
    purple: 'from-[#651A8A] to-[#AB2CB3] text-white',
    emerald: 'from-emerald-600 to-teal-500 text-white',
    amber: 'from-amber-500 to-orange-500 text-white',
    rose: 'from-rose-600 to-pink-500 text-white',
    indigo: 'from-indigo-600 to-purple-600 text-white',
  };
  return (
    <div className="lex-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 font-heading text-2xl font-bold text-[#17151D] dark:text-[#F8F7FA]">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${palette[accent]} shadow-sm`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    PRESENT: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    APPROVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    ENROLLED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    PAID: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    PROCESSED: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    DRAFT: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    SYNCED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    LATE: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    HALF_DAY: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    UNDER_REVIEW: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    TRIAL: 'bg-purple-100 text-[#651A8A] dark:bg-purple-950/60 dark:text-purple-300',
    ON_LEAVE: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    ABSENT: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    REJECTED: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    SUSPENDED: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    REVOKED: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    NOT_ENROLLED: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  };
  const cls = map[s] || 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300';
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{s.replaceAll('_', ' ')}</span>;
}

export function LoadingState({ label = 'Loading data...' }: { label?: string }) {
  return (
    <div className="lex-card flex flex-col items-center justify-center py-16 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-[#AB2CB3]" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="lex-card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-[#AB2CB3] dark:bg-purple-950/60">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-heading text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

export function AlertBanner({
  type,
  message,
  onClose,
}: {
  type: 'error' | 'success';
  message: string;
  onClose?: () => void;
}) {
  if (!message) return null;
  const isErr = type === 'error';
  return (
    <div
      className={`mb-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isErr
          ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isErr ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
        <span>{message}</span>
      </div>
      {onClose && (
        <button onClick={onClose} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className={`lex-card w-full ${maxWidth} max-h-[90vh] overflow-y-auto p-6`}>
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
          <h2 className="font-heading text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
