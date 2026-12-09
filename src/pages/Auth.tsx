import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, ArrowLeft, Mail, Lock, Chrome, Loader2, Wand2 } from 'lucide-react';
import { Starfield, FloatingCandles, FogLayer } from '@/components/Starfield';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';

const GREAT_HALL =
  'https://images.pexels.com/photos/37801115/pexels-photo-37801115.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-night-950 relative flex items-center justify-center px-4 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: `url(${GREAT_HALL})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-night-950/80 via-night-950/60 to-night-950" />
      <Starfield />
      <FloatingCandles count={7} />
      <FogLayer />
      <div className="relative z-10 w-full max-w-md py-10">{children}</div>
    </div>
  );
}

function GoogleButton({ onClick, busy }: { onClick: () => void; busy: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="btn-secondary w-full !border-night-600 !text-slate-200 hover:!border-gold-500/50"
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Chrome className="w-4 h-4" />}
      Continue with Google
    </button>
  );
}

export default function SignIn() {
  const navigate = useNavigate();
  const { profile } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError(
        err.message === 'Invalid login credentials'
          ? 'The parchment does not recognize those details. Check your email and password.'
          : err.message
      );
      return;
    }
    navigate(profile ? '/dashboard' : '/dashboard', { replace: true });
  };

  const signInWithGoogle = async () => {
    setGoogleBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/auth/callback' },
    });
    if (err) {
      setGoogleBusy(false);
      setError(err.message);
    }
  };

  return (
    <AuthShell>
      <Link to="/" className="btn-ghost mb-6 -ml-4">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>
      <div className="card p-8 animate-fade-up">
        <div className="text-center mb-8">
          <Sparkles className="w-10 h-10 text-gold-400 mx-auto mb-4" />
          <h1 className="font-display text-3xl font-semibold">Welcome Back</h1>
          <p className="text-sm text-slate-400 mt-2">
            The halls have missed you. Sign in to continue your studies.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
              <Mail className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Email
            </label>
            <input
              id="email"
              type="email"
              required
              className="input"
              placeholder="you@hogwarts.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
              <Lock className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Password
            </label>
            <input
              id="password"
              type="password"
              required
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            Sign In
          </button>
        </form>

        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-night-600" />
          <span className="text-xs text-slate-500 uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-night-600" />
        </div>

        <GoogleButton onClick={signInWithGoogle} busy={googleBusy} />

        <p className="text-sm text-slate-400 text-center mt-6">
          New to the academy?{' '}
          <Link to="/signup" className="text-gold-400 hover:text-gold-300 underline underline-offset-2">
            Enroll now
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function SignUp() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (err) {
      setError(
        err.message.includes('already registered')
          ? 'That email is already enrolled. Try signing in instead.'
          : err.message
      );
      return;
    }
    // Email confirmation is off; a session is returned immediately.
    navigate('/sorting', { replace: true });
  };

  const signInWithGoogle = async () => {
    setGoogleBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/auth/callback' },
    });
    if (err) {
      setGoogleBusy(false);
      setError(err.message);
    }
  };

  return (
    <AuthShell>
      <Link to="/" className="btn-ghost mb-6 -ml-4">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>
      <div className="card p-8 animate-fade-up">
        <div className="text-center mb-8">
          <Sparkles className="w-10 h-10 text-gold-400 mx-auto mb-4" />
          <h1 className="font-display text-3xl font-semibold">Enroll at the Academy</h1>
          <p className="text-sm text-slate-400 mt-2">
            Create your account, then let the Sorting Hat decide your house.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="s-email" className="block text-sm font-medium text-slate-300 mb-2">
              <Mail className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Email
            </label>
            <input
              id="s-email"
              type="email"
              required
              className="input"
              placeholder="you@hogwarts.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="s-password" className="block text-sm font-medium text-slate-300 mb-2">
              <Lock className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Password
            </label>
            <input
              id="s-password"
              type="password"
              required
              minLength={6}
              className="input"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            Enroll <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-night-600" />
          <span className="text-xs text-slate-500 uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-night-600" />
        </div>

        <GoogleButton onClick={signInWithGoogle} busy={googleBusy} />

        <p className="text-sm text-slate-400 text-center mt-6">
          Already enrolled?{' '}
          <Link to="/signin" className="text-gold-400 hover:text-gold-300 underline underline-offset-2">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
