import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Crown, Medal, Star, Flame } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState, EmptyState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import { houseTheme } from '@/lib/houses';
import type { Profile } from '@/lib/types';

type RankRow = Profile & { house_name?: string | null };

export default function Leaderboard() {
  const { profile } = useUser();
  const [rows, setRows] = useState<RankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState<'all' | 'week'>('all');

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('profiles')
        .select('*, houses(name)')
        .order('points', { ascending: false })
        .limit(50);
      if (err) setError('Could not load the leaderboard.');
      else setRows((data ?? []) as RankRow[]);
      setLoading(false);
    })();
  }, []);

  const weekly = useMemo(() => {
    // Weekly ranking: points earned in the last 7 days from the ledger.
    return null; // computed below via effect
  }, []);

  const [weeklyRows, setWeeklyRows] = useState<Record<string, number>>({});

  useEffect(() => {
    (async () => {
      const since = new Date();
      since.setDate(since.getDate() - 7);
      const { data } = await supabase
        .from('user_points')
        .select('user_id, points')
        .gte('created_at', since.toISOString());
      const agg: Record<string, number> = {};
      for (const r of data ?? []) {
        agg[r.user_id] = (agg[r.user_id] ?? 0) + r.points;
      }
      setWeeklyRows(agg);
    })();
  }, []);

  const display = useMemo(() => {
    const base = [...rows];
    if (range === 'all') return base.sort((a, b) => b.points - a.points);
    return base
      .map((r) => ({ ...r, points: weeklyRows[r.id] ?? 0 }))
      .sort((a, b) => b.points - a.points);
  }, [rows, range, weeklyRows]);

  if (loading) return <Spinner label="Ranking the wizards..." />;
  if (error) return <ErrorState message={error} retry={() => window.location.reload()} />;

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gold-300">
              Leaderboard
            </h1>
            <p className="text-slate-400 text-sm mt-1">The academy's finest spellcoders</p>
          </div>
          <div className="flex rounded-lg border border-night-600 overflow-hidden w-fit">
            {(['week', 'all'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  range === r ? 'bg-gold-500 text-night-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r === 'week' ? 'This week' : 'All time'}
              </button>
            ))}
          </div>
        </div>

        {display.length === 0 ? (
          <EmptyState icon={Trophy} title="No ranked students yet" hint="Be the first to solve a problem." />
        ) : (
          <div className="card overflow-hidden">
            <ul className="divide-y divide-night-600/60">
              {display.map((r, i) => {
                const theme = houseTheme(r.houses?.name ?? null);
                const isMe = profile?.id === r.id;
                return (
                  <li
                    key={r.id}
                    className={`flex items-center gap-4 px-5 py-4 ${isMe ? 'bg-gold-500/5' : ''}`}
                  >
                    <span className="w-10 text-center font-mono text-sm text-slate-400 shrink-0">
                      {i === 0 ? (
                        <Crown className="w-5 h-5 text-gold-400 mx-auto" />
                      ) : i === 1 ? (
                        <Medal className="w-5 h-5 text-slate-300 mx-auto" />
                      ) : i === 2 ? (
                        <Medal className="w-5 h-5 text-amber-600 mx-auto" />
                      ) : (
                        `#${i + 1}`
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/profile/${r.username}`}
                        className={`text-sm font-semibold hover:text-gold-300 transition-colors ${theme.text}`}
                      >
                        {r.username}
                        {isMe && <span className="text-[10px] text-slate-500 ml-2">(you)</span>}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {r.houses?.name ?? 'No house'} · {r.problems_solved} solved
                        {r.streak > 1 && (
                          <span className="inline-flex items-center gap-1 ml-2 text-orange-400">
                            <Flame className="w-3 h-3" /> {r.streak}
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-gold-300 font-semibold shrink-0">
                      <Star className="w-4 h-4" /> {r.points}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
