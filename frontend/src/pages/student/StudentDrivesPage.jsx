import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Filter, RotateCcw, Search } from 'lucide-react';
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
import { formatCgpa } from '../../utils/formatters';

export default function StudentDrivesPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [drives, setDrives] = useState([]);
  const [roles, setRoles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    role: 'all',
    status: 'all',
    eligibleOnly: 'false',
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

  const handleReset = () => {
    setSearchInput('');
    setFilters({
      search: '',
      role: 'all',
      status: 'all',
      eligibleOnly: 'false',
      page: 1,
      limit: 9,
    });
  };

  const handleRegister = (drive) => {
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
      toast.error(getApiErrorMessage(err, 'Registration rejected by server.'));
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">Available Placement Drives</h1>
            <p className="mt-1 text-sm text-slate-600">
              Your CGPA is{' '}
              <span className="font-bold text-brand-700 tabular-nums">
                {formatCgpa(user?.cgpa)}
              </span>
              . All eligibility, deadline, and duplicate checks are verified by the backend.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
            <input
              type="checkbox"
              checked={filters.eligibleOnly === 'true'}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  eligibleOnly: e.target.checked ? 'true' : 'false',
                  page: 1,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-brand-600 accent-brand-600"
            />
            Eligible for my CGPA only
          </label>
        </div>

        <search className="mt-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <label htmlFor="student-drive-search" className="sr-only">
                Search drives
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="student-drive-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by company, job role, or city..."
                  className="field-input pl-10"
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="student-drive-role" className="sr-only">
                Filter by job role
              </label>
              <select
                id="student-drive-role"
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

            <div className="lg:col-span-3">
              <label htmlFor="student-drive-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="student-drive-status"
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
                aria-label="Search drives"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-brand-600 px-3 text-white hover:bg-brand-700"
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleReset}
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
          title="No placement drives found"
          description="Try clearing your search or eligibility filters to see all campus drives."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Show All Drives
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
                studentCgpa={user?.cgpa}
                showEligibility
                registering={registeringId === drive._id}
                onViewDetails={setSelectedDrive}
                onRegister={handleRegister}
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

      <DriveDetailsModal
        drive={selectedDrive}
        open={Boolean(selectedDrive)}
        studentCgpa={user?.cgpa}
        showEligibility
        registering={Boolean(selectedDrive && registeringId === selectedDrive._id)}
        onClose={() => setSelectedDrive(null)}
        onRegister={handleRegister}
      />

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
