import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import { listDrivesApi } from '../../api/driveApi';
import { useAuth } from '../../context/AuthContext';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create Your Academic Profile',
    description:
      'Register in seconds using your university email and verified CGPA. Your academic credentials stay protected with encrypted storage.',
    icon: UserCheck,
  },
  {
    step: '02',
    title: 'Check Instant Eligibility',
    description:
      'Browse active campus placement drives, compare your CGPA against company cutoffs, and review drive timelines at a glance.',
    icon: Search,
  },
  {
    step: '03',
    title: 'Register & Track Progress',
    description:
      'Submit single-click drive registrations enforced by server-side eligibility checks and monitor shortlist outcomes in real time.',
    icon: CheckCircle2,
  },
];

const FEATURES = [
  {
    title: 'Automated Eligibility Screening',
    description:
      'Both the interface and server verify CGPA thresholds and registration deadlines before confirming any application.',
    icon: ShieldCheck,
  },
  {
    title: 'Centralized Drive Management',
    description:
      'Placement officers can publish, edit, monitor, and remove company drives from a unified administrative workspace.',
    icon: Briefcase,
  },
  {
    title: 'Live Recruitment Analytics',
    description:
      'Real-time MongoDB aggregations power visual charts tracking registrations per company, drive status, and daily trends.',
    icon: BarChart3,
  },
  {
    title: 'Streamed CSV Applicant Exports',
    description:
      'Download sanitized registration rosters for any drive via Node.js data streams for seamless interview scheduling.',
    icon: FileSpreadsheet,
  },
  {
    title: 'Role-Based Access Security',
    description:
      'JWT authentication, bcrypt password hashing, rate limiting, and strict RBAC separate student and officer permissions.',
    icon: Lock,
  },
  {
    title: 'Duplicate-Proof Registrations',
    description:
      'Compound database constraints prevent double registrations and ensure accurate student counts per recruitment drive.',
    icon: Sparkles,
  },
];

