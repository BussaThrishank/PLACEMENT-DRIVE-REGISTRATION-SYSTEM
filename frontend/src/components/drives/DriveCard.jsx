import {
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
} from 'lucide-react';
import { formatCgpa, formatDate, isDriveOpen } from '../../utils/formatters';
import {
  ApplicationStatusBadge,
  DriveStatusBadge,
  EligibilityBadge,
} from '../common/StatusBadge';

export default function DriveCard({
  drive,
  studentCgpa = null,
  showEligibility = false,
  registering = false,
  onViewDetails,
  onRegister,
}) {
  const open = isDriveOpen(drive);
  const eligible =
    typeof drive.isEligible === 'boolean'
      ? drive.isEligible
      : typeof studentCgpa === 'number'
      ? studentCgpa >= drive.minimumCGPA
      : null;

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition-all hover:border-brand-200 hover:shadow-elevated">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-brand-700 text-white font-bold text-base shadow-sm"
              aria-hidden="true"
            >
              {drive.companyName?.charAt(0)?.toUpperCase() || <Building2 className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900">
                {drive.companyName}
              </h2>
              <p className="truncate text-sm font-medium text-brand-700">{drive.jobRole}</p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <DriveStatusBadge isOpen={open} />
            {showEligibility && eligible !== null && (
              <EligibilityBadge eligible={eligible} />
            )}
          </div>
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {drive.description}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Award className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
            <div>
              <dt className="text-slate-500">Min CGPA</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatCgpa(drive.minimumCGPA)}
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-700">
            <MapPin className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-slate-500">Location</dt>
              <dd className="truncate font-semibold text-slate-900">{drive.location}</dd>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-700">
            <Clock className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <dt className="text-slate-500">Deadline</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatDate(drive.registrationDeadline)}
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-700">
            <Calendar className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <dt className="text-slate-500">Drive Date</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatDate(drive.driveDate)}
              </dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
          <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>{drive.registrationCount ?? 0} applicants</span>
        </div>

        <div className="flex items-center gap-2">
          {onViewDetails && (
            <button
              type="button"
              onClick={() => onViewDetails(drive)}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Details
            </button>
          )}

          {drive.hasRegistered ? (
            <div className="inline-flex items-center gap-1.5">
              <ApplicationStatusBadge status={drive.registrationStatus || 'Registered'} />
            </div>
          ) : (
            onRegister && (
              <button
                type="button"
                disabled={registering}
                onClick={() => onRegister(drive)}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                  open && (eligible === null || eligible)
                    ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
                    : 'border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {registering ? 'Registering...' : 'Register'}
              </button>
            )
          )}
        </div>
      </div>
    </article>
  );
}
