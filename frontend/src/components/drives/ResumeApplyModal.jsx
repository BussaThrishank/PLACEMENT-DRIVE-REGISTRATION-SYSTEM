import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Upload, X } from 'lucide-react';
import ModalDialog from '../common/ModalDialog';
import { formatCgpa, formatDate, isDriveOpen } from '../../utils/formatters';

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

const formatBytes = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default function ResumeApplyModal({
  drive,
  open,
  studentCgpa = null,
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const fileInputId = useId();

  useEffect(() => {
    if (open) {
      setFile(null);
      setError('');
      if (inputRef.current) inputRef.current.value = '';
    }
  }, [open, drive?._id]);

  if (!drive) return null;

  const openStatus = isDriveOpen(drive);
  const isEligible =
    typeof studentCgpa === 'number' ? studentCgpa >= drive.minimumCGPA : true;

  const validateAndSetFile = (selected) => {
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }

    const isPdfMime =
      selected.type === 'application/pdf' || selected.type === '';
    const isPdfExt = selected.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime || !isPdfExt) {
      setFile(null);
      setError('Only PDF (.pdf) resume files are allowed.');
      return;
    }

    if (selected.size === 0) {
      setFile(null);
      setError('Selected file appears empty. Please choose a valid PDF.');
      return;
    }

    if (selected.size > MAX_FILE_BYTES) {
      setFile(null);
      setError('Resume file size must be 2 MB or smaller.');
      return;
    }

    setFile(selected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please upload your PDF resume before submitting.');
      inputRef.current?.focus();
      return;
    }
    onSubmit(drive, file);
  };

  return (
    <ModalDialog
      open={open}
      title={`Apply to ${drive.companyName}`}
      subtitle={`${drive.jobRole} · Min CGPA ${formatCgpa(drive.minimumCGPA)} · Deadline ${formatDate(
        drive.registrationDeadline
      )}`}
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {!openStatus && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              This drive is currently marked <strong>Closed</strong>. Submitting will verify
              status directly with the server.
            </span>
          </div>
        )}

        {!isEligible && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>
              Your CGPA ({formatCgpa(studentCgpa)}) is below the minimum requirement (
              {formatCgpa(drive.minimumCGPA)}). Submitting will verify eligibility with the
              backend.
            </span>
          </div>
        )}

        <div>
          <label
            htmlFor={fileInputId}
            className="block text-sm font-semibold text-slate-800"
          >
            Upload Resume (PDF, max 2 MB){' '}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </label>
          <p className="mt-0.5 text-xs text-slate-500">
            Your resume will be attached to this application for Placement Cell review.
          </p>

          <div className="mt-2.5">
            <input
              ref={inputRef}
              id={fileInputId}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => validateAndSetFile(e.target.files?.[0] || null)}
              className="visually-hidden"
            />

            {!file ? (
              <label
                htmlFor={fileInputId}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-3 text-sm font-semibold text-slate-800">
                  Click to choose your PDF resume
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  PDF format only · Maximum 2 MB
                </span>
              </label>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {formatBytes(file.size)} · PDF Ready
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    if (inputRef.current) inputRef.current.value = '';
                  }}
                  aria-label="Remove selected resume"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-rose-600"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}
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
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Uploading & Applying...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
