import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Download, FileText, Search, Users } from 'lucide-react';
import { listDrivesApi } from '../../api/driveApi';
import {
  exportDriveRegistrationsCsvApi,
  getDriveRegistrationsApi,
  openRegistrationResume,
  updateRegistrationStatusApi,
} from '../../api/registrationApi';
import { getApiErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDateTime } from '../../utils/formatters';
import { ApplicationStatusBadge } from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';

const STATUS_OPTIONS = ['Registered', 'Shortlisted', 'Selected', 'Rejected'];

export default function DriveRegistrationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [drives, setDrives] = useState([]);
  const [selectedDriveId, setSelectedDriveId] = useState(
    searchParams.get('driveId') || ''
  );
  const [activeDrive, setActiveDrive] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [loadingDrives, setLoadingDrives] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState({
    search: '',
    status: 'all',
    minCgpa: '',
    sortBy: 'cgpa',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  const [updatingId, setUpdatingId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadDriveOptions = useCallback(async () => {
    setLoadingDrives(true);
    try {
      const response = await listDrivesApi({ limit: 100 });
      const driveList = response.data.drives || [];
      setDrives(driveList);

      const paramId = searchParams.get('driveId');
      if (paramId && driveList.some((d) => d._id === paramId)) {
        setSelectedDriveId(paramId);
      } else if (driveList.length > 0) {
        setSelectedDriveId((prev) =>
          prev && driveList.some((d) => d._id === prev) ? prev : driveList[0]._id
        );
      } else {
        setSelectedDriveId('');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load placement drives.'));
    } finally {
      setLoadingDrives(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadDriveOptions();
  }, [loadDriveOptions]);

  const fetchRegistrations = useCallback(async () => {
    if (!selectedDriveId) {
      setRegistrations([]);
      setActiveDrive(null);
      return;
    }

    setLoadingRegs(true);
    setError('');
    try {
      const response = await getDriveRegistrationsApi(selectedDriveId, query);
      setActiveDrive(response.data.drive);
      setRegistrations(response.data.registrations || []);
      setPagination(
        response.meta?.pagination || { page: 1, totalPages: 1, total: 0 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load registered students.'));
    } finally {
      setLoadingRegs(false);
    }
  }, [selectedDriveId, query]);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  const handleDriveChange = (e) => {
    const nextId = e.target.value;
    setSelectedDriveId(nextId);
    setSearchParams(nextId ? { driveId: nextId } : {});
    setQuery((prev) => ({ ...prev, page: 1 }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQuery((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleSortToggle = (field) => {
    setQuery((prev) => ({
      ...prev,
      sortBy: field,
      sortOrder:
        prev.sortBy === field && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  };

  const handleStatusChange = async (registrationId, newStatus) => {
    setUpdatingId(registrationId);
    try {
      await updateRegistrationStatusApi(registrationId, newStatus);
      toast.success(`Application marked as ${newStatus}.`, 'Status Updated');
      setRegistrations((prev) =>
        prev.map((item) =>
          item._id === registrationId ? { ...item, status: newStatus } : item
        )
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update application status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedDriveId) return;
    setExporting(true);
    try {
      const response = await exportDriveRegistrationsCsvApi(selectedDriveId);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const companySlug = (activeDrive?.companyName || 'drive')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      link.href = url;
      link.setAttribute('download', `${companySlug}-registrations.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV roster downloaded successfully.', 'Export Complete');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to export CSV roster.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">
              Registered Students
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select a placement drive to review applicants, sort by CGPA, update shortlist
              status, or export CSV records.
            </p>
          </div>

          <button
            type="button"
            disabled={!selectedDriveId || exporting || registrations.length === 0}
            onClick={handleExportCsv}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {exporting ? 'Exporting CSV...' : 'Export CSV'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label
              htmlFor="select-drive"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Placement Drive
            </label>
            <select
              id="select-drive"
              value={selectedDriveId}
              disabled={loadingDrives || drives.length === 0}
              onChange={handleDriveChange}
              className="field-input"
            >
              {drives.length === 0 ? (
                <option value="">No placement drives available</option>
              ) : (
                drives.map((drive) => (
                  <option key={drive._id} value={drive._id}>
                    {drive.companyName} — {drive.jobRole} (Min {formatCgpa(drive.minimumCGPA)})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="search-students"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Search Student
            </label>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="search-students"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name or email (press Enter)..."
                className="field-input pl-10"
              />
            </form>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-min-cgpa"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Min Student CGPA
            </label>
            <select
              id="filter-min-cgpa"
              value={query.minCgpa}
              onChange={(e) =>
                setQuery((prev) => ({ ...prev, minCgpa: e.target.value, page: 1 }))
              }
              className="field-input"
            >
              <option value="">All CGPAs</option>
              <option value="6">6.0+ CGPA</option>
              <option value="7">7.0+ CGPA</option>
              <option value="7.5">7.5+ CGPA</option>
              <option value="8">8.0+ CGPA</option>
              <option value="8.5">8.5+ CGPA</option>
              <option value="9">9.0+ CGPA</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="filter-reg-status"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Application Status
            </label>
            <select
              id="filter-reg-status"
              value={query.status}
              onChange={(e) =>
                setQuery((prev) => ({ ...prev, status: e.target.value, page: 1 }))
              }
              className="field-input"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loadingDrives || loadingRegs ? (
        <TableSkeleton rows={5} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRegistrations} />
      ) : !selectedDriveId ? (
        <EmptyState
          icon={Users}
          title="No placement drives created yet"
          description="Create a placement drive first to start receiving and viewing student registrations."
        />
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No registered students match these filters"
          description={`No registrations matched for ${
            activeDrive?.companyName || 'this drive'
          }.`}
        />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="registered-students-caption"
              className="table-wrapper responsive-table"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption id="registered-students-caption" className="sr-only">
                  Registered students for {activeDrive?.companyName}
                </caption>
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th
                      scope="col"
                      className="p-0"
                      aria-sort={
                        query.sortBy === 'name'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleSortToggle('name')}
                        className="flex w-full items-center gap-1.5 px-5 py-3.5 text-left hover:bg-slate-100"
                      >
                        Student Name
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-5 py-3.5">Email</th>
                    <th
                      scope="col"
                      className="p-0"
                      aria-sort={
                        query.sortBy === 'cgpa'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleSortToggle('cgpa')}
                        className="flex w-full items-center gap-1.5 px-5 py-3.5 text-left hover:bg-slate-100"
                      >
                        CGPA
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="p-0"
                      aria-sort={
                        query.sortBy === 'registeredAt'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleSortToggle('registeredAt')}
                        className="flex w-full items-center gap-1.5 px-5 py-3.5 text-left hover:bg-slate-100"
                      >
                        Registration Date
                        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className="px-5 py-3.5">Resume</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-slate-50/70">
                      <th
                        scope="row"
                        data-label="Student Name"
                        className="px-5 py-4 font-bold text-slate-900"
                      >
                        {reg.studentId?.name}
                      </th>
                      <td data-label="Email" className="px-5 py-4 text-slate-600">
                        {reg.studentId?.email}
                      </td>
                      <td
                        data-label="CGPA"
                        className="px-5 py-4 font-bold text-brand-700 tabular-nums"
                      >
                        {formatCgpa(reg.studentId?.cgpa)}
                      </td>
                      <td
                        data-label="Registered On"
                        className="px-5 py-4 text-slate-600 tabular-nums"
                      >
                        {formatDateTime(reg.registeredAt)}
                      </td>
                      <td data-label="Resume" className="px-5 py-4">
                        {reg.hasResume || reg.resume?.fileName ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await openRegistrationResume(
                                    reg._id,
                                    reg.resume?.fileName || 'resume.pdf',
                                    false
                                  );
                                } catch (err) {
                                  toast.error(
                                    getApiErrorMessage(err, 'Unable to open resume PDF.')
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                            >
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              View
                            </button>
                            <button
                              type="button"
                              aria-label={`Download resume for ${reg.studentId?.name}`}
                              onClick={async () => {
                                try {
                                  await openRegistrationResume(
                                    reg._id,
                                    reg.resume?.fileName || 'resume.pdf',
                                    true
                                  );
                                } catch (err) {
                                  toast.error(
                                    getApiErrorMessage(err, 'Unable to download resume PDF.')
                                  );
                                }
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No file</span>
                        )}
                      </td>
                      <td data-label="Status" className="px-5 py-4">
                        <div className="flex items-center justify-end sm:justify-start gap-2">
                          <ApplicationStatusBadge status={reg.status} />
                          <label htmlFor={`status-${reg._id}`} className="sr-only">
                            Update status for {reg.studentId?.name}
                          </label>
                          <select
                            id={`status-${reg._id}`}
                            value={reg.status}
                            disabled={updatingId === reg._id}
                            onChange={(e) =>
                              handleStatusChange(reg._id, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-brand-600 focus:outline-none disabled:opacity-50"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            itemLabel="students"
            onPageChange={(nextPage) =>
              setQuery((prev) => ({ ...prev, page: nextPage }))
            }
          />
        </>
      )}
    </div>
  );
}
