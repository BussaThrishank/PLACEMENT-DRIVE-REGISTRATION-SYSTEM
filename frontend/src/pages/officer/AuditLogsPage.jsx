import { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, Search } from 'lucide-react';
import { getAuditLogsApi } from '../../api/analyticsApi';
import { getApiErrorMessage } from '../../api/client';
import { formatDateTime } from '../../utils/formatters';
import { TableSkeleton } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    action: 'all',
    page: 1,
    limit: 15,
  });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getAuditLogsApi(filters);
      setLogs(response.data.logs || []);
      setActions(response.data.availableActions || []);
      setPagination(
        response.meta?.pagination || { page: 1, totalPages: 1, total: 0 }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch audit logs.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            Activity & Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Relational SQLite audit log tracking authentication, placement drive changes, and
            student registration events.
          </p>
        </div>

        <search className="mt-5">
          <form onSubmit={handleSearch} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 relative">
              <label htmlFor="audit-search" className="sr-only">
                Search audit logs
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="audit-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search actor, action, or details..."
                className="field-input pl-10"
              />
            </div>

            <div>
              <label htmlFor="audit-action" className="sr-only">
                Filter by action
              </label>
              <select
                id="audit-action"
                value={filters.action}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, action: e.target.value, page: 1 }))
                }
                className="field-input"
              >
                <option value="all">All Actions</option>
                {actions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
          </form>
        </search>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchLogs} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No audit events recorded yet"
          description="System events such as sign-ins, drive updates, and registrations appear here automatically."
        />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="audit-logs-caption"
              className="table-wrapper responsive-table"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption id="audit-logs-caption" className="sr-only">
                  System audit activity logs
                </caption>
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Action</th>
                    <th scope="col" className="px-5 py-3.5">Actor</th>
                    <th scope="col" className="px-5 py-3.5">Entity</th>
                    <th scope="col" className="px-5 py-3.5">Details</th>
                    <th scope="col" className="px-5 py-3.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <th scope="row" data-label="Action" className="px-5 py-3.5">
                        <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-navy-900">
                          {entry.action}
                        </span>
                      </th>
                      <td data-label="Actor" className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {entry.actorName || 'System'}
                        </p>
                        <p className="text-xs text-slate-500">{entry.actorEmail || '—'}</p>
                      </td>
                      <td data-label="Entity" className="px-5 py-3.5 text-slate-700">
                        {entry.entityType}
                      </td>
                      <td data-label="Details" className="px-5 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                        {typeof entry.details === 'object' && entry.details !== null
                          ? Object.entries(entry.details)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(' · ')
                          : entry.details || '—'}
                      </td>
                      <td
                        data-label="Timestamp"
                        className="px-5 py-3.5 text-xs text-slate-500 tabular-nums"
                      >
                        {formatDateTime(entry.createdAt)}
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
            itemLabel="events"
            onPageChange={(nextPage) =>
              setFilters((prev) => ({ ...prev, page: nextPage }))
            }
          />
        </>
      )}
    </div>
  );
}
