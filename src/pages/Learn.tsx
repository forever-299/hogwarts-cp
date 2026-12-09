import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  FlaskConical,
  Search,
  Layers,
  Network,
  Binary,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { Spinner, ErrorState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import { difficultyColor } from '@/lib/houses';

const ICONS: Record<string, typeof BookOpen> = {
  'book-open': BookOpen,
  'flask-conical': FlaskConical,
  'search': Search,
  'layers': Layers,
  'network': Network,
  'binary': Binary,
};

interface Track {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  difficulty: string;
  position: number;
}

interface TrackProblem {
  position: number;
  note: string;
  problems: { id: string; slug: string; title: string; difficulty: string; rating: number } | null;
}

export default function Learn() {
  const { trackSlug } = useParams<{ trackSlug?: string }>();
  const { profile } = useUser();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [track, setTrack] = useState<Track | null>(null);
  const [steps, setSteps] = useState<TrackProblem[]>([]);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const { data: t, error: err } = await supabase
        .from('learning_tracks')
        .select('*')
        .order('position');
      if (err || !t) {
        setError('Could not load the curriculum.');
        setLoading(false);
        return;
      }
      setTracks(t as Track[]);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!trackSlug || tracks.length === 0) {
      setTrack(null);
      return;
    }
    (async () => {
      const found = tracks.find((t) => t.slug === trackSlug);
      if (!found) {
        setError('That path does not exist in the library.');
        return;
      }
      setTrack(found);
      const { data: tp } = await supabase
        .from('track_problems')
        .select('position, note, problems(id, slug, title, difficulty, rating)')
        .eq('track_id', found.id)
        .order('position');
      setSteps((tp ?? []) as unknown as TrackProblem[]);

      if (profile) {
        const { data: subs } = await supabase
          .from('submissions')
          .select('problem_id, verdict')
          .eq('user_id', profile.id)
          .eq('verdict', 'Accepted');
        setSolved(new Set((subs ?? []).map((s: { problem_id: string }) => s.problem_id)));
      }
    })();
  }, [trackSlug, tracks, profile?.id]);

  const progress = useMemo(() => {
    if (!track) return null;
    const total = steps.filter((s) => s.problems).length;
    const done = steps.filter((s) => s.problems && solved.has(s.problems.id)).length;
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [track, steps, solved]);

  if (loading) return <Spinner label="Unrolling the curriculum scrolls..." />;
  if (error && !track) {
    return (
      <div className="min-h-screen bg-night-950 flex items-center justify-center">
        <ErrorState message={error} retry={() => window.location.reload()} />
      </div>
    );
  }

  // ---- Track detail view ----
  if (track) {
    return (
      <div className="min-h-screen bg-night-950 relative">
        <Starfield />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <Link to="/learn" className="btn-ghost mb-4 -ml-4">← All paths</Link>
          <div className="card p-8 mb-6">
            <h1 className="font-display text-3xl font-bold text-gold-300 mb-2">{track.title}</h1>
            <p className="text-slate-300 mb-4">{track.description}</p>
            {progress && (
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                  <span>{progress.done} of {progress.total} problems solved</span>
                  <span>{progress.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-night-700 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-gold-600 to-gold-400 transition-all duration-700"
                    style={{ width: `${progress.pct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <ol className="space-y-3">
            {steps.map((s, i) => {
              if (!s.problems) return null;
              const isSolved = solved.has(s.problems.id);
              return (
                <li key={s.problems.id}>
                  <Link
                    to={`/workspace/${s.problems.slug}`}
                    className={`card card-hover p-5 flex items-center gap-4 ${isSolved ? 'border-emerald-500/30' : ''}`}
                  >
                    <span className="font-display text-lg text-gold-500/60 w-8 text-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-100 truncate">{s.problems.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{s.note}</p>
                      <span className={`verdict border mt-2 ${difficultyColor(s.problems.difficulty)}`}>
                        {s.problems.difficulty} · {s.problems.rating}
                      </span>
                    </div>
                    {isSolved ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  }

  // ---- Track index view ----
  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center gap-3 mb-2">
          <GraduationCap className="w-8 h-8 text-gold-400" />
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-gold-300">Learning Paths</h1>
        </div>
        <p className="text-slate-400 text-sm mb-10 max-w-2xl">
          Structured courses through the spellbook of algorithms — each path is a sequence of
          real archive problems, ordered the way a professor would teach them. Solve them in
          order and the path fills with gold.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tracks.map((t) => {
            const Icon = ICONS[t.icon] ?? BookOpen;
            return (
              <Link key={t.id} to={`/learn/${t.slug}`} className="card card-hover p-6 flex flex-col">
                <Icon className="w-7 h-7 text-gold-400 mb-4" />
                <h2 className="font-display text-lg text-gold-200 mb-1">{t.title}</h2>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500 mb-3">{t.difficulty}</p>
                <p className="text-sm text-slate-400 leading-relaxed flex-1">{t.description}</p>
                <span className="text-xs text-gold-400 mt-4 inline-flex items-center gap-1">
                  Begin the path <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
