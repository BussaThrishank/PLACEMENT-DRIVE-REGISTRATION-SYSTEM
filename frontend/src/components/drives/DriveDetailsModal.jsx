import { Award, Building2, Calendar, Clock, MapPin, Users } from 'lucide-react';
import ModalDialog from '../common/ModalDialog';
import {
  ApplicationStatusBadge,
  DriveStatusBadge,
  EligibilityBadge,
} from '../common/StatusBadge';
import { formatCgpa, formatDateTime, isDriveOpen } from '../../utils/formatters';

export default function DriveDetailsModal({
  drive,
  open,
  studentCgpa = null,
  showEligibility = false,
  registering = false,
  onClose,
  onRegister,
}) {
  if (!drive) return null;

  const openStatus = isDriveOpen(drive);
  const eligible =
    typeof drive.isEligible === 'boolean'
      ? drive.isEligible
      : typeof studentCgpa === 'number'
      ? studentCgpa >= drive.minimumCGPA
      : null;

  return (
    <ModalDialog
      open={open}
      title={drive.companyName}
      subtitle={drive.jobRole}
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <DriveStatusBadge isOpen={openStatus} />
          {showEligibility && eligible !== null && <EligibilityBadge eligible={eligible} />}
          {drive.hasRegistered && (
            <ApplicationStatusBadge status={drive.registrationStatus || 'Registered'} />
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {drive.registrationCount ?? 0} registered
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <Award className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium text-slate-500">Minimum CGPA</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatCgpa(drive.minimumCGPA)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium text-slate-500">Work Location</dt>
              <dd className="font-semibold text-slate-900">{drive.location}</dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium text-slate-500">Registration Deadline</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatDateTime(drive.registrationDeadline)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <dt className="text-xs font-medium text-slate-500">Placement Drive Date</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatDateTime(drive.driveDate)}
              </dd>
            </div>
          </div>
        </dl>

        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Role Overview & Instructions
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {drive.description}
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>

          {!drive.hasRegistered && onRegister && (
            <button
              type="button"
              disabled={registering}
              onClick={() => onRegister(drive)}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {registering ? 'Registering...' : 'Register for Drive'}
            </button>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
