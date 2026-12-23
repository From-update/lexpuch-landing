import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  MapPin,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  WifiOff,
} from 'lucide-react';

const WAITLIST_ENDPOINT = import.meta.env.VITE_WAITLIST_ENDPOINT?.trim() || '';
const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL?.trim() || '';
const ADMIN_APP_URL = import.meta.env.VITE_ADMIN_APP_URL?.trim() || '';

const FEATURES = [
  {
    icon: ScanFace,
    title: 'Face Verification & Liveness',
    description:
      'Front-camera matching with multi-frame active liveness checks and foreground face focus to prevent proxy punches.',
  },
  {
    icon: MapPin,
    title: 'GPS Geofencing',
    description:
      'Define office radius zones per branch with automatic distance checks and approval workflows for outside-radius exceptions.',
  },
  {
    icon: Clock,
    title: 'Shifts, Breaks & Overtime',
    description:
      'Immutable check-in/out event ledger supporting overnight shifts, grace periods, late marks, and branch-specific schedules.',
  },
  {
    icon: Wallet,
    title: 'Payroll Ready (CTC, PF & ESI)',
    description:
      'Attendance- and paid-leave-prorated payroll calculations with configurable EPF/ESIC statutory rules and Excel register exports.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant SaaS Security',
    description:
      'Strict tenant isolation across 5 role tiers, per-company module access controls, AES-256-GCM biometric encryption, and audit logs.',
  },
  {
    icon: WifiOff,
    title: 'Offline Mobile Sync',
    description:
      'Encrypted local punch queue on Android & iOS captures punches with original timestamps and syncs securely once back online.',
  },
] as const;

const STEPS = [
  {
    step: '01',
    icon: Smartphone,
    title: 'Enroll Your Team',
    description: 'Admins onboard branches, shifts, and employees with live webcam scan or mobile face enrollment.',
  },
  {
    step: '02',
    icon: ScanFace,
    title: 'Verify & Punch In',
    description: 'Employees punch from their smartphone with instant liveness verification and GPS geofence checks.',
  },
  {
    step: '03',
    icon: CalendarClock,
    title: 'Approve & Export Payroll',
    description: 'Manage leaves, review exceptions, and export attendance or PF/ESI salary registers in one click.',
  },
] as const;

const PLANS = [
  {
    name: 'Starter',
    price: '₹999',
    unit: '/ month',
    subtitle: 'Up to 25 active employees · ₹40 / active employee',
    highlighted: false,
    features: [
      'Face Verification & Liveness',
      'GPS Geofencing',
      'Mobile App (iOS & Android)',
      'Shift & Leave Management',
      'Excel / PDF Reports',
      'Offline Punch Queue',
    ],
  },
  {
    name: 'Business',
    price: '₹1,999',
    unit: '/ month',
    subtitle: 'Up to 75 active employees · ₹30 / active employee',
    highlighted: true,
    features: [
      'Everything in Starter',
      'Multi-Branch Geofences',
      'Overnight & Rotating Shifts',
      'Department Analytics',
      'Priority Audit Logs',
      'Custom Leave Policies',
    ],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    unit: '',
    subtitle: 'Unlimited active employees & dedicated SLA',
    highlighted: false,
    features: [
      'Everything in Business',
      'Unlimited Active Employees',
      'Custom Commercial Face SDK',
      'Dedicated Storage & Compliance SLA',
      'Custom Integrations',
    ],
  },
] as const;

type SubmitState = 'idle' | 'submitting' | 'sent' | 'local' | 'error';

