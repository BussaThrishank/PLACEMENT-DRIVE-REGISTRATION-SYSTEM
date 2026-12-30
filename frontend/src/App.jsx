import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { GuestOnlyRoute, ProtectedRoute } from './components/common/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';

import LandingPage from './pages/public/LandingPage';
import ExploreDrivesPage from './pages/public/ExploreDrivesPage';
import DriveDetailPage from './pages/public/DriveDetailPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import StudentOverviewPage from './pages/student/StudentOverviewPage';
import StudentDrivesPage from './pages/student/StudentDrivesPage';
import StudentApplicationsPage from './pages/student/StudentApplicationsPage';
import StudentProfilePage from './pages/student/StudentProfilePage';

import OfficerOverviewPage from './pages/officer/OfficerOverviewPage';
import ManageDrivesPage from './pages/officer/ManageDrivesPage';
import DriveRegistrationsPage from './pages/officer/DriveRegistrationsPage';
import ProvisionOfficerPage from './pages/officer/ProvisionOfficerPage';
import AuditLogsPage from './pages/officer/AuditLogsPage';

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-navy-900">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The page you requested does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Website */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/drives" element={<ExploreDrivesPage />} />
            <Route path="/drives/:id" element={<DriveDetailPage />} />

            {/* Authentication Routes */}
            <Route
              path="/login"
              element={
                <GuestOnlyRoute>
                  <LoginPage />
                </GuestOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestOnlyRoute>
                  <RegisterPage />
                </GuestOnlyRoute>
              }
            />

            {/* Student Protected Dashboard */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student" element={<DashboardLayout />}>
                <Route index element={<Navigate to="/student/dashboard" replace />} />
                <Route path="dashboard" element={<StudentOverviewPage />} />
                <Route path="drives" element={<StudentDrivesPage />} />
                <Route path="applications" element={<StudentApplicationsPage />} />
                <Route path="profile" element={<StudentProfilePage />} />
              </Route>
            </Route>

            {/* Placement Cell Officer Protected Dashboard */}
            <Route element={<ProtectedRoute allowedRoles={['placement_officer']} />}>
              <Route path="/officer" element={<DashboardLayout />}>
                <Route index element={<Navigate to="/officer/dashboard" replace />} />
                <Route path="dashboard" element={<OfficerOverviewPage />} />
                <Route path="drives" element={<ManageDrivesPage />} />
                <Route path="registrations" element={<DriveRegistrationsPage />} />
                <Route path="officers" element={<ProvisionOfficerPage />} />
                <Route path="audit" element={<AuditLogsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
