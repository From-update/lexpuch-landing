import React, { useEffect, useState } from 'react';
import { Check, CreditCard } from 'lucide-react';
import { api, extractErrorMessage } from '../lib/api';
import type { ApiEnvelope, PageResult, PaymentRecord, SubscriptionInfo, SubscriptionPlan } from '../types';
import { AlertBanner, LoadingState, PageHeader, StatusBadge } from '../components/UiPrimitives';

export function SubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [current, setCurrent] = useState<SubscriptionInfo | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, cRes, payRes] = await Promise.all([
        api.get<ApiEnvelope<SubscriptionPlan[]>>('/subscriptions/plans'),
        api.get<ApiEnvelope<SubscriptionInfo>>('/subscriptions/current'),
        api.get<ApiEnvelope<PageResult<PaymentRecord>>>('/subscriptions/payments?page=0&size=20'),
      ]);
      setPlans(pRes.data.data);
      setCurrent(cRes.data.data);
      setPayments(payRes.data.data.items);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const choosePlan = async (planCode: string) => {
    setError('');
    setSuccess('');
    try {
      const res = await api.post<ApiEnvelope<SubscriptionInfo>>('/subscriptions', { planCode, billingCycle: 'MONTHLY' });
      const info = res.data.data;
      setSuccess(`Razorpay checkout order ${info.pendingOrderId} created. Complete Razorpay payment to activate.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div>
      <PageHeader
        title="Subscriptions & Billing"
        subtitle="INR monthly plans with active-employee capacity tracking and Razorpay webhook confirmation."
      />
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {current && (
        <div className="lex-card mb-8 flex flex-col justify-between gap-4 bg-gradient-to-r from-[#651A8A] to-[#AB2CB3] p-6 text-white sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-purple-200">Current Plan</div>
            <div className="mt-1 flex items-center gap-3">
              <h2 className="font-heading text-2xl font-bold">{current.plan.name}</h2>
              <StatusBadge status={current.status} />
            </div>
            <p className="mt-1 text-sm text-purple-100">
              Active Employees: <strong>{current.activeEmployeeCount}</strong>
              {current.plan.maxEmployees ? ` / ${current.plan.maxEmployees}` : ' (Unlimited)'}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-purple-200">Period Ends</div>
            <div className="text-sm font-semibold">
              {current.currentPeriodEnd ? new Date(current.currentPeriodEnd).toLocaleDateString() : 'Pending Payment'}
            </div>
          </div>
        </div>
      )}

      <div className="mb-8 grid gap-6 md:grid-cols-3">
        {plans.map((p) => {
          const isCurrent = current?.plan.code === p.code;
          return (
            <div key={p.id} className={`lex-card flex flex-col justify-between p-6 ${isCurrent ? 'ring-2 ring-[#AB2CB3]' : ''}`}>
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-lg font-bold">{p.name}</h3>
                  {isCurrent && <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-[#651A8A]">Current</span>}
                </div>
                <div className="mt-3 font-heading text-3xl font-bold text-[#17151D] dark:text-[#F8F7FA]">
                  {p.custom ? 'Custom' : `₹${p.monthlyPriceInr?.toLocaleString('en-IN')}`}
                  {!p.custom && <span className="text-sm font-normal text-slate-400">/month</span>}
                </div>
                <p className="mt-2 text-xs text-slate-500">{p.description}</p>
                <ul className="mt-4 space-y-2 text-xs">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#AB2CB3]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => void choosePlan(p.code)}
                disabled={p.custom}
                className={`${isCurrent ? 'lex-btn-secondary' : 'lex-btn-primary'} mt-6 w-full`}
              >
                <CreditCard className="h-4 w-4" />
                <span>{p.custom ? 'Contact LexionTech Sales' : isCurrent ? 'Renew Plan' : `Switch to ${p.name}`}</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="lex-card overflow-x-auto">
        <div className="border-b border-slate-100 px-6 py-4 dark:border-white/10">
          <h3 className="font-heading text-base font-semibold">Payment & Invoice History</h3>
        </div>
        {payments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No invoices generated yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7FA] text-xs uppercase text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Invoice</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Paid At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {payments.map((pay) => (
                <tr key={pay.id}>
                  <td className="px-6 py-3.5 font-mono text-xs">{pay.invoiceNumber}</td>
                  <td className="px-6 py-3.5 font-semibold">₹{pay.amountInr}</td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-500">{pay.providerOrderId || '-'}</td>
                  <td className="px-6 py-3.5"><StatusBadge status={pay.status} /></td>
                  <td className="px-6 py-3.5 text-xs">{pay.paidAt ? new Date(pay.paidAt).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
