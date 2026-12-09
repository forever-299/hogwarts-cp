import { Link } from 'react-router-dom';
import {
  Home,
  LayoutDashboard,
  BookOpen,
  Swords,
  Trophy,
  Shield,
  Code2,
  Menu,
  X,
  GraduationCap,
  LogIn,
} from 'lucide-react';
import { useState } from 'react';
import { useUser } from '@/lib/user';
import { houseTheme } from '@/lib/houses';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/problems', label: 'Problems', icon: BookOpen },
  { to: '/houses', label: 'Houses', icon: Shield },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/contests', label: 'Contests', icon: Trophy },
  { to: '/battles', label: 'Battles', icon: Swords },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { profile, leave } = useUser();
  const [open, setOpen] = useState(false);
  const theme = houseTheme(profile?.houses?.name);

  return (
    <div className="min-h-screen bg-night-950 flex flex-col">
      <header className="sticky top-0 z-40 border-b border-night-600/60 bg-night-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <Home className="w-5 h-5 text-gold-400" />
            <span className="font-display text-lg text-gold-300 group-hover:text-gold-200 transition-colors">
              Hogwarts CP
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:text-gold-300 hover:bg-night-700/60 transition-colors"
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {profile ? (
              <>
                <Link to={`/profile/${profile.username}`} className="hidden sm:block">
                  <span className={`text-sm font-medium ${theme.text} hover:text-gold-300 transition-colors`}>
                    {profile.username}
                  </span>
                </Link>
                <button onClick={leave} className="btn-ghost text-xs">
                  <X className="w-3.5 h-3.5" /> Sign out
                </button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/signin" className="btn-secondary text-xs">
                  <LogIn className="w-3.5 h-3.5" /> Sign in
                </Link>
                <Link to="/signup" className="btn-primary text-xs">
                  Enroll
                </Link>
              </div>
            )}
            <button
              className="md:hidden btn-ghost"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="md:hidden border-t border-night-600/60 px-4 py-3 flex flex-col gap-1 bg-night-950/95">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-200 hover:bg-night-700/60"
              >
                <Icon className="w-4 h-4 text-gold-400" />
                {label}
              </Link>
            ))}
            {profile ? (
              <button onClick={leave} className="btn-ghost justify-start">
                <X className="w-4 h-4" /> Sign out ({profile.username})
              </button>
            ) : (
              <>
                <Link to="/signin" onClick={() => setOpen(false)} className="btn-secondary justify-center">
                  Sign in
                </Link>
                <Link to="/signup" onClick={() => setOpen(false)} className="btn-primary justify-center">
                  Enroll
                </Link>
              </>
            )}
          </nav>
        )}
      </header>
      <main className="flex-1 relative">{children}</main>
      <footer className="border-t border-gold-500/15 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Hogwarts CP — a magical competitive programming academy</span>
          <span className="flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-gold-500/60" /> Crafted with React, Supabase & a little magic
          </span>
        </div>
      </footer>
    </div>
  );
}
