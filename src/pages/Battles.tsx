import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Swords, Plus, X, Trophy } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState, EmptyState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import type { Battle, Problem } from '@/lib/types';

interface BattleRow extends Battle {
  challenger?: { username: string } | null;
  opponent?: { username: string } | null;
  winner?: { username: string } | null;
}

export default function Battles() {
  const { profile } = useUser();
  const navigate = useNavigate();
  const [battles, setBattles] = useState<BattleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [opponentName, setOpponentName] = useState('');
  const [problemId, setProblemId] = useState('');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [createError, setCreateError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error: err } = await supabase
      .from('battles')
      .select(`
        *,
        problems(*),
        challenger:profiles!battles_challenger_id_fkey(username),
        opponent:profiles!battles_opponent_id_fkey(username),
        winner:profiles!battles_winner_id_fkey(username)
      `)
      .order('created_at', { ascending: false })
      .limit(30);
    if (err) setError('Could not load battles.');
    else setBattles((data ?? []) as unknown as BattleRow[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    supabase
      .from('problems')
      .select('*')
      .order('rating', { ascending: true })
      .limit(30)
      .then(({ data }) => setProblems((data ?? []) as Problem[]));

    const channel = supabase
      .channel('battles-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'battles' }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setCreateError('');
    if (!problemId) {
      setCreateError('Pick a problem for the duel.');
      return;
    }
    setBusy(true);

    let opponentId: string | null = null;
    const name = opponentName.trim();
    if (name) {
      const { data: found } = await supabase
        .from('profiles')
        .select('id, username')
        .eq('username', name)
        .maybeSingle();
      if (!found) {
        setCreateError(`No student named "${name}" found at the academy.`);
        setBusy(false);
        return;
      }
      if (found.id === profile.id) {
        setCreateError('You cannot duel yourself — the hat has checked.');
        setBusy(false);
        return;
      }
      opponentId = found.id;
    }

    const { data, error: err } = await supabase.rpc('create_battle', {
      p_user_id: profile.id,
      p_problem_id: problemId,
      p_opponent_id: opponentId,
    });
    setBusy(false);
    if (err) {
      setCreateError('Could not create the battle: ' + err.message);
      return;
    }
    setShowCreate(false);
    setOpponentName('');
    setProblemId('');
    navigate(`/battles/${data.id}`);
  };

  const accept = async (battle: BattleRow) => {
    if (!profile) return;
    const { data, error: err } = await supabase.rpc('accept_battle', {
      p_user_id: profile.id,
      p_battle_id: battle.id,
    });
    if (err || !data) {
      setError('That duel was already accepted by someone else.');
      load();
      return;
    }
    navigate(`/battles/${battle.id}`);
  };

  const openCount = useMemo(() => battles.filter((b) => b.status === 'open').length, [battles]);

  if (loading) return <Spinner label="Polishing the duelling swords..." />;
  if (error) return <ErrorState message={error} retry={load} />;

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gold-300">
              1v1 Battles
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Duel a classmate on the same problem — first accepted solution wins
              {openCount > 0 && ` · ${openCount} open challenge${openCount > 1 ? 's' : ''}`}
            </p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Challenge someone
          </button>
        </div>

        {battles.length === 0 ? (
          <EmptyState
            icon={Swords}
            title="No duels yet"
            hint="Challenge a classmate or leave an open challenge for anyone to accept."
          />
        ) : (
          <div className="space-y-3">
            {battles.map((b) => {
              const mine = profile?.id === b.challenger_id || profile?.id === b.opponent_id;
              const canAccept = b.status === 'open' && !!profile && profile.id !== b.challenger_id;
              return (
                <div key={b.id} className="card card-hover p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-sm font-semibold text-parchment">
                        {b.challenger?.username ?? '?'} vs {b.opponent?.username ?? 'anyone'}
                      </span>
                      <span
                        className={`verdict border ${
                          b.status === 'complete'
                            ? 'text-slate-400 bg-slate-500/10 border-slate-500/30'
                            : b.status === 'active'
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                            : 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                        }`}
                      >
                        {b.status}
                      </span>
                      {b.status === 'complete' && b.winner?.username && (
                        <span className="verdict text-gold-300 bg-gold-500/10 border border-gold-500/30">
                          <Trophy className="w-3 h-3" /> {b.winner.username}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {b.problems?.title ?? 'Unknown problem'} · {b.problems?.difficulty ?? ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canAccept && (
                      <button onClick={() => accept(b)} className="btn-secondary text-xs">
                        Accept duel
                      </button>
                    )}
                    {mine && (
                      <Link to={`/battles/${b.id}`} className="btn-primary text-xs">
                        Enter arena
                      </Link>
                    )}
                    {!mine && b.status === 'active' && (
                      <Link to={`/battles/${b.id}`} className="btn-ghost text-xs">
                        Watch
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4" onClick={() => setShowCreate(false)}>
            <div className="card p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-serif text-xl font-semibold text-gold-300">Challenge a classmate</h2>
                <button onClick={() => setShowCreate(false)} className="btn-ghost !px-2">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={create} className="space-y-4">
                <div>
                  <label htmlFor="b-opp" className="block text-sm font-medium text-slate-300 mb-1.5">
                    Opponent's username (leave empty for an open challenge)
                  </label>
                  <input
                    id="b-opp"
                    className="input"
                    value={opponentName}
                    onChange={(e) => setOpponentName(e.target.value)}
                    placeholder="e.g. draco"
                  />
                </div>
                <div>
                  <label htmlFor="b-prob" className="block text-sm font-medium text-slate-300 mb-1.5">
                    Problem
                  </label>
                  <select
                    id="b-prob"
                    className="input"
                    value={problemId}
                    onChange={(e) => setProblemId(e.target.value)}
                  >
                    <option value="">Choose a problem...</option>
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.difficulty})
                      </option>
                    ))}
                  </select>
                </div>
                {createError && <p className="text-sm text-rose-400">{createError}</p>}
                <button type="submit" disabled={busy} className="btn-primary w-full">
                  {busy ? 'Preparing the arena...' : 'Start battle'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
