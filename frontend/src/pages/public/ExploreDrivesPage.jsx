import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Filter, RotateCcw, Search } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import DriveCard from '../../components/drives/DriveCard';
import DriveDetailsModal from '../../components/drives/DriveDetailsModal';
import ResumeApplyModal from '../../components/drives/ResumeApplyModal';
import { DriveCardSkeleton } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';
import { listDrivesApi } from '../../api/driveApi';
import { registerForDriveApi } from '../../api/registrationApi';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ExploreDrivesPage() {
  const { user, isAuthenticated, isStudent, isOfficer } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [drives, setDrives] = useState([]);
  const [roles, setRoles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    role: 'all',
    maxCgpa: '',
    status: 'all',
    page: 1,
    limit: 9,
  });

  const [selectedDrive, setSelectedDrive] = useState(null);
  const [applyDrive, setApplyDrive] = useState(null);
  const [registeringId, setRegisteringId] = useState(null);

  const fetchDrives = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await listDrivesApi(filters);
      setDrives(response.data.drives || []);
      setRoles(response.data.roles || []);
      setPagination(
        response.meta?.pagination || { page: 1, totalPages: 1, total: 0 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load placement drives.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDrives();
  }, [fetchDrives]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      role: 'all',
      maxCgpa: '',
      status: 'all',
      page: 1,
      limit: 9,
    });
  };

  const handleRegister = (drive) => {
    if (!isAuthenticated) {
      toast.info('Please log in with your student account to register for this drive.');
      navigate('/login', { state: { from: '/drives' } });
      return;
    }

    if (isOfficer) {
      toast.error('Only student accounts can register for placement drives.');
      return;
    }

    setSelectedDrive(null);
    setApplyDrive(drive);
  };

  const handleSubmitApplication = async (drive, resumeFile) => {
    setRegisteringId(drive._id);
    try {
      const res = await registerForDriveApi(drive._id, resumeFile);
      toast.success(res.message || `Registered for ${drive.companyName}!`);
      setApplyDrive(null);
      await fetchDrives();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to complete registration.'));
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main id="main-content" className="flex-1 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                  Campus Recruitment Board
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-navy-900">
                  Explore Placement Drives
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Browse open and past company drives, compare CGPA requirements, and apply
                  after signing in as a student.
                </p>
              </div>
              <div className="text-sm text-slate-600 tabular-nums">
                Showing <span className="font-bold text-slate-900">{pagination.total}</span>{' '}
                placement drives
              </div>
            </div>

            <search className="mt-6">
              <form
                onSubmit={handleSearchSubmit}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
              >
                <div className="lg:col-span-4">
                  <label htmlFor="explore-search" className="sr-only">
                    Search by company name
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="explore-search"
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search company, role, or location..."
                      className="field-input pl-10"
                    />
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label htmlFor="explore-role" className="sr-only">
                    Filter by job role
                  </label>
                  <select
                    id="explore-role"
                    value={filters.role}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))
                    }
                    className="field-input"
                  >
                    <option value="all">All Job Roles</option>
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label htmlFor="explore-cgpa" className="sr-only">
                    Filter by minimum CGPA
                  </label>
                  <select
                    id="explore-cgpa"
                    value={filters.maxCgpa}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, maxCgpa: e.target.value, page: 1 }))
                    }
                    className="field-input"
                  >
                    <option value="">Any Min CGPA</option>
                    <option value="6">Min CGPA ≤ 6.0</option>
                    <option value="6.5">Min CGPA ≤ 6.5</option>
                    <option value="7">Min CGPA ≤ 7.0</option>
                    <option value="7.5">Min CGPA ≤ 7.5</option>
                    <option value="8">Min CGPA ≤ 8.0</option>
                    <option value="8.5">Min CGPA ≤ 8.5</option>
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label htmlFor="explore-status" className="sr-only">
                    Filter by drive status
                  </label>
                  <select
                    id="explore-status"
                    value={filters.status}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))
                    }
                    className="field-input"
                  >
                    <option value="all">All Drives</option>
                    <option value="open">Open Drives</option>
                    <option value="closed">Closed Drives</option>
                  </select>
                </div>

                <div className="flex gap-2 lg:col-span-1">
                  <button
                    type="submit"
                    aria-label="Apply search"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-brand-600 px-3 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    <Filter className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    aria-label="Reset filters"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </search>
          </div>

          {loading ? (
            <DriveCardSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchDrives} />
          ) : drives.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No matching placement drives"
              description="No drives match your current search or filter criteria. Try clearing filters to view all opportunities."
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Reset All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {drives.map((drive) => (
                  <DriveCard
                    key={drive._id}
                    drive={drive}
                    studentCgpa={isStudent ? user?.cgpa : null}
                    showEligibility={isStudent}
                    registering={registeringId === drive._id}
                    onViewDetails={setSelectedDrive}
                    onRegister={!isOfficer ? handleRegister : undefined}
                  />
                ))}
              </div>

              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                itemLabel="drives"
                onPageChange={(nextPage) =>
                  setFilters((prev) => ({ ...prev, page: nextPage }))
                }
              />
            </>
          )}
        </div>
      </main>

      <DriveDetailsModal
        drive={selectedDrive}
        open={Boolean(selectedDrive)}
        studentCgpa={isStudent ? user?.cgpa : null}
        showEligibility={isStudent}
        registering={Boolean(selectedDrive && registeringId === selectedDrive._id)}
        onClose={() => setSelectedDrive(null)}
        onRegister={!isOfficer ? handleRegister : undefined}
      />

      <ResumeApplyModal
        drive={applyDrive}
        open={Boolean(applyDrive)}
        studentCgpa={isStudent ? user?.cgpa : null}
        submitting={Boolean(applyDrive && registeringId === applyDrive._id)}
        onClose={() => setApplyDrive(null)}
        onSubmit={handleSubmitApplication}
      />

      <PublicFooter />
    </div>
  );
}
