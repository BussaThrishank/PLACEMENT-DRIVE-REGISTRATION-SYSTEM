import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white"
                aria-hidden="true"
              >
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold tracking-tight">CampusBridge</span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              A centralized University Placement Drive Registration System connecting eligible
              students with campus recruitment opportunities and empowering placement cells with
              real-time coordination.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/drives" className="hover:text-white transition-colors">
                  Explore Drives
                </Link>
              </li>
              <li>
                <Link to="/#about" className="hover:text-white transition-colors">
                  About Platform
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Portals
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Student & Officer Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Student Registration
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} CampusBridge Placement Drive System. All rights reserved.</p>
          <p>Built with Node.js, Express, MongoDB Atlas, SQLite & React</p>
        </div>
      </div>
    </footer>
  );
}
