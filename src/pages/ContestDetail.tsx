import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Trophy, Clock, Users, BookOpen, Plus, Check, Swords } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState, EmptyState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import { difficultyColor } from '@/lib/houses';
import type { Contest, Problem } from '@/lib/types';

interface ParticipantRow {
  user_id: string;
  score: number;
  profiles?: { username: string } | null;
}

export default function ContestDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useUser();
  const [contest, setContest] = useState<Contest | null>(null);
  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [allProblems, setAllProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const [addBusy, setAddBusy] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const load = async () => {
    if (!id) return;
    const { data, error: err } = await supabase
      .from('contests')
      .select('*, contest_problems(problem_id, position)')
      .eq('id', id)
      .maybeSingle();
    if (err || !data) {
      setError('Contest not found.');
      setLoading(false);
      return;
    }
    setContest(data as Contest);

    const [partRes, cpRes] = await Promise.all([
      supabase
        .from('contest_participants')
        .select('user_id, score, profiles(username)')
        .eq('contest_id', id)
        .order('score', { ascending: false }),
      supabase
        .from('contest_problems')
        .select('problem_id, position, problems(*)')
        .eq('contest_id', id)
        .order('position'),
    ]);
    setParticipants((partRes.data ?? []) as unknown as ParticipantRow[]);
    setProblems(
      (cpRes.data ?? []).map((r) => r.problems).filter(Boolean) as unknown as Problem[]
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
    supabase
      .from('problems')
      .select('*')
      .order('popularity', { ascending: false })
      .limit(50)
      .then(({ data }) => setAllProblems((data ?? []) as Problem[]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const joined = useMemo(
    () => !!profile && participants.some((p) => p.user_id === profile.id),
    [participants, profile]
  );

  const isLive = useMemo(() => {
    if (!contest) return false;
    const now = new Date();
    return now >= new Date(contest.starts_at) && now <= new Date(contest.ends_at);
  }, [contest]);

  const join = async () => {
    if (!profile || !contest) return;
    setJoining(true);
    await supabase
      .from('contest_participants')
      .upsert({ contest_id: contest.id, user_id: profile.id, score: 0 });
    setJoining(false);
    load();
  };

  const addProblem = async (problemId: string) => {
    if (!contest) return;
    setAddBusy(problemId);
    await supabase
      .from('contest_problems')
      .upsert({ contest_id: contest.id, problem_id: problemId, position: problems.length });
    setAddBusy(null);
    load();
  };

  if (loading) return <Spinner label="Opening the tournament hall..." />;
  if (error || !contest)
    return (
      <div className="min-h-screen bg-night-950 flex items-center justify-center">
        <ErrorState message={error || 'Contest not found.'} />
      </div>
    );

  const end = new Date(contest.ends_at);
  const isCreator = profile?.id === contest.created_by;

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/contests" className="btn-ghost mb-4 -ml-4">
          ← All contests
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gold-300">
              {contest.title}
            </h1>
            {contest.description && (
              <p className="text-slate-400 text-sm mt-2 max-w-xl">{contest.description}</p>
            )}
            <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Ends {end.toLocaleString()} ·{' '}
              {isLive ? (
                <span className="text-emerald-400">live now</span>
              ) : new Date() > end ? (
                <span>finished</span>
              ) : (
                <span className="text-amber-400">starts {new Date(contest.starts_at).toLocaleTimeString()}</span>
              )}
            </p>
          </div>
          {joined ? (
            <span className="verdict text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 self-start">
              <Check className="w-3.5 h-3.5" /> Joined
            </span>
          ) : (
            <button onClick={join} disabled={joining} className="btn-primary self-start">
              {joining ? 'Joining...' : 'Join contest'}
            </button>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold text-gold-300 flex items-center gap-2">
                <BookOpen className="w-5 h-5" /> Problems
              </h2>
              {isCreator && (
                <button onClick={() => setShowPicker(!showPicker)} className="btn-ghost text-xs">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              )}
            </div>

            {showPicker && isCreator && (
              <div className="mb-4 max-h-48 overflow-y-auto rounded-lg border border-night-600 divide-y divide-night-600/60">
                {allProblems
                  .filter((p) => !problems.some((cp) => cp.id === p.id))
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => addProblem(p.id)}
                      disabled={addBusy === p.id}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-night-700/60 transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-200">{p.title}</span>
                      <span className="text-xs text-slate-500 shrink-0">
                        {addBusy === p.id ? '...' : p.difficulty}
                      </span>
                    </button>
                  ))}
              </div>
            )}

            {problems.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No problems yet"
                hint={isCreator ? 'Add problems from the archive above.' : 'The creator has not added problems yet.'}
              />
            ) : (
              <ul className="space-y-2">
                {problems.map((p, i) => (
                  <li key={p.id}>
                    <Link
                      to={`/workspace/${p.slug}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-night-600/60 hover:border-gold-500/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-200">
                          <span className="text-slate-500 font-mono mr-2">{String.fromCharCode(65 + i)}.</span>
                          {p.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{p.points} points</p>
                      </div>
                      <span className={`verdict border shrink-0 ${difficultyColor(p.difficulty)}`}>
                        {p.difficulty}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-6">
            <h2 className="font-serif text-xl font-semibold text-gold-300 flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5" /> Scoreboard
            </h2>
            {participants.length === 0 ? (
              <EmptyState icon={Users} title="No one has joined yet" hint="Be the first to accept the quest." />
            ) : (
              <ul className="divide-y divide-night-600/60">
                {participants.map((p, i) => (
                  <li key={p.user_id} className="flex items-center justify-between py-3">
                    <span className="text-sm text-slate-200">
                      <span className="font-mono text-xs text-slate-500 mr-3">#{i + 1}</span>
                      {p.profiles?.username ?? 'Unknown'}
                      {profile?.id === p.user_id && (
                        <span className="text-[10px] text-slate-500 ml-2">(you)</span>
                      )}
                    </span>
                    <span className="text-sm font-semibold text-gold-300">{p.score} pts</span>
                  </li>
                ))}
              </ul>
            )}
            {!isLive && participants.length > 0 && (
              <p className="text-xs text-slate-500 mt-4 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                Submissions during the live window score points automatically.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
