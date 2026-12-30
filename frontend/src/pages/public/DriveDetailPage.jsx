import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import ErrorState from '../../components/common/ErrorState';
import ResumeApplyModal from '../../components/drives/ResumeApplyModal';
import {
  ApplicationStatusBadge,
  DriveStatusBadge,
  EligibilityBadge,
} from '../../components/common/StatusBadge';
import { getDriveByIdApi } from '../../api/driveApi';
import { registerForDriveApi } from '../../api/registrationApi';
import { getApiErrorMessage } from '../../api/client';
import { formatCgpa, formatDateTime, isDriveOpen } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function DriveDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isStudent, isOfficer } = useAuth();
  const { toast } = useToast();

  const [drive, setDrive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [registering, setRegistering] = useState(false);

  const loadDrive = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getDriveByIdApi(id);
      setDrive(response.data.drive);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load placement drive details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDrive();
  }, [loadDrive]);

  const handleRegister = () => {
    if (!isAuthenticated) {
      toast.info('Please log in as a student to register for this drive.');
      navigate('/login', { state: { from: `/drives/${id}` } });
      return;
    }
    setApplyModalOpen(true);
  };

  const handleSubmitApplication = async (targetDrive, resumeFile) => {
    setRegistering(true);
    try {
      const res = await registerForDriveApi(targetDrive._id, resumeFile);
      toast.success(res.message || 'Successfully registered for this drive!');
      setApplyModalOpen(false);
      await loadDrive();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed.'));
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main id="main-content" className="flex-1 py-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            to="/drives"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Explore Drives
          </Link>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card animate-pulse space-y-4">
              <div className="h-7 w-56 rounded bg-slate-200" />
              <div className="h-5 w-40 rounded bg-slate-100" />
              <div className="h-32 w-full rounded bg-slate-100" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadDrive} />
          ) : drive ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-6">
                <div className="flex items-start gap-4">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-brand-700 text-white font-bold text-xl"
                    aria-hidden="true"
                  >
                    {drive.companyName?.charAt(0)?.toUpperCase() || (
                      <Building2 className="h-6 w-6" />
                    )}
                  </div>
                  <div>
                    <h1 className="text-2xl font-extrabold text-navy-900">
                      {drive.companyName}
                    </h1>
                    <p className="mt-1 text-base font-semibold text-brand-700">
                      {drive.jobRole}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <DriveStatusBadge isOpen={isDriveOpen(drive)} />
                      {isStudent && (
                        <EligibilityBadge
                          eligible={
                            typeof user?.cgpa === 'number' &&
                            user.cgpa >= drive.minimumCGPA
                          }
                        />
                      )}
                      {drive.hasRegistered && (
                        <ApplicationStatusBadge
                          status={drive.registrationStatus || 'Registered'}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {!drive.hasRegistered && !isOfficer && (
                  <button
                    type="button"
                    disabled={registering}
                    onClick={handleRegister}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {registering ? 'Submitting...' : 'Register for Drive'}
                  </button>
                )}
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl bg-slate-50 p-4 border border-slate-100 text-sm">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Award className="h-4 w-4 text-accent-600" aria-hidden="true" />
                    Minimum CGPA
                  </dt>
                  <dd className="mt-1 font-bold text-slate-900 tabular-nums">
                    {formatCgpa(drive.minimumCGPA)}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    Location
                  </dt>
                  <dd className="mt-1 font-bold text-slate-900">{drive.location}</dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    Deadline
                  </dt>
                  <dd className="mt-1 font-bold text-slate-900 tabular-nums">
                    {formatDateTime(drive.registrationDeadline)}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Drive Date
                  </dt>
                  <dd className="mt-1 font-bold text-slate-900 tabular-nums">
                    {formatDateTime(drive.driveDate)}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <h2 className="text-base font-bold text-navy-900">
                  Role Description & Eligibility Notes
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {drive.description}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {drive.registrationCount ?? 0} students registered so far
                </span>
                {drive.createdBy?.name && <span>Posted by {drive.createdBy.name}</span>}
              </div>
            </article>
          ) : null}
        </div>
      </main>

      <ResumeApplyModal
        drive={drive}
        open={applyModalOpen}
        studentCgpa={isStudent ? user?.cgpa : null}
        submitting={registering}
        onClose={() => setApplyModalOpen(false)}
        onSubmit={handleSubmitApplication}
      />

      <PublicFooter />
    </div>
  );
}
