import { Calendar, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({ user, activeTab, onSelectTab, onLogout }: NavbarProps) {
  const navBtnClass = (tab: ActiveTab) =>
    `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">EventPulse</span>
            <p className="text-xs text-slate-400">Live Event Ticket Booking</p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <button
            type="button"
            className={navBtnClass('events')}
            onClick={() => onSelectTab('events')}
          >
            <Calendar className="h-4 w-4" />
            Upcoming Events
          </button>
          <button
            type="button"
            className={navBtnClass('bookings')}
            onClick={() => onSelectTab('bookings')}
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              className={navBtnClass('admin')}
              onClick={() => onSelectTab('admin')}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Panel
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="flex items-center justify-end gap-2">
              <span className="text-sm font-medium text-slate-100">{user.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  user.role === 'admin'
                    ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {user.role}
              </span>
            </div>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
