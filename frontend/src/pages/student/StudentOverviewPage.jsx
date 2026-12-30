import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { getStudentOverviewApi } from '../../api/analyticsApi';
import { registerForDriveApi } from '../../api/registrationApi';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDate } from '../../utils/formatters';
import { StatCardSkeleton } from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ResumeApplyModal from '../../components/drives/ResumeApplyModal';
import {
  ApplicationStatusBadge,
  DriveStatusBadge,
  EligibilityBadge,
} from '../../components/common/StatusBadge';

export default function StudentOverviewPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applyDrive, setApplyDrive] = useState(null);
  const [registeringId, setRegisteringId] = useState(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getStudentOverviewApi();
      setOverview(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load student overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleRegister = (drive) => {
    setApplyDrive(drive);
  };

  const handleSubmitApplication = async (drive, resumeFile) => {
    setRegisteringId(drive._id);
    try {
      const res = await registerForDriveApi(drive._id, resumeFile);
      toast.success(res.message || `Registered for ${drive.companyName}!`);
      setApplyDrive(null);
      await loadOverview();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete drive registration.'));
    } finally {
      setRegisteringId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 rounded-2xl bg-slate-200 animate-pulse" />
        <StatCardSkeleton count={4} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadOverview} />;
  }

  const stats = overview?.stats || {};
  const upcomingDrives = overview?.upcomingDrives || [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-brand-800 p-6 sm:p-8 text-white shadow-elevated">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
              Student Dashboard Overview
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">
              Welcome, {stats.studentName || user?.name}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Track eligible placement opportunities, verify deadlines, and stay updated on your
              applications.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
            <Award className="h-6 w-6 text-brand-300" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                Current CGPA
              </p>
              <p className="text-xl font-extrabold text-white tabular-nums">
                {formatCgpa(stats.currentCgpa ?? user?.cgpa)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stat Cards */}
      <section aria-label="Placement summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Current CGPA</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-navy-900 tabular-nums">
            {formatCgpa(stats.currentCgpa ?? user?.cgpa)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Verified academic score</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Available Drives</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-navy-900 tabular-nums">
            {stats.totalAvailableDrives ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.openDrivesCount ?? 0} currently accepting applications
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Eligible Drives</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-emerald-700 tabular-nums">
            {stats.eligibleDrivesCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Open drives matching your CGPA</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Registered Drives</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-navy-900 tabular-nums">
            {stats.totalRegisteredDrives ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Applications submitted so far</p>
        </div>
      </section>

      {/* Upcoming Placement Drives */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Upcoming Placement Drives</h2>
            <p className="text-sm text-slate-500">
              Scheduled campus recruitment drives sorted by earliest drive date.
            </p>
          </div>
          <Link
            to="/student/drives"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            View All Drives
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5">
          {upcomingDrives.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No upcoming placement drives yet"
              description="Check back soon or browse all drives to review past opportunities."
              action={
                <Link
                  to="/student/drives"
                  className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Browse All Drives
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingDrives.map((drive) => (
                <div
                  key={drive._id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {drive.companyName}
                      </h3>
                      <span className="text-sm font-medium text-brand-700">
                        — {drive.jobRole}
                      </span>
                      <DriveStatusBadge isOpen={drive.isOpen} />
                      <EligibilityBadge eligible={drive.isEligible} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Award className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                        Min CGPA: {formatCgpa(drive.minimumCGPA)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                        {drive.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Drive: {formatDate(drive.driveDate)}
                      </span>
                      <span>Deadline: {formatDate(drive.registrationDeadline)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {drive.hasRegistered ? (
                      <ApplicationStatusBadge
                        status={drive.registrationStatus || 'Registered'}
                      />
                    ) : (
                      <button
                        type="button"
                        disabled={registeringId === drive._id}
                        onClick={() => handleRegister(drive)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                          drive.isOpen && drive.isEligible
                            ? 'bg-brand-600 text-white hover:bg-brand-700'
                            : 'border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        {registeringId === drive._id ? 'Registering...' : 'Register'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <ResumeApplyModal
        drive={applyDrive}
        open={Boolean(applyDrive)}
        studentCgpa={user?.cgpa}
        submitting={Boolean(applyDrive && registeringId === applyDrive._id)}
        onClose={() => setApplyDrive(null)}
        onSubmit={handleSubmitApplication}
      />
    </div>
  );
}
