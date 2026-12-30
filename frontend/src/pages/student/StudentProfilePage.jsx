import { Award, Calendar, Mail, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCgpa, formatDateTime } from '../../utils/formatters';

export default function StudentProfilePage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Student Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your verified academic details and account credentials on CampusBridge.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-100 pb-6">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-brand-600 text-2xl font-extrabold text-white"
            aria-hidden="true"
          >
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-0.5 text-xs font-semibold text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Student Account
            </span>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <UserCircle2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Full Name
            </dt>
            <dd className="mt-1.5 text-base font-bold text-slate-900">{user?.name}</dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Mail className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Email Address
            </dt>
            <dd className="mt-1.5 text-base font-bold text-slate-900 break-all">
              {user?.email}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Award className="h-4 w-4 text-accent-600" aria-hidden="true" />
              Academic CGPA
            </dt>
            <dd className="mt-1.5 text-base font-bold text-slate-900 tabular-nums">
              {formatCgpa(user?.cgpa)} / 10.00
            </dd>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Assigned Role
            </dt>
            <dd className="mt-1.5 text-base font-bold capitalize text-slate-900">
              {user?.role?.replace('_', ' ')}
            </dd>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Account Created
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 tabular-nums">
              {formatDateTime(user?.createdAt)}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
