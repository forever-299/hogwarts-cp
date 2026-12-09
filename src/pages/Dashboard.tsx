import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Star,
  Trophy,
  BookOpen,
  Sparkles,
  ArrowRight,
  Shield,
  Calendar,
  TrendingUp,
  Swords,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { houseTheme, verdictColor } from '@/lib/houses';
import { Spinner, EmptyState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import SubmissionHeatmap from '@/components/SubmissionHeatmap';
import type { Battle, Contest, Problem, Submission } from '@/lib/types';

export default function Dashboard() {
  const { profile, refresh, houses } = useUser();
  const theme = houseTheme(profile?.houses?.name);
  const [recent, setRecent] = useState<Submission[]>([]);
  const [solvedProblems, setSolvedProblems] = useState<Set<string>>(new Set());
  const [upcoming, setUpcoming] = useState<Contest[]>([]);
  const [myBattles, setMyBattles] = useState<Battle[]>([]);
  const [daily, setDaily] = useState<Problem | null>(null);
  const [weekly, setWeekly] = useState<{ day: string; count: number }[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const since = new Date();
      since.setDate(since.getDate() - 6);

      const [subsRes, contestsRes, pointsRes, battlesRes] = await Promise.all([
        supabase
          .from('submissions')
          .select('*, problems(title, slug)')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
          .limit(8),
        supabase
          .from('contests')
          .select('*')
          .gte('ends_at', new Date().toISOString())
          .order('starts_at', { ascending: true })
          .limit(3),
        supabase
          .from('user_points')
          .select('points, created_at')
          .eq('user_id', profile.id)
          .gte('created_at', since.toISOString()),
        supabase
          .from('battles')
          .select('*, problems(title, slug)')
          .or(`challenger_id.eq.${profile.id},opponent_id.eq.${profile.id}`)
          .neq('status', 'complete')
          .order('created_at', { ascending: false })
          .limit(3),
      ]);

      if (subsRes.data) {
        setRecent(subsRes.data as Submission[]);
        const accepted = new Set(
          (subsRes.data as Submission[])
            .filter((s) => s.verdict === 'Accepted')
            .map((s) => s.problem_id)
        );
        setSolvedProblems(accepted);
      }
      if (contestsRes.data) setUpcoming(contestsRes.data as Contest[]);
      if (battlesRes.data) setMyBattles(battlesRes.data as unknown as Battle[]);

      const counts = new Map<string, number>();
      for (const p of pointsRes.data ?? []) {
        const d = new Date(p.created_at).toLocaleDateString('en', { weekday: 'short' });
        counts.set(d, (counts.get(d) ?? 0) + p.points);
      }
      const week: { day: string; count: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const label = d.toLocaleDateString('en', { weekday: 'short' });
        week.push({ day: label, count: counts.get(label) ?? 0 });
      }
      setWeekly(week);

      const { data: allProblems } = await supabase
        .from('problems')
        .select('*')
        .order('popularity', { ascending: false });
      if (allProblems && allProblems.length > 0) {
        const seed = new Date().getDate();
        setDaily(allProblems[seed % allProblems.length] as Problem);
      }
      setLoading(false);
      refresh();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .gt('points', profile.points)
      .then(({ count }) => setMyRank((count ?? 0) + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.points]);

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gold-300">
              Welcome back, {profile.username}
            </h1>
            {profile.houses ? (
              <p className={`mt-2 flex items-center gap-2 text-sm ${theme.text}`}>
                <Shield className="w-4 h-4" /> Member of House {profile.houses.name}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-400">
                You have not joined a house yet.{' '}
                <Link to="/houses" className="text-gold-400 underline hover:text-gold-300">
                  Choose one now
                </Link>
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <Spinner label="Gathering your magical records..." />
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`card p-5 bg-gradient-to-br ${theme.gradient}`}>
                <Star className="w-5 h-5 text-gold-400 mb-3" />
                <p className="text-3xl font-bold text-gold-200">{profile.points}</p>
                <p className="text-xs text-slate-400 mt-1 uppercase tracking-wide">House Points</p>
              </div>
              <div className="card p-5">
                <TrendingUp className="w-5 h-5 text-emerald-400 mb-3" />
                <p className="text-3xl font-bold text-emerald-300">{profile.problems_solved}</p>
                <p className="text-xs text-slate-400 mt-1 uppercase tracking-wide">Problems Solved</p>
              </div>
              <div className="card p-5">
                <Flame className="w-5 h-5 text-orange-400 mb-3" />
                <p className="text-3xl font-bold text-orange-300">{profile.streak}</p>
                <p className="text-xs text-slate-400 mt-1 uppercase tracking-wide">Day Streak</p>
              </div>
              <div className="card p-5">
                <Trophy className="w-5 h-5 text-gold-400 mb-3" />
                <p className="text-3xl font-bold text-gold-200">{myRank ? `#${myRank}` : '—'}</p>
                <p className="text-xs text-slate-400 mt-1 uppercase tracking-wide">Global Rank</p>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="font-serif text-xl font-semibold text-gold-300 mb-1">
                Submission activity
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Last 26 weeks across the academy, Codeforces and LeetCode
              </p>
              <SubmissionHeatmap weeks={26} />
            </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="card p-6 lg:col-span-2">
              <h2 className="font-serif text-xl font-semibold text-gold-300 mb-1">
                Points this week
              </h2>
              <p className="text-xs text-slate-500 mb-6">Points earned per day, last 7 days</p>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekly}>
                      <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} width={30} />
                      <Tooltip
                        cursor={{ fill: 'rgba(211,166,37,0.08)' }}
                        contentStyle={{ background: '#0d1224', border: '1px solid #252f57', borderRadius: 8, color: '#e2e8f0' }}
                      />
                      <Bar dataKey="count" fill="#d3a625" radius={[6, 6, 0, 0]} name="points" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-6 flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <Swords className="w-5 h-5 text-gold-400" />
                  <h2 className="font-serif text-xl font-semibold text-gold-300">Your duels</h2>
                </div>
                <p className="text-xs text-slate-500 mb-4">Live 1v1 battles waiting for a winner</p>
                {myBattles.length > 0 ? (
                  <>
                    <ul className="space-y-3 flex-1">
                      {myBattles.map((b) => (
                        <li key={b.id}>
                          <Link
                            to={`/battles/${b.id}`}
                            className="block p-3 rounded-lg border border-night-600/60 hover:border-gold-500/40 transition-colors"
                          >
                            <p className="text-sm font-medium text-slate-200 truncate">
                              {b.problems?.title ?? 'Unknown problem'}
                            </p>
                            <p className="text-xs mt-0.5">
                              <span className={b.status === 'active' ? 'text-emerald-400' : 'text-amber-400'}>
                                {b.status === 'active' ? 'Duel in progress' : 'Waiting for an opponent'}
                              </span>
                              <span className="text-slate-500"> · first accepted solution wins</span>
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link to="/battles" className="btn-ghost text-xs mt-4 justify-start">
                      All battles <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                ) : (
                  <>
                    <EmptyState icon={Swords} title="No duels yet" />
                    <Link to="/battles" className="btn-secondary mt-4 w-full">
                      Challenge someone <ArrowRight className="w-4 h-4" />
                    </Link>
                  </>
                )}
              </div>

              <div className="card p-6 flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-5 h-5 text-gold-400" />
                  <h2 className="font-serif text-xl font-semibold text-gold-300">Daily Challenge</h2>
                </div>
                <p className="text-xs text-slate-500 mb-4">A fresh problem, chosen at dawn</p>
                {daily ? (
                  <div className="flex-1 flex flex-col">
                    <p className="font-semibold text-parchment">{daily.title}</p>
                    <p className="text-sm text-slate-400 mt-1 flex-1">
                      {daily.difficulty} · {daily.points} points · {daily.tags.slice(0, 2).join(', ')}
                    </p>
                    <Link to={`/workspace/${daily.slug}`} className="btn-secondary mt-4 w-full">
                      Take the challenge <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : (
                  <EmptyState icon={Sparkles} title="No challenges yet" />
                )}
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="card p-6 lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-xl font-semibold text-gold-300">Recent submissions</h2>
                  <Link to="/problems" className="text-xs text-gold-400 hover:text-gold-300">
                    Solve more →
                  </Link>
                </div>
                {recent.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title="No submissions yet"
                    hint="Head to the problem library and cast your first solution."
                  />
                ) : (
                  <ul className="divide-y divide-night-600/60">
                    {recent.map((s) => (
                      <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/workspace/${s.problems?.slug ?? ''}`}
                            className="text-sm font-medium text-slate-200 hover:text-gold-300 truncate block"
                          >
                            {s.problems?.title ?? 'Problem'}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {s.language} · {new Date(s.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`verdict ${verdictColor(s.verdict)}`}>{s.verdict}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-6">
                <div className="card p-6">
                  <h2 className="font-serif text-xl font-semibold text-gold-300 mb-4">Upcoming contests</h2>
                  {upcoming.length === 0 ? (
                    <EmptyState icon={Trophy} title="No contests scheduled" />
                  ) : (
                    <ul className="space-y-3">
                      {upcoming.map((c) => (
                        <li key={c.id}>
                          <Link
                            to={`/contests/${c.id}`}
                            className="block p-3 rounded-lg border border-night-600/60 hover:border-gold-500/40 transition-colors"
                          >
                            <p className="text-sm font-medium text-slate-200">{c.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              starts {new Date(c.starts_at).toLocaleString()}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="card p-6">
                  <h2 className="font-serif text-xl font-semibold text-gold-300 mb-4">Solved mix</h2>
                  {solvedProblems.size > 0 ? (
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart
                          data={[
                            { name: 'solved', value: solvedProblems.size, fill: '#d3a625' },
                          ]}
                          innerRadius="65%"
                          outerRadius="100%"
                          startAngle={90}
                          endAngle={-270}
                        >
                          <PolarAngleAxis type="number" domain={[0, Math.max(solvedProblems.size, 10)]} tick={false} />
                          <RadialBar dataKey="value" background={{ fill: '#1a2242' }} cornerRadius={8} />
                        </RadialBarChart>
                      </ResponsiveContainer>
                      <p className="text-center text-sm text-slate-400 -mt-28 mb-20">
                        {solvedProblems.size} unique problems accepted
                      </p>
                    </div>
                  ) : (
                    <EmptyState icon={BookOpen} title="Solve a problem to begin" />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
