import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCgpa } from '../../utils/formatters';

const STUDENT_LINKS = [
  { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/student/drives', label: 'Available Drives', icon: Briefcase },
  { to: '/student/applications', label: 'My Applications', icon: ClipboardCheck },
  { to: '/student/profile', label: 'My Profile', icon: UserCircle2 },
];

const OFFICER_LINKS = [
  { to: '/officer/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/officer/drives', label: 'Manage Drives', icon: Briefcase },
  { to: '/officer/registrations', label: 'Registered Students', icon: Users },
  { to: '/officer/officers', label: 'Provision Officer', icon: UserCheck },
  { to: '/officer/audit', label: 'Audit Logs', icon: FileSpreadsheet },
];

export default function DashboardLayout() {
  const { user, isOfficer, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = isOfficer ? OFFICER_LINKS : STUDENT_LINKS;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (mobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderNavContent = (onNavigate) => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white"
            aria-hidden="true"
          >
            <GraduationCap className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight">CampusBridge</span>
            <span className="block text-[11px] font-medium text-slate-400">
              {isOfficer ? 'Placement Cell' : 'Student Portal'}
            </span>
          </div>
        </Link>
        {onNavigate && (
          <button
            type="button"
            autoFocus
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="px-4 py-4 border-b border-slate-800/80">
        <div className="rounded-xl bg-navy-800/90 p-3.5 border border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/20 text-brand-400 font-bold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-600/20 px-2 py-0.5 font-medium text-accent-100">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isOfficer ? 'Placement Officer' : 'Student'}
            </span>
            {!isOfficer && (
              <span className="rounded-md bg-brand-600/20 px-2 py-0.5 font-semibold text-brand-200 tabular-nums">
                CGPA: {formatCgpa(user?.cgpa)}
              </span>
            )}
          </div>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-800">
          <Link
            to="/drives"
            onClick={onNavigate}
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 hover:bg-navy-800 hover:text-white transition-colors"
          >
            <span>Public Drives Board</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </nav>

      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <a
        href="#dashboard-main"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-lg"
      >
        Skip to dashboard content
      </a>

      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderNavContent(null)}
      </aside>

      {/* Mobile slide-over drawer */}
      <dialog
        id="dashboard-mobile-drawer"
        ref={drawerRef}
        aria-label="Dashboard navigation drawer"
        onCancel={(e) => {
          e.preventDefault();
          setMobileOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setMobileOpen(false);
        }}
        className="mr-auto ml-0 my-0 h-[100dvh] max-h-none w-[min(19rem,85vw)] bg-navy-900 p-0 shadow-elevated backdrop:bg-slate-900/60"
      >
        {renderNavContent(() => setMobileOpen(false))}
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open dashboard menu"
              aria-expanded={mobileOpen}
              aria-controls="dashboard-mobile-drawer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                {isOfficer ? 'Placement Cell Workspace' : 'Student Placement Portal'}
              </p>
              <p className="text-sm font-bold text-slate-900">
                Welcome back, {user?.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isOfficer && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-brand-100 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 tabular-nums">
                <span>Your CGPA:</span>
                <span>{formatCgpa(user?.cgpa)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main id="dashboard-main" className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
