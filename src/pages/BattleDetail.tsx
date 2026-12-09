import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Swords, Trophy, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import { verdictColor } from '@/lib/houses';
import { encodeForJudge } from '@/lib/judge';
import type { Battle, Problem } from '@/lib/types';

interface BattleRow extends Battle {
  challenger?: { id: string; username: string } | null;
  opponent?: { id: string; username: string } | null;
  winner?: { username: string } | null;
  battle_participants?: { user_id: string; solved: boolean; solved_at: string | null }[];
}

export default function BattleDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useUser();
  const [battle, setBattle] = useState<BattleRow | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verdict, setVerdict] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const load = async () => {
    if (!id) return;
    const { data, error: err } = await supabase
      .from('battles')
      .select(`
        *,
        problems(*),
        challenger:profiles!battles_challenger_id_fkey(id, username),
        opponent:profiles!battles_opponent_id_fkey(id, username),
        winner:profiles!battles_winner_id_fkey(username),
        battle_participants(user_id, solved, solved_at)
      `)
      .eq('id', id)
      .maybeSingle();
    if (err || !data) {
      setError('Battle not found.');
      setLoading(false);
      return;
    }
    const row = data as unknown as BattleRow;
    setBattle(row);
    if (row.problems) setProblem(row.problems as unknown as Problem);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`battle-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'battles', filter: `id=eq.${id}` },
        () => load()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'battle_participants', filter: `battle_id=eq.${id}` },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isPlayer =
    !!profile && !!battle && (profile.id === battle.challenger_id || profile.id === battle.opponent_id);

  const myStatus = battle?.battle_participants?.find((p) => p.user_id === profile?.id);

  const submit = async (code: string) => {
    if (!profile || !problem || !battle) return;
    setBusy(true);
    setNotice('');
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/judge0-execute`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: encodeForJudge(code),
            language: 'cpp',
            input: encodeForJudge(problem.sample_input),
          }),
        }
      );
      const body = await res.json();
      let finalVerdict = 'Wrong Answer';
      if (res.ok && !body.error && body.verdict) {
        if (body.verdict === 'Accepted') {
          const expected = problem.sample_output.trim().split(/\s+/).join(' ');
          const actual = (body.stdout ?? '').trim().split(/\s+/).join(' ');
          finalVerdict = actual === expected ? 'Accepted' : 'Wrong Answer';
        } else {
          finalVerdict = body.verdict;
        }
      } else {
        setNotice(body.error ?? 'Judging failed.');
        setBusy(false);
        return;
      }

      await supabase.rpc('record_submission', {
        p_user_id: profile.id,
        p_problem_id: problem.id,
        p_verdict: finalVerdict,
        p_language: 'cpp',
        p_code: code,
        p_battle_id: battle.id,
      });

      setVerdict(finalVerdict);
      await load();
    } catch {
      setNotice('Could not reach the judge service.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Entering the arena..." />;
  if (error || !battle)
    return (
      <div className="min-h-screen bg-night-950 flex items-center justify-center">
        <ErrorState message={error || 'Battle not found.'} />
      </div>
    );

  const challenger = battle.challenger;
  const opponent = battle.opponent;
  const parts = battle.battle_participants ?? [];
  const challengerSolved = parts.find((p) => p.user_id === challenger?.id)?.solved ?? false;
  const opponentSolved = parts.find((p) => p.user_id === opponent?.id)?.solved ?? false;

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/battles" className="btn-ghost mb-4 -ml-4">
          ← All battles
        </Link>

        <div className="card p-6 mb-6 bg-gradient-to-r from-night-800 via-night-850 to-night-800">
          <div className="flex items-center justify-center gap-6 sm:gap-10">
            <div className="text-center flex-1 min-w-0">
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">Challenger</p>
              <p className="font-serif text-lg font-semibold text-gold-200 truncate">
                {challenger?.username ?? '?'}
              </p>
              <p className={`text-xs mt-1 flex items-center justify-center gap-1 ${challengerSolved ? 'text-emerald-400' : 'text-slate-500'}`}>
                {challengerSolved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {challengerSolved ? 'Solved' : 'Not yet'}
              </p>
            </div>
            <div className="text-center shrink-0">
              <Swords className={`w-8 h-8 mx-auto ${battle.status === 'complete' ? 'text-slate-600' : 'text-gold-400'}`} />
              <span className={`verdict mt-2 inline-flex border ${
                battle.status === 'complete'
                  ? 'text-slate-400 bg-slate-500/10 border-slate-500/30'
                  : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
              }`}>
                {battle.status}
              </span>
            </div>
            <div className="text-center flex-1 min-w-0">
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">Opponent</p>
              <p className="font-serif text-lg font-semibold text-gold-200 truncate">
                {opponent?.username ?? 'Open...'}
              </p>
              <p className={`text-xs mt-1 flex items-center justify-center gap-1 ${opponentSolved ? 'text-emerald-400' : 'text-slate-500'}`}>
                {opponentSolved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {opponentSolved ? 'Solved' : 'Not yet'}
              </p>
            </div>
          </div>

          {battle.status === 'complete' && battle.winner?.username && (
            <div className="mt-6 text-center">
              <p className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold-500/10 border border-gold-500/40 text-gold-300 text-sm font-semibold">
                <Trophy className="w-4 h-4" /> {battle.winner.username} wins the duel
              </p>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="font-serif text-xl font-semibold text-gold-300 mb-1">
            {problem?.title ?? 'Problem'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {problem?.difficulty} · {problem?.points} points · first accepted solution wins
          </p>
          <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed mb-6">
            {problem?.description}
          </p>
          {problem?.sample_input && (
            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">Sample input</p>
                <pre className="p-3 rounded-lg bg-night-900 border border-night-600 text-xs font-mono text-slate-200 overflow-x-auto">{problem.sample_input}</pre>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">Sample output</p>
                <pre className="p-3 rounded-lg bg-night-900 border border-night-600 text-xs font-mono text-slate-200 overflow-x-auto">{problem.sample_output}</pre>
              </div>
            </div>
          )}

          {isPlayer && battle.status === 'active' && !myStatus?.solved && (
            <div className="border-t border-night-600/60 pt-5">
              <p className="text-sm text-slate-400 mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Solve it in the normal workspace — your accepted submission counts for the duel.
              </p>
              <Link to={`/workspace/${problem?.slug}`} className="btn-primary">
                Open the coding workspace
              </Link>
            </div>
          )}

          {isPlayer && myStatus?.solved && (
            <p className="text-sm text-emerald-400 flex items-center gap-2 border-t border-night-600/60 pt-5">
              <CheckCircle2 className="w-4 h-4" /> You solved it{battle.winner_id === profile.id ? ' and won the duel!' : '.'}
            </p>
          )}

          {isPlayer && battle.status === 'open' && (
            <p className="text-sm text-amber-400 border-t border-night-600/60 pt-5">
              Waiting for an opponent to accept the duel.
            </p>
          )}
        </div>

        {verdict && (
          <div className="card p-4 mt-4">
            <span className={`verdict ${verdictColor(verdict)}`}>{verdict}</span>
          </div>
        )}
        {notice && <p className="text-xs text-amber-300/80 mt-4">{notice}</p>}
        {busy && (
          <p className="text-xs text-slate-400 mt-4 flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Judging your solution...
          </p>
        )}
      </div>
    </div>
  );
}
