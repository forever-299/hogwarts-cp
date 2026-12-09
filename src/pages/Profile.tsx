import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Flame, BookOpen, Award, Shield, Swords, Trophy, Sparkles, RefreshCw, Loader2, ExternalLink, UserRoundCog } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState, EmptyState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import { houseTheme, verdictColor } from '@/lib/houses';
import SubmissionHeatmap from '@/components/SubmissionHeatmap';
import type { Achievement, Profile, Submission } from '@/lib/types';

type ProfileRow = Omit<Profile, 'houses'> & { houses?: { name: string } | null };

interface UserPointsRow {
  points: number;
  source: string;
  description: string;
  created_at: string;
}

interface ExternalProfile {
  provider: string;
  handle: string;
  data: Record<string, unknown>;
  synced_at: string;
}

interface SyncState {
  busy: boolean;
  error: string;
  handle: string;
}

export default function Profile() {
  const { username } = useParams<{ username: string }>();
  const { houses, profile: me } = useUser();
  const [person, setPerson] = useState<ProfileRow | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [pointsLedger, setPointsLedger] = useState<UserPointsRow[]>([]);
  const [allAchievements, setAllAchievements] = useState<Achievement[]>([]);
  const [earned, setEarned] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [external, setExternal] = useState<ExternalProfile[]>([]);
  const [sync, setSync] = useState<Record<string, SyncState>>({});
  const [showSync, setShowSync] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: p, error: pErr } = await supabase
        .from('profiles')
        .select('*, houses(name)')
        .eq('username', username ?? '')
        .maybeSingle();
      if (pErr || !p) {
        setError('Student not found.');
        setLoading(false);
        return;
      }
      const row = p as ProfileRow;
      setPerson(row);

      const [subsRes, ledgerRes, achRes, earnedRes] = await Promise.all([
        supabase
          .from('submissions')
          .select('*, problems(title, slug)')
          .eq('user_id', row.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('user_points')
          .select('points, source, description, created_at')
          .eq('user_id', row.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase.from('achievements').select('*'),
        supabase
          .from('user_achievements')
          .select('achievement_id')
          .eq('user_id', row.id),
      ]);

      if (subsRes.data) setSubmissions(subsRes.data as Submission[]);
      if (ledgerRes.data) setPointsLedger(ledgerRes.data as UserPointsRow[]);
      if (achRes.data) setAllAchievements(achRes.data as Achievement[]);
      if (earnedRes.data)
        setEarned(new Set(earnedRes.data.map((e) => e.achievement_id)));

      const { data: ext } = await supabase
        .from('external_profiles')
        .select('provider, handle, data, synced_at')
        .eq('profile_id', row.id);
      if (ext) setExternal(ext as ExternalProfile[]);
      setLoading(false);
    })();
  }, [username]);

  const house = useMemo(
    () => houses.find((h) => h.id === person?.house_id) ?? null,
    [houses, person]
  );

  if (loading) return <Spinner label="Finding the student record..." />;
  if (error || !person)
    return (
      <div className="min-h-screen bg-night-950 flex items-center justify-center">
        <ErrorState message={error || 'Student not found.'} />
      </div>
    );

  const theme = houseTheme(house?.name ?? null);
  const isMe = me?.id === person?.id;

  const syncProvider = async (provider: 'codeforces' | 'leetcode') => {
    if (!me) return;
    const handle = sync[provider]?.handle?.trim();
    if (!handle) return;
    setSync((s) => ({ ...s, [provider]: { busy: true, error: '', handle } }));
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session.session?.access_token;
      if (!token) {
        setSync((s) => ({ ...s, [provider]: { busy: false, error: 'Sign in required.', handle } }));
        return;
      }
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/profile-sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, handle }),
      });
      const body = await res.json();
      if (!res.ok || body.error) {
        setSync((s) => ({ ...s, [provider]: { busy: false, error: body.error ?? 'Sync failed.', handle } }));
        return;
      }
      setExternal((prev) => [
        ...prev.filter((e) => e.provider !== provider),
        { provider, handle, data: body.data, synced_at: new Date().toISOString() },
      ]);
      setSync((s) => ({ ...s, [provider]: { busy: false, error: '', handle: '' } }));
    } catch {
      setSync((s) => ({ ...s, [provider]: { busy: false, error: 'Could not reach the sync service.', handle } }));
    }
  };
  const derived = allAchievements.filter((a) => {
    if (earned.has(a.id)) return true;
    if (a.requirement_type === 'problems_solved') return person.problems_solved >= a.requirement_value;
    if (a.requirement_type === 'streak') return person.streak >= a.requirement_value;
    return false;
  });

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className={`card p-6 sm:p-8 bg-gradient-to-br ${theme.gradient} mb-8`}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center border-2 shrink-0"
              style={{ borderColor: house?.color_primary ?? '#d3a625', background: `${house?.color_primary ?? '#d3a625'}22` }}
            >
              <Shield className="w-7 h-7" style={{ color: house?.color_primary ?? '#d3a625' }} />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-3xl font-semibold text-gold-200">{person.username}</h1>
              <p className={`text-sm mt-1 ${theme.text}`}>
                {house ? `House ${house.name}` : 'Unsorted — no house yet'}
                {person.is_admin && ' · Academy keeper (admin)'}
              </p>
              {isMe && (
                <button
                  onClick={() => setShowSync(!showSync)}
                  className="btn-ghost text-xs mt-2 !px-2 !py-1"
                >
                  <UserRoundCog className="w-3.5 h-3.5" /> Sync Codeforces / LeetCode
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-4 shrink-0">
              <div className="text-center">
                <Star className="w-4 h-4 text-gold-400 mx-auto mb-1" />
                <p className="text-xl font-bold text-gold-200">{person.points}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">points</p>
              </div>
              <div className="text-center">
                <BookOpen className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <p className="text-xl font-bold text-emerald-300">{person.problems_solved}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">solved</p>
              </div>
              <div className="text-center">
                <Flame className="w-4 h-4 text-orange-400 mx-auto mb-1" />
                <p className="text-xl font-bold text-orange-300">{person.streak}</p>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">streak</p>
              </div>
            </div>
          </div>
        </div>

        {isMe && showSync && (
          <div className="card p-6 mb-8">
            <h2 className="font-display text-lg text-gold-300 flex items-center gap-2 mb-1">
              <RefreshCw className="w-4 h-4" /> Link your competitive profiles
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Your real ratings and solved counts are fetched live from each platform and cached here.
            </p>
            <div className="grid sm:grid-cols-2 gap-5">
              {(['codeforces', 'leetcode'] as const).map((provider) => {
                const state = sync[provider] ?? { busy: false, error: '', handle: '' };
                const linked = external.find((e) => e.provider === provider);
                return (
                  <div key={provider} className="p-4 rounded-lg border border-night-600/70 bg-night-900/50">
                    <p className="text-sm font-semibold text-slate-200 capitalize mb-2">
                      {provider}
                      {linked && (
                        <span className="ml-2 text-[10px] uppercase tracking-wider text-emerald-400">
                          linked: {linked.handle}
                        </span>
                      )}
                    </p>
                    <div className="flex gap-2">
                      <input
                        className="input !py-1.5 text-xs"
                        placeholder={provider === 'codeforces' ? 'your_cf_handle' : 'leetcode_username'}
                        value={state.handle || linked?.handle || ''}
                        onChange={(e) =>
                          setSync((s) => ({
                            ...s,
                            [provider]: { busy: false, error: '', handle: e.target.value },
                          }))
                        }
                      />
                      <button
                        onClick={() => syncProvider(provider)}
                        disabled={state.busy || !(state.handle?.trim() || linked?.handle)}
                        className="btn-primary text-xs !px-3 !py-1.5"
                      >
                        {state.busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Sync'}
                      </button>
                    </div>
                    {state.error && <p className="text-xs text-rose-400 mt-2">{state.error}</p>}
                    {linked && provider === 'codeforces' && (
                      <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                        <div>
                          <p className="text-lg font-bold text-gold-300">{String(linked.data.rating ?? '—')}</p>
                          <p className="text-[10px] uppercase text-slate-500">rating</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-gold-300">{String(linked.data.maxRating ?? '—')}</p>
                          <p className="text-[10px] uppercase text-slate-500">max</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-emerald-300">{String(linked.data.solvedUnique ?? '—')}</p>
                          <p className="text-[10px] uppercase text-slate-500">solved</p>
                        </div>
                      </div>
                    )}
                    {linked && provider === 'leetcode' && (
                      <div className="grid grid-cols-4 gap-2 mt-3 text-center">
                        <div>
                          <p className="text-lg font-bold text-emerald-300">{String(linked.data.easy ?? 0)}</p>
                          <p className="text-[10px] uppercase text-slate-500">easy</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-amber-300">{String(linked.data.medium ?? 0)}</p>
                          <p className="text-[10px] uppercase text-slate-500">med</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-rose-300">{String(linked.data.hard ?? 0)}</p>
                          <p className="text-[10px] uppercase text-slate-500">hard</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-gold-300">{String(linked.data.total ?? 0)}</p>
                          <p className="text-[10px] uppercase text-slate-500">total</p>
                        </div>
                      </div>
                    )}
                    {linked && provider === 'codeforces' && (
                      <a
                        href={`https://codeforces.com/profile/${linked.handle}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-gold-400 hover:text-gold-300 mt-2 inline-flex items-center gap-1"
                      >
                        View on Codeforces <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {linked && provider === 'leetcode' && (
                      <a
                        href={`https://leetcode.com/${linked.handle}/`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-gold-400 hover:text-gold-300 mt-2 inline-flex items-center gap-1"
                      >
                        View on LeetCode <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {external.length > 0 && !showSync && (
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            {external.map((e) => (
              <div key={e.provider} className="card p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-200 capitalize flex items-center gap-2">
                    {e.provider}
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400">synced</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {e.provider === 'codeforces'
                      ? `Rating ${e.data.rating ?? '—'} · max ${e.data.maxRating ?? '—'} · rank ${e.data.rank ?? '—'}`
                      : `${e.data.total ?? 0} problems solved on LeetCode`}
                  </p>
                </div>
                <a
                  href={
                    e.provider === 'codeforces'
                      ? `https://codeforces.com/profile/${e.handle}`
                      : `https://leetcode.com/${e.handle}/`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="text-gold-400 hover:text-gold-300"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            ))}
          </div>
        )}

        <div className="card p-6 mb-8">
          <SubmissionHeatmap userId={person.id} weeks={26} title="Submission activity" />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h2 className="font-serif text-xl font-semibold text-gold-300 flex items-center gap-2 mb-4">
              <Award className="w-5 h-5" /> Achievements
            </h2>
            {derived.length === 0 ? (
              <EmptyState icon={Sparkles} title="No badges yet" hint="Solve problems to earn your first." />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {derived.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg border border-gold-500/25 bg-gold-500/5 flex items-start gap-3">
                    <Award className="w-4 h-4 text-gold-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gold-200">{a.name}</p>
                      <p className="text-xs text-slate-400">{a.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-6">
            <h2 className="font-serif text-xl font-semibold text-gold-300 flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5" /> Points ledger
            </h2>
            {pointsLedger.length === 0 ? (
              <EmptyState icon={Star} title="No points earned yet" />
            ) : (
              <ul className="divide-y divide-night-600/60">
                {pointsLedger.map((l, i) => (
                  <li key={i} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="text-slate-200">{l.description}</p>
                      <p className="text-xs text-slate-500">{new Date(l.created_at).toLocaleDateString()}</p>
                    </div>
                    <span className="text-gold-300 font-semibold">+{l.points}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-6 lg:col-span-2">
            <h2 className="font-serif text-xl font-semibold text-gold-300 mb-4">Recent submissions</h2>
            {submissions.length === 0 ? (
              <EmptyState icon={BookOpen} title="No submissions yet" />
            ) : (
              <ul className="divide-y divide-night-600/60">
                {submissions.map((s) => (
                  <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate">
                        {s.problems?.title ?? 'Problem'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.language} · {new Date(s.created_at).toLocaleString()}
                      </p>
                    </div>
                    <span className={`verdict ${verdictColor(s.verdict)}`}>{s.verdict}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
