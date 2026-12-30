import { CheckCircle2, Clock, ShieldAlert, Sparkles, XCircle } from 'lucide-react';

export function DriveStatusBadge({ isOpen }) {
  return isOpen ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      Open
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      Closed
    </span>
  );
}

export function EligibilityBadge({ eligible }) {
  return eligible ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      Eligible
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
      Not Eligible
    </span>
  );
}

const APPLICATION_STATUS_CONFIG = {
  Registered: {
    classes: 'border-brand-200 bg-brand-50 text-brand-700',
    Icon: Clock,
  },
  Shortlisted: {
    classes: 'border-accent-200 bg-accent-50 text-accent-700',
    Icon: Sparkles,
  },
  Selected: {
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    Icon: CheckCircle2,
  },
  Rejected: {
    classes: 'border-rose-200 bg-rose-50 text-rose-700',
    Icon: XCircle,
  },
};

export function ApplicationStatusBadge({ status = 'Registered' }) {
  const cfg = APPLICATION_STATUS_CONFIG[status] || APPLICATION_STATUS_CONFIG.Registered;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  );
}
