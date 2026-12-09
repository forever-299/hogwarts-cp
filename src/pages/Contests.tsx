import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Plus, Clock, Users, X, Check, Globe2, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState, EmptyState } from '@/components/States';
import { Starfield, FloatingCandles } from '@/components/Starfield';
import type { Contest } from '@/lib/types';

interface ContestRow extends Omit<Contest, 'contest_participants'> {
  source?: string;
  url?: string | null;
  external_id?: string | null;
  contest_participants?: { count: number }[];
}

export default function Contests() {
  const { profile } = useUser();
  const [contests, setContests] = useState<ContestRow[]>([]);
  const [tab, setTab] = useState<'global' | 'academy'>('global');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationHours, setDurationHours] = useState(2);
  const [createError, setCreateError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error: err } = await supabase
      .from('contests')
      .select('*, contest_participants(count)')
      .order('starts_at', { ascending: false })
      .limit(60);
    if (err) setError('Could not load contests.');
    else setContests((data ?? []) as unknown as ContestRow[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const syncGlobal = async () => {
    setSyncing(true);
    setSyncNote('');
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY;
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cf-contests`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      const body = await res.json();
      if (!res.ok || body.error) {
        setSyncNote(body.error ?? 'Could not reach Codeforces right now.');
      } else {
        setSyncNote(`Imported ${body.imported} real Codeforces contests (${body.upcoming} upcoming).`);
        await load();
      }
    } catch {
      setSyncNote('Could not reach the contest service.');
    } finally {
      setSyncing(false);
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!title.trim()) {
      setCreateError('Give your contest a title.');
      return;
    }
    setBusy(true);
    const { data, error: err } = await supabase
      .from('contests')
      .insert({
        title: title.trim(),
        description: description.trim(),
        starts_at: new Date().toISOString(),
        ends_at: new Date(Date.now() + durationHours * 3600_000).toISOString(),
        created_by: profile?.id ?? null,
        source: 'academy',
      })
      .select()
      .single();
    setBusy(false);
    if (err) {
      setCreateError('Could not create the contest: ' + err.message);
      return;
    }
    setShowCreate(false);
    setTitle('');
    setDescription('');
    window.location.assign(`/contests/${data.id}`);
  };

  if (loading) return <Spinner label="Reading the tournament scrolls..." />;
  if (error) return <ErrorState message={error} retry={load} />;

  const now = new Date();
  const visible = contests.filter((c) => (tab === 'global' ? c.source === 'codeforces' : c.source !== 'codeforces'));
  const liveCount = visible.filter((c) => now >= new Date(c.starts_at) && now <= new Date(c.ends_at)).length;

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <FloatingCandles count={5} />
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-gold-300">Contests</h1>
            <p className="text-slate-400 text-sm mt-1">
              Real global Codeforces rounds and academy tournaments
            </p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Host a contest
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="inline-flex rounded-lg border border-night-600 bg-night-900/70 p-1">
            {(['global', 'academy'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  tab === t ? 'bg-gold-500/15 text-gold-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t === 'global' ? <Globe2 className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
                {t === 'global' ? 'Global (Codeforces)' : 'Academy'}
              </button>
            ))}
          </div>
          {tab === 'global' && (
            <button onClick={syncGlobal} disabled={syncing} className="btn-secondary text-xs">
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Refresh global contests
            </button>
          )}
          {liveCount > 0 && (
            <span className="verdict text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
              {liveCount} live now
            </span>
          )}
        </div>

        {syncNote && <p className="text-xs text-gold-300/80 mb-4">{syncNote}</p>}

        {visible.length === 0 ? (
          <EmptyState
            icon={tab === 'global' ? Globe2 : Trophy}
            title={tab === 'global' ? 'No global contests loaded' : 'No academy contests yet'}
            hint={
              tab === 'global'
                ? 'Click "Refresh global contests" to import the real upcoming Codeforces schedule.'
                : 'Host the first tournament for the academy.'
            }
          />
        ) : (
          <div className="space-y-4">
            {visible.map((c) => {
              const start = new Date(c.starts_at);
              const end = new Date(c.ends_at);
              const live = now >= start && now <= end;
              const past = now > end;
              const count = c.contest_participants?.[0]?.count ?? 0;
              const isGlobal = c.source === 'codeforces';
              const inner = (
                <>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-parchment">{c.title}</h3>
                      <span
                        className={`verdict border ${
                          live
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                            : past
                            ? 'text-slate-400 bg-slate-500/10 border-slate-500/30'
                            : 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        }`}
                      >
                        {live ? 'Live' : past ? 'Finished' : 'Upcoming'}
                      </span>
                      {isGlobal && (
                        <span className="verdict text-blue-300 bg-blue-500/10 border border-blue-500/30">
                          Codeforces
                        </span>
                      )}
                    </div>
                    {c.description && <p className="text-sm text-slate-400 mt-1 line-clamp-1">{c.description}</p>}
                    <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {start.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {' → '}
                      {end.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 shrink-0">
                    {!isGlobal && (
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" /> {count}
                      </span>
                    )}
                    {isGlobal && c.url && (
                      <ExternalLink className="w-4 h-4 text-gold-500/70" />
                    )}
                  </div>
                </>
              );

              return isGlobal ? (
                <a
                  key={c.id}
                  href={c.url ?? `https://codeforces.com/contests/${c.external_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="card card-hover p-5 flex flex-col sm:flex-row sm:items-center gap-4 block"
                >
                  {inner}
                </a>
              ) : (
                <Link key={c.id} to={`/contests/${c.id}`} className="card card-hover p-5 flex flex-col sm:flex-row sm:items-center gap-4 block">
                  {inner}
                </Link>
              );
            })}
          </div>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={() => setShowCreate(false)}>
            <div className="card p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-xl font-semibold text-gold-300">Host a contest</h2>
                <button onClick={() => setShowCreate(false)} className="btn-ghost !px-2">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={create} className="space-y-4">
                <div>
                  <label htmlFor="c-title" className="block text-sm font-medium text-slate-300 mb-1.5">Title</label>
                  <input id="c-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Midnight Duel Invitational" />
                </div>
                <div>
                  <label htmlFor="c-desc" className="block text-sm font-medium text-slate-300 mb-1.5">Description</label>
                  <textarea id="c-desc" className="input h-20 resize-none" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What makes this contest special?" />
                </div>
                <div>
                  <label htmlFor="c-dur" className="block text-sm font-medium text-slate-300 mb-1.5">Duration (hours)</label>
                  <input id="c-dur" type="number" min={1} max={24} className="input" value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} />
                </div>
                <p className="text-xs text-slate-500 flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gold-500" />
                  Starts immediately and runs for the given duration. Add problems on the contest page.
                </p>
                {createError && <p className="text-sm text-rose-400">{createError}</p>}
                <button type="submit" disabled={busy} className="btn-primary w-full">
                  {busy ? 'Conjuring...' : 'Create contest'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
