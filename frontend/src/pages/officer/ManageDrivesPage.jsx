import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Eye,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import {
  createDriveApi,
  deleteDriveApi,
  listDrivesApi,
  updateDriveApi,
  updateDriveStatusApi,
} from '../../api/driveApi';
import { getApiErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatCgpa, formatDate, isDriveOpen } from '../../utils/formatters';
import { DriveStatusBadge } from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import DriveFormModal from '../../components/drives/DriveFormModal';
import DriveDetailsModal from '../../components/drives/DriveDetailsModal';

export default function ManageDrivesPage() {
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
    page: 1,
    limit: 10,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);
  const [reopenNotice, setReopenNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const [detailsDrive, setDetailsDrive] = useState(null);
  const [deletingDrive, setDeletingDrive] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
    setFilters({ search: '', role: 'all', status: 'all', page: 1, limit: 10 });
  };

  const handleOpenCreate = () => {
    setEditingDrive(null);
    setReopenNotice('');
    setFormOpen(true);
  };

  const handleOpenEdit = (drive) => {
    setEditingDrive(drive);
    setReopenNotice('');
    setFormOpen(true);
  };

  const handleToggleDriveStatus = async (drive) => {
    const currentlyOpen = isDriveOpen(drive);
    const nextStatus = currentlyOpen ? 'closed' : 'open';
    const deadlinePassed =
      drive?.registrationDeadline &&
      new Date(drive.registrationDeadline).getTime() < Date.now();

    if (nextStatus === 'open' && deadlinePassed) {
      setEditingDrive(drive);
      setReopenNotice(
        `The registration deadline for ${drive.companyName} has already passed. Extend the deadline (and drive date if needed) below to reopen registrations.`
      );
      setFormOpen(true);
      return;
    }

    setTogglingId(drive._id);
    try {
      const res = await updateDriveStatusApi(drive._id, { status: nextStatus });
      toast.success(
        res.message ||
          `${drive.companyName} is now ${nextStatus === 'open' ? 'open' : 'closed'}.`,
        nextStatus === 'open' ? 'Drive Opened' : 'Drive Closed'
      );
      await fetchDrives();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update drive status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (editingDrive?._id) {
        await updateDriveApi(editingDrive._id, payload);
        toast.success(`Updated drive for ${payload.companyName}.`, 'Drive Updated');
      } else {
        await createDriveApi(payload);
        toast.success(`Published drive for ${payload.companyName}.`, 'Drive Created');
      }
      setFormOpen(false);
      setEditingDrive(null);
      setReopenNotice('');
      await fetchDrives();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save placement drive.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingDrive) return;
    setDeleting(true);
    try {
      await deleteDriveApi(deletingDrive._id);
      toast.success(
        `Deleted ${deletingDrive.companyName} (${deletingDrive.jobRole}) and cleared linked registrations.`,
        'Drive Deleted'
      );
      setDeletingDrive(null);
      await fetchDrives();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete placement drive.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">
              Manage Placement Drives
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Create, update, inspect, and manage all campus placement recruitment drives.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Placement Drive
          </button>
        </div>

        <search className="mt-5">
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="lg:col-span-5 relative">
              <label htmlFor="manage-search" className="sr-only">
                Search placement drives
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="manage-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search company, role, or location..."
                className="field-input pl-10"
              />
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="manage-role" className="sr-only">
                Filter by role
              </label>
              <select
                id="manage-role"
                value={filters.role}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))
                }
                className="field-input"
              >
                <option value="all">All Roles</option>
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="manage-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="manage-status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))
                }
                className="field-input"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open Drives</option>
                <option value="closed">Closed Drives</option>
              </select>
            </div>

            <div className="flex gap-2 lg:col-span-1">
              <button
                type="submit"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-navy-900 px-3 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Go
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
        <TableSkeleton rows={6} columns={7} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDrives} />
      ) : drives.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No placement drives found"
          description="Publish your first placement drive or reset filters to view existing drives."
          action={
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Placement Drive
            </button>
          }
        />
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="manage-drives-caption"
              className="table-wrapper responsive-table"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption id="manage-drives-caption" className="sr-only">
                  Placement drives management table
                </caption>
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Company & Role</th>
                    <th scope="col" className="px-5 py-3.5">Min CGPA</th>
                    <th scope="col" className="px-5 py-3.5">Deadline</th>
                    <th scope="col" className="px-5 py-3.5">Drive Date</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                    <th scope="col" className="px-5 py-3.5">Applicants</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {drives.map((drive) => (
                    <tr key={drive._id} className="hover:bg-slate-50/70">
                      <th scope="row" data-label="Company" className="px-5 py-4">
                        <div>
                          <p className="font-bold text-slate-900">{drive.companyName}</p>
                          <p className="text-xs font-medium text-brand-700">{drive.jobRole}</p>
                          <p className="text-xs text-slate-500">{drive.location}</p>
                        </div>
                      </th>
                      <td data-label="Min CGPA" className="px-5 py-4 font-semibold text-slate-800 tabular-nums">
                        {formatCgpa(drive.minimumCGPA)}
                      </td>
                      <td data-label="Deadline" className="px-5 py-4 text-slate-600 tabular-nums">
                        {formatDate(drive.registrationDeadline)}
                      </td>
                      <td data-label="Drive Date" className="px-5 py-4 text-slate-600 tabular-nums">
                        {formatDate(drive.driveDate)}
                      </td>
                      <td data-label="Status" className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-end sm:justify-start gap-2">
                          <DriveStatusBadge isOpen={isDriveOpen(drive)} />
                          <button
                            type="button"
                            disabled={togglingId === drive._id}
                            onClick={() => handleToggleDriveStatus(drive)}
                            aria-label={
                              isDriveOpen(drive)
                                ? `Close ${drive.companyName} drive`
                                : `Reopen ${drive.companyName} drive`
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              isDriveOpen(drive)
                                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {isDriveOpen(drive) ? (
                              <>
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                {togglingId === drive._id ? 'Closing...' : 'Close'}
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3 w-3" aria-hidden="true" />
                                {togglingId === drive._id ? 'Opening...' : 'Reopen'}
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                      <td data-label="Applicants" className="px-5 py-4">
                        <Link
                          to={`/officer/registrations?driveId=${drive._id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 tabular-nums"
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {drive.registrationCount ?? 0} students
                        </Link>
                      </td>
                      <td data-label="Actions" className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailsDrive(drive)}
                            aria-label={`View details for ${drive.companyName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(drive)}
                            aria-label={`Edit ${drive.companyName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-brand-700 hover:bg-brand-50"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDrive(drive)}
                            aria-label={`Delete ${drive.companyName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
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
            itemLabel="drives"
            onPageChange={(nextPage) =>
              setFilters((prev) => ({ ...prev, page: nextPage }))
            }
          />
        </>
      )}

      <DriveFormModal
        open={formOpen}
        initialDrive={editingDrive}
        reopenNotice={reopenNotice}
        submitting={submitting}
        onClose={() => {
          setFormOpen(false);
          setEditingDrive(null);
          setReopenNotice('');
        }}
        onSubmit={handleFormSubmit}
      />

      <DriveDetailsModal
        drive={detailsDrive}
        open={Boolean(detailsDrive)}
        onClose={() => setDetailsDrive(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingDrive)}
        title="Delete Placement Drive"
        message={
          deletingDrive
            ? `Are you sure you want to delete "${deletingDrive.companyName} — ${deletingDrive.jobRole}"? This will permanently remove the drive and all associated student registrations.`
            : ''
        }
        confirmLabel="Delete Drive"
        cancelLabel="Keep Drive"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingDrive(null)}
      />
    </div>
  );
}
