import { useEffect, useState } from 'react';
import ModalDialog from '../common/ModalDialog';
import { toDateTimeLocalValue } from '../../utils/formatters';

const INITIAL_FORM = {
  companyName: '',
  jobRole: '',
  minimumCGPA: '',
  registrationDeadline: '',
  driveDate: '',
  location: '',
  description: '',
  status: 'open',
};

export default function DriveFormModal({
  open,
  initialDrive = null,
  reopenNotice = '',
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const isEditing = Boolean(initialDrive?._id);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (initialDrive) {
      setForm({
        companyName: initialDrive.companyName || '',
        jobRole: initialDrive.jobRole || '',
        minimumCGPA:
          initialDrive.minimumCGPA !== undefined ? String(initialDrive.minimumCGPA) : '',
        registrationDeadline: toDateTimeLocalValue(initialDrive.registrationDeadline),
        driveDate: toDateTimeLocalValue(initialDrive.driveDate),
        location: initialDrive.location || '',
        description: initialDrive.description || '',
        status: initialDrive.status === 'closed' && !reopenNotice ? 'closed' : 'open',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [open, initialDrive, reopenNotice]);

  const validate = () => {
    const nextErrors = {};
    if (!form.companyName.trim() || form.companyName.trim().length < 2) {
      nextErrors.companyName = 'Company name must be at least 2 characters.';
    }
    if (!form.jobRole.trim() || form.jobRole.trim().length < 2) {
      nextErrors.jobRole = 'Job role must be at least 2 characters.';
    }
    const cgpa = Number(form.minimumCGPA);
    if (form.minimumCGPA === '' || Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      nextErrors.minimumCGPA = 'Enter a valid CGPA between 0.00 and 10.00.';
    }
    if (!form.registrationDeadline) {
      nextErrors.registrationDeadline = 'Registration deadline is required.';
    } else if (
      form.status === 'open' &&
      reopenNotice &&
      new Date(form.registrationDeadline).getTime() < Date.now()
    ) {
      nextErrors.registrationDeadline =
        'Choose a future registration deadline to reopen this drive.';
    }
    if (!form.driveDate) {
      nextErrors.driveDate = 'Drive date is required.';
    } else if (
      form.registrationDeadline &&
      new Date(form.driveDate).getTime() < new Date(form.registrationDeadline).getTime()
    ) {
      nextErrors.driveDate = 'Drive date must be on or after the registration deadline.';
    }
    if (!form.location.trim() || form.location.trim().length < 2) {
      nextErrors.location = 'Location must be at least 2 characters.';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      companyName: form.companyName.trim(),
      jobRole: form.jobRole.trim(),
      minimumCGPA: Number(form.minimumCGPA),
      registrationDeadline: new Date(form.registrationDeadline).toISOString(),
      driveDate: new Date(form.driveDate).toISOString(),
      location: form.location.trim(),
      description: form.description.trim(),
      status: form.status,
    });
  };

  return (
    <ModalDialog
      open={open}
      title={isEditing ? 'Edit Placement Drive' : 'Create Placement Drive'}
      subtitle={
        isEditing
          ? 'Update eligibility, schedule, or registration status for this recruitment drive.'
          : 'Publish a new campus placement opportunity for eligible students.'
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {reopenNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
            {reopenNotice}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="drive-company" className="block text-sm font-semibold text-slate-800">
              Company Name <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="drive-company"
              name="companyName"
              type="text"
              required
              autoFocus
              value={form.companyName}
              onChange={handleChange}
              aria-invalid={Boolean(errors.companyName)}
              aria-describedby={errors.companyName ? 'drive-company-err' : undefined}
              placeholder="e.g., Infosys, Microsoft, TCS"
              className="field-input mt-1.5"
            />
            {errors.companyName && (
              <p id="drive-company-err" className="mt-1 text-xs font-medium text-rose-600">
                {errors.companyName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="drive-role" className="block text-sm font-semibold text-slate-800">
              Job Role <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="drive-role"
              name="jobRole"
              type="text"
              required
              value={form.jobRole}
              onChange={handleChange}
              aria-invalid={Boolean(errors.jobRole)}
              aria-describedby={errors.jobRole ? 'drive-role-err' : undefined}
              placeholder="e.g., Software Engineer"
              className="field-input mt-1.5"
            />
            {errors.jobRole && (
              <p id="drive-role-err" className="mt-1 text-xs font-medium text-rose-600">
                {errors.jobRole}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="drive-cgpa" className="block text-sm font-semibold text-slate-800">
              Minimum CGPA (0–10) <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="drive-cgpa"
              name="minimumCGPA"
              type="number"
              step="0.01"
              min="0"
              max="10"
              required
              value={form.minimumCGPA}
              onChange={handleChange}
              aria-invalid={Boolean(errors.minimumCGPA)}
              aria-describedby={errors.minimumCGPA ? 'drive-cgpa-err' : undefined}
              placeholder="e.g., 7.50"
              className="field-input mt-1.5 tabular-nums"
            />
            {errors.minimumCGPA && (
              <p id="drive-cgpa-err" className="mt-1 text-xs font-medium text-rose-600">
                {errors.minimumCGPA}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="drive-location" className="block text-sm font-semibold text-slate-800">
              Location <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="drive-location"
              name="location"
              type="text"
              required
              value={form.location}
              onChange={handleChange}
              aria-invalid={Boolean(errors.location)}
              aria-describedby={errors.location ? 'drive-location-err' : undefined}
              placeholder="e.g., Bengaluru / Hybrid"
              className="field-input mt-1.5"
            />
            {errors.location && (
              <p id="drive-location-err" className="mt-1 text-xs font-medium text-rose-600">
                {errors.location}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="drive-deadline" className="block text-sm font-semibold text-slate-800">
              Registration Deadline <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="drive-deadline"
              name="registrationDeadline"
              type="datetime-local"
              required
              value={form.registrationDeadline}
              onChange={handleChange}
              aria-invalid={Boolean(errors.registrationDeadline)}
              aria-describedby={errors.registrationDeadline ? 'drive-deadline-err' : undefined}
              className="field-input mt-1.5"
            />
            {errors.registrationDeadline && (
              <p id="drive-deadline-err" className="mt-1 text-xs font-medium text-rose-600">
                {errors.registrationDeadline}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="drive-date" className="block text-sm font-semibold text-slate-800">
              Drive Date <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id="drive-date"
              name="driveDate"
              type="datetime-local"
              required
              value={form.driveDate}
              onChange={handleChange}
              aria-invalid={Boolean(errors.driveDate)}
              aria-describedby={errors.driveDate ? 'drive-date-err' : undefined}
              className="field-input mt-1.5"
            />
            {errors.driveDate && (
              <p id="drive-date-err" className="mt-1 text-xs font-medium text-rose-600">
                {errors.driveDate}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="drive-desc" className="block text-sm font-semibold text-slate-800">
            Description & Hiring Process <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <textarea
            id="drive-desc"
            name="description"
            rows={4}
            required
            value={form.description}
            onChange={handleChange}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'drive-desc-err' : undefined}
            placeholder="Describe role responsibilities, compensation package, interview rounds, and instructions..."
            className="field-input mt-1.5 resize-y"
          />
          {errors.description && (
            <p id="drive-desc-err" className="mt-1 text-xs font-medium text-rose-600">
              {errors.description}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="drive-status" className="block text-sm font-semibold text-slate-800">
            Registration Status
          </label>
          <select
            id="drive-status"
            name="status"
            value={form.status}
            onChange={handleChange}
            className="field-input mt-1.5"
          >
            <option value="open">Open — Accepting student registrations (until deadline)</option>
            <option value="closed">Closed — Manually closed by Placement Cell</option>
          </select>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {submitting
              ? isEditing
                ? 'Saving Changes...'
                : 'Publishing Drive...'
              : isEditing
              ? 'Save Changes'
              : 'Publish Drive'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
