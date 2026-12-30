import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, FileText, Search } from 'lucide-react';
import {
  getMyRegistrationsApi,
  openRegistrationResume,
} from '../../api/registrationApi';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../api/client';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { ApplicationStatusBadge } from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';

export default function StudentApplicationsPage() {
  const { toast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    page: 1,
    limit: 10,
  });

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getMyRegistrationsApi(filters);
      setRegistrations(response.data.registrations || []);
      setPagination(
        response.meta?.pagination || { page: 1, totalPages: 1, total: 0 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your applications.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">My Applications</h1>
            <p className="mt-1 text-sm text-slate-600">
              View all placement drives you have registered for and track their application
              statuses.
            </p>
          </div>
          <Link
            to="/student/drives"
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Browse More Drives
          </Link>
        </div>

        <search className="mt-5">
          <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 relative">
              <label htmlFor="apps-search" className="sr-only">
                Search applications
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="apps-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by company, job role, or location..."
                className="field-input pl-10"
              />
            </div>

            <div>
              <label htmlFor="apps-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="apps-status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))
                }
                className="field-input"
              >
                <option value="all">All Statuses</option>
                <option value="Registered">Registered</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Selected">Selected</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </form>
        </search>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchApplications} />
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No applications recorded yet"
          description="When you register for an eligible placement drive, it will appear right here."
          action={
            <Link
              to="/student/drives"
              className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Explore Eligible Drives
            </Link>
          }
        />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="my-applications-caption"
              className="table-wrapper responsive-table"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption id="my-applications-caption" className="sr-only">
                  My placement drive applications
                </caption>
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Company</th>
                    <th scope="col" className="px-5 py-3.5">Job Role</th>
                    <th scope="col" className="px-5 py-3.5">Location</th>
                    <th scope="col" className="px-5 py-3.5">Drive Date</th>
                    <th scope="col" className="px-5 py-3.5">Registered On</th>
                    <th scope="col" className="px-5 py-3.5">Resume</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-slate-50/70">
                      <th
                        scope="row"
                        data-label="Company"
                        className="px-5 py-4 font-bold text-slate-900"
                      >
                        {reg.driveId?.companyName || 'Removed Drive'}
                      </th>
                      <td data-label="Job Role" className="px-5 py-4 font-medium text-brand-700">
                        {reg.driveId?.jobRole || '—'}
                      </td>
                      <td data-label="Location" className="px-5 py-4 text-slate-600">
                        {reg.driveId?.location || '—'}
                      </td>
                      <td data-label="Drive Date" className="px-5 py-4 text-slate-600 tabular-nums">
                        {formatDate(reg.driveId?.driveDate)}
                      </td>
                      <td
                        data-label="Registered On"
                        className="px-5 py-4 text-slate-600 tabular-nums"
                      >
                        {formatDateTime(reg.registeredAt)}
                      </td>
                      <td data-label="Resume" className="px-5 py-4">
                        {reg.hasResume || reg.resume?.fileName ? (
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
                                toast.error(getApiErrorMessage(err, 'Unable to open resume PDF.'));
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            View PDF
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">No file</span>
                        )}
                      </td>
                      <td data-label="Status" className="px-5 py-4">
                        <ApplicationStatusBadge status={reg.status} />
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
            itemLabel="applications"
            onPageChange={(nextPage) =>
              setFilters((prev) => ({ ...prev, page: nextPage }))
            }
          />
        </>
      )}
    </div>
  );
}