export function App() {
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [feedback, setFeedback] = useState('');

  const handleWaitlistSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCompany = company.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setSubmitState('error');
      setFeedback('Please enter a valid work email address.');
      return;
    }

    setSubmitState('submitting');
    setFeedback('');

    if (WAITLIST_ENDPOINT) {
      try {
        const res = await fetch(WAITLIST_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            email: trimmedEmail,
            company: trimmedCompany,
            source: 'lexpunch.lexiontech.in',
            submittedAt: new Date().toISOString(),
          }),
        });
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }
        setSubmitState('sent');
        setFeedback(`Thanks! We registered ${trimmedEmail} for LexPunch early access.`);
        setEmail('');
        setCompany('');
      } catch {
        setSubmitState('error');
        setFeedback(
          CONTACT_EMAIL
            ? `Could not send automatically. Please email ${CONTACT_EMAIL} directly.`
            : 'Could not reach the signup endpoint right now. Please try again shortly.'
        );
      }
      return;
    }

    try {
      const existingRaw = localStorage.getItem('lexpunch_early_access_preview');
      const existing: Array<{ email: string; company: string; submittedAt: string }> = existingRaw
        ? JSON.parse(existingRaw)
        : [];
      const next = [
        ...existing.filter((item) => item.email !== trimmedEmail),
        { email: trimmedEmail, company: trimmedCompany, submittedAt: new Date().toISOString() },
      ];
      localStorage.setItem('lexpunch_early_access_preview', JSON.stringify(next));
    } catch {
      // Ignore storage quota/privacy restrictions
    }

    setSubmitState('local');
    setFeedback(
      `Saved ${trimmedEmail} on this browser preview. Connect VITE_WAITLIST_ENDPOINT in Vercel to collect live signups.`
    );
    setEmail('');
    setCompany('');
  };

  const contactMailto = CONTACT_EMAIL
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('LexPunch Early Access Inquiry')}`
    : '';

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0E0A16] text-[#F8F7FA]">
      {/* Ambient glows & subtle grid */}
      <div className="pointer-events-none fixed inset-0 bg-grid opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none fixed -top-40 left-1/2 h-[540px] w-[820px] -translate-x-1/2 rounded-full bg-[#AB2CB3]/20 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed bottom-0 right-[-120px] h-[420px] w-[420px] rounded-full bg-[#651A8A]/25 blur-[120px]"
        aria-hidden="true"
      />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0E0A16]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="#top" className="flex items-center gap-3 focus:outline-none">
            <img
              src="/lexpunch-logo.png"
              alt="LexPunch"
              className="h-10 w-10 rounded-xl object-cover shadow-md shadow-purple-950/60 ring-1 ring-white/15"
            />
            <div>
              <div className="font-heading text-lg font-bold leading-tight tracking-tight text-white">
                Lex<span className="text-[#D946EF]">Punch</span>
              </div>
              <div className="text-[11px] font-medium text-[#B8B0C8]">by LexionTech Solution</div>
            </div>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#B8B0C8] md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-white">
              How It Works
            </a>
            <a href="#plans" className="transition hover:text-white">
              Launch Plans
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {ADMIN_APP_URL && (
              <a
                href={ADMIN_APP_URL}
                className="hidden rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-white/10 sm:inline-flex"
              >
                Admin Sign In
              </a>
            )}
            <a
              href="#early-access"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#651A8A] via-[#AB2CB3] to-[#D946EF] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-950/40 transition hover:opacity-95 sm:text-sm"
            >
              Get Early Access
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D946EF]/35 bg-[#AB2CB3]/10 px-3.5 py-1.5 text-xs font-medium text-[#F5D0FE]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D946EF] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D946EF]" />
                </span>
                Launching Soon · Early Access Open
              </div>

              <h1 className="mt-6 font-heading text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Smart Attendance.
                <span className="mt-1 block bg-gradient-to-r from-[#E879F9] via-[#D946EF] to-[#A855F7] bg-clip-text text-transparent">
                  Verified Presence.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#B8B0C8] sm:text-lg">
                LexPunch brings AI face verification, active liveness checks, GPS geofencing, shifts,
                leaves, and PF/ESI payroll together in one multi-tenant workforce platform — crafted by{' '}
                <span className="font-medium text-white">LexionTech Solution</span>.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#early-access"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#651A8A] via-[#AB2CB3] to-[#D946EF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-900/40 transition hover:opacity-95"
                >
                  Notify Me at Launch
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.08]"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[#B8B0C8]">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-[#D946EF]" />
                  Android &amp; iOS Ready
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-[#D946EF]" />
                  Multi-Tenant SaaS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-[#D946EF]" />
                  AES-256-GCM Encrypted
                </span>
              </div>
            </div>

            {/* Right visual: Animated biometric scan preview */}
            <div className="lg:col-span-5">
              <div className="float-slow relative mx-auto max-w-sm">
                <div
                  className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-[#651A8A]/40 via-[#AB2CB3]/25 to-[#D946EF]/35 blur-2xl"
                  aria-hidden="true"
                />

                <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#17151D]/90 p-6 shadow-2xl backdrop-blur-xl">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#B8B0C8]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#D946EF]" />
                      Product Preview
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                      Ready
                    </span>
                  </div>

                  {/* Scanner viewport */}
                  <div className="relative mx-auto mt-6 flex h-56 w-56 items-center justify-center overflow-hidden rounded-3xl border border-[#D946EF]/30 bg-gradient-to-b from-[#261635] to-[#130D1C]">
                    {/* Corner brackets */}
                    <span className="absolute left-3.5 top-3.5 h-6 w-6 rounded-tl-lg border-l-2 border-t-2 border-[#E879F9]" />
                    <span className="absolute right-3.5 top-3.5 h-6 w-6 rounded-tr-lg border-r-2 border-t-2 border-[#E879F9]" />
                    <span className="absolute bottom-3.5 left-3.5 h-6 w-6 rounded-bl-lg border-b-2 border-l-2 border-[#E879F9]" />
                    <span className="absolute bottom-3.5 right-3.5 h-6 w-6 rounded-br-lg border-b-2 border-r-2 border-[#E879F9]" />

                    <img
                      src="/lexpunch-logo.png"
                      alt="LexPunch biometric face scan mark"
                      className="h-32 w-32 rounded-3xl object-cover shadow-2xl shadow-fuchsia-900/50"
                    />

                    {/* Sweeping scan beam */}
                    <div
                      className="scan-beam pointer-events-none absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-[#F0ABFC] to-transparent shadow-[0_0_18px_4px_rgba(217,70,239,0.75)]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-6 space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 text-[#E5E0EE]">
                        <ScanFace className="h-4 w-4 text-[#D946EF]" />
                        Active Liveness Check
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Multi-Frame
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 text-[#E5E0EE]">
                        <MapPin className="h-4 w-4 text-[#D946EF]" />
                        GPS Geofence
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Branch Verified
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 text-[#E5E0EE]">
                        <ShieldCheck className="h-4 w-4 text-[#D946EF]" />
                        Biometric Templates
                      </span>
                      <span className="font-medium text-[#F5D0FE]">AES-256-GCM</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D946EF]">
              Platform Capabilities
            </p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Everything modern teams need for verified attendance
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#B8B0C8] sm:text-base">
              Built from the ground up for accuracy, privacy, and multi-branch control across web and
              mobile.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-[#D946EF]/40 hover:bg-white/[0.05]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#651A8A]/70 to-[#AB2CB3]/60 text-[#F5D0FE] ring-1 ring-white/10 transition group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-heading text-base font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B8B0C8]">{description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-white/10 bg-white/[0.02] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D946EF]">
                Simple Workflow
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Go live in three steps
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map(({ step, icon: Icon, title, description }) => (
                <div
                  key={step}
                  className="relative rounded-2xl border border-white/10 bg-[#17151D]/80 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-2xl font-bold text-[#D946EF]/60">{step}</span>
                    <Icon className="h-5 w-5 text-[#F5D0FE]" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B8B0C8]">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Launch Plans */}
        <section id="plans" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D946EF]">
              Launch Pricing Preview
            </p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Built to scale from pilot teams to enterprises
            </h2>
            <p className="mt-4 text-sm text-[#B8B0C8] sm:text-base">
              Transparent INR plans launching with LexPunch v1.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-3xl border p-7 ${
                  plan.highlighted
                    ? 'border-[#D946EF]/60 bg-gradient-to-b from-[#2A133B]/90 to-[#17151D]/95 shadow-xl shadow-purple-950/50'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-[#AB2CB3] to-[#D946EF] px-3 py-0.5 text-[11px] font-semibold text-white">
                    Popular
                  </span>
                )}
                <h3 className="font-heading text-lg font-bold text-white">{plan.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-heading text-4xl font-bold text-white">{plan.price}</span>
                  {plan.unit && <span className="text-sm text-[#B8B0C8]">{plan.unit}</span>}
                </div>
                <p className="mt-2 text-xs text-[#B8B0C8]">{plan.subtitle}</p>

                <ul className="mt-6 flex-1 space-y-3 text-sm text-[#E5E0EE]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D946EF]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <a
                  href="#early-access"
                  className={`mt-7 inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    plan.highlighted
                      ? 'bg-gradient-to-r from-[#651A8A] via-[#AB2CB3] to-[#D946EF] text-white hover:opacity-95'
                      : 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  Request Early Access
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Early Access Form */}
        <section id="early-access" className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#D946EF]/35 bg-gradient-to-br from-[#271236] via-[#17151D] to-[#1D1029] p-8 shadow-2xl sm:p-12">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#D946EF]/20 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative mx-auto max-w-xl text-center">
              <h2 className="font-heading text-2xl font-bold text-white sm:text-3xl">
                Be first to launch with LexPunch
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#B8B0C8] sm:text-base">
                Leave your work email to receive early access updates and onboarding priority from
                LexionTech Solution.
              </p>

              <form onSubmit={handleWaitlistSubmit} className="mt-8 space-y-3 text-left" noValidate>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="waitlist-email" className="sr-only">
                      Work Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#B8B0C8]" />
                      <input
                        id="waitlist-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full rounded-xl border border-white/15 bg-[#0E0A16]/80 py-3 pl-10 pr-4 text-sm text-white placeholder-[#8A809C] outline-none transition focus:border-[#D946EF] focus:ring-2 focus:ring-[#D946EF]/25"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="waitlist-company" className="sr-only">
                      Company Name (Optional)
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#B8B0C8]" />
                      <input
                        id="waitlist-company"
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Company name (optional)"
                        className="w-full rounded-xl border border-white/15 bg-[#0E0A16]/80 py-3 pl-10 pr-4 text-sm text-white placeholder-[#8A809C] outline-none transition focus:border-[#D946EF] focus:ring-2 focus:ring-[#D946EF]/25"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitState === 'submitting'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#651A8A] via-[#AB2CB3] to-[#D946EF] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-950/50 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitState === 'submitting' ? 'Submitting...' : 'Notify Me When Live'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {feedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`mt-4 rounded-xl border px-4 py-2.5 text-xs sm:text-sm ${
                    submitState === 'error'
                      ? 'border-red-400/30 bg-red-500/10 text-red-200'
                      : submitState === 'sent'
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-[#D946EF]/30 bg-[#AB2CB3]/15 text-[#F5D0FE]'
                  }`}
                >
                  {feedback}
                </p>
              )}

              {contactMailto && (
                <p className="mt-4 text-xs text-[#B8B0C8]">
                  Prefer email? Reach us at{' '}
                  <a href={contactMailto} className="font-medium text-[#E879F9] hover:underline">
                    {CONTACT_EMAIL}
                  </a>
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0B0812]/90">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-center text-xs text-[#B8B0C8] sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-3">
            <img
              src="/lexpunch-logo.png"
              alt="LexPunch"
              className="h-8 w-8 rounded-lg object-cover ring-1 ring-white/15"
            />
            <div>
              <div className="font-heading text-sm font-semibold text-white">LexPunch</div>
              <div>Smart Attendance. Verified Presence.</div>
            </div>
          </div>

          <div className="space-y-1 sm:text-right">
            <div>© {new Date().getFullYear()} LexionTech Solution. All rights reserved.</div>
            <div className="text-[#8A809C]">lexpunch.lexiontech.in</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