const FAQS = [
  {
    id: 'faq-1',
    question: 'Who can register on CampusBridge publicly?',
    answer:
      'Students can register directly through the public registration form by providing their full name, email, password, and current CGPA. To preserve platform security, Placement Officer accounts cannot be created publicly and must be provisioned by an authorized Placement Cell administrator.',
  },
  {
    id: 'faq-2',
    question: 'How is drive eligibility verified when I apply?',
    answer:
      'While your dashboard clearly indicates whether your CGPA meets each drive cutoff, the backend API strictly validates your CGPA, the registration deadline, and duplicate registration checks in MongoDB before recording any registration.',
  },
  {
    id: 'faq-3',
    question: 'Can I track my application status after registering?',
    answer:
      'Yes. Inside the Student Dashboard under My Applications, you can review every company drive you applied to alongside registration timestamps, drive dates, locations, and real-time recruitment statuses updated by the Placement Cell.',
  },
  {
    id: 'faq-4',
    question: 'How do placement officers export registered student lists?',
    answer:
      'In the Placement Cell Dashboard under Registered Students, officers can select any drive, filter or sort applicants by CGPA, update shortlist statuses, and click Export CSV to stream a clean spreadsheet of registered candidates.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState({
    totalDrives: null,
    openDrives: null,
    closedDrives: null,
    rolesCount: null,
  });
  const [openFaq, setOpenFaq] = useState('faq-1');

  useEffect(() => {
    let active = true;
    listDrivesApi({ limit: 1 })
      .then((res) => {
        if (!active) return;
        const summary = res?.data?.summary || {};
        const roles = res?.data?.roles || [];
        setStats({
          totalDrives: summary.totalDrives ?? 0,
          openDrives: summary.openDrives ?? 0,
          closedDrives: summary.closedDrives ?? 0,
          rolesCount: roles.length,
        });
      })
      .catch(() => {
        // Keep graceful fallback display on landing if backend is waking up
      });
    return () => {
      active = false;
    };
  }, []);

  const getStartedTo = isAuthenticated
    ? user?.role === 'placement_officer'
      ? '/officer/dashboard'
      : '/student/dashboard'
    : '/register';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-navy-900 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            aria-hidden="true"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #2563eb 0%, transparent 45%), radial-gradient(circle at 85% 30%, #7c3aed 0%, transparent 40%)',
            }}
          />
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/15 px-3.5 py-1 text-xs font-semibold text-brand-200">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  University Campus Recruitment Platform
                </span>

                <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                  Your Career Starts With the Right Opportunity.
                </h1>

                <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Discover placement opportunities, check your eligibility and take the next
                  step towards your dream career.
                </p>

                <div className="mt-8 flex flex-col sm:flex-row gap-3.5">
                  <Link
                    to="/drives"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-500 transition-colors"
                  >
                    Explore Placement Drives
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to={getStartedTo}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-600 bg-navy-800/80 px-6 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
                  >
                    {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-700/80 bg-navy-800/80 p-6 shadow-elevated backdrop-blur">
                  <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-brand-300">
                        Live Placement Snapshot
                      </p>
                      <p className="mt-0.5 text-base font-bold text-white">
                        Campus Drive Overview
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Active Portal
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl border border-slate-700/70 bg-navy-900/70 p-4">
                      <p className="text-xs text-slate-400">Total Drives</p>
                      <p className="mt-1.5 text-2xl font-bold text-white tabular-nums">
                        {stats.totalDrives !== null ? stats.totalDrives : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-700/70 bg-navy-900/70 p-4">
                      <p className="text-xs text-slate-400">Open for Registration</p>
                      <p className="mt-1.5 text-2xl font-bold text-emerald-400 tabular-nums">
                        {stats.openDrives !== null ? stats.openDrives : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-700/70 bg-navy-900/70 p-4">
                      <p className="text-xs text-slate-400">Hiring Roles</p>
                      <p className="mt-1.5 text-2xl font-bold text-brand-300 tabular-nums">
                        {stats.rolesCount !== null ? stats.rolesCount : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-700/70 bg-navy-900/70 p-4">
                      <p className="text-xs text-slate-400">Closed Drives</p>
                      <p className="mt-1.5 text-2xl font-bold text-slate-300 tabular-nums">
                        {stats.closedDrives !== null ? stats.closedDrives : '—'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-xl bg-brand-600/15 px-4 py-3 text-xs text-brand-100 border border-brand-500/20">
                    <span>Server-verified CGPA & deadline validation</span>
                    <ShieldCheck className="h-4 w-4 text-brand-300 shrink-0" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Statistics Band */}
        <section className="border-b border-slate-200 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
                <div className="flex items-center gap-2 text-brand-600">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Placement Drives
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-navy-900 tabular-nums">
                  {stats.totalDrives !== null ? stats.totalDrives : 'Live'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Recruiting opportunities published</p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Open Drives
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-navy-900 tabular-nums">
                  {stats.openDrives !== null ? stats.openDrives : 'Active'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Accepting student registrations</p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
                <div className="flex items-center gap-2 text-accent-600">
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Unique Roles
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-navy-900 tabular-nums">
                  {stats.rolesCount !== null ? stats.rolesCount : 'Multi'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Engineering, data, product & more</p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
                <div className="flex items-center gap-2 text-navy-800">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Verification
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold text-navy-900">100%</p>
                <p className="mt-1 text-xs text-slate-500">Enforced CGPA & deadline checks</p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Simple Recruitment Workflow
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
                How CampusBridge Works
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600">
                Designed to eliminate spreadsheets and scattered announcements for both students
                and university placement officers.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-bold text-slate-400 tabular-nums">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-navy-900">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-accent-600">
                Built for Production Reliability
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
                Everything Needed for Campus Placements
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition-colors hover:border-brand-200 hover:bg-white"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-bold text-navy-900">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Student Benefits & Placement Cell Benefits + About */}
        <section id="about" className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                About The Platform
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
                Two Dedicated Portals, One Source of Truth
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600">
                CampusBridge replaces manual forms with real-time database workflows tailored
                to both graduating students and university placement cells.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-brand-200 bg-white p-8 shadow-card">
                <div className="inline-flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  For Students
                </div>
                <h3 className="mt-4 text-xl font-bold text-navy-900">
                  Clarity on Every Drive & Application
                </h3>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Instant Eligible / Not Eligible indicators tailored to your CGPA.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>One-click registration with clear deadline and schedule visibility.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Dedicated My Applications tracker showing shortlist and selection statuses.</span>
                  </li>
                </ul>
                <Link
                  to="/register"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  Create Student Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-navy-900 p-8 text-white shadow-card">
                <div className="inline-flex items-center gap-2 rounded-lg bg-accent-600/25 px-3 py-1 text-xs font-bold text-accent-100">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  For Placement Cell
                </div>
                <h3 className="mt-4 text-xl font-bold text-white">
                  Streamlined Drive Control & Analytics
                </h3>
                <ul className="mt-5 space-y-3 text-sm text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                    <span>Create, edit, filter, and safely delete placement drives with audit trails.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                    <span>Inspect registered students per drive, sort by CGPA, and update outcomes.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                    <span>Export student rosters as CSV streams and monitor participation charts.</span>
                  </li>
                </ul>
                <Link
                  to="/login"
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-300 hover:text-brand-200"
                >
                  Placement Officer Sign In
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="border-t border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">FAQ</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
              {FAQS.map((faq) => {
                const expanded = openFaq === faq.id;
                const panelId = `${faq.id}-panel`;
                return (
                  <div key={faq.id}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        onClick={() => setOpenFaq(expanded ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm sm:text-base font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                            expanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      hidden={!expanded}
                      className="px-6 pb-5 text-sm leading-relaxed text-slate-600"
                    >
                      {faq.answer}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
