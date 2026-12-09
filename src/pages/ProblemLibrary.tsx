import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search, CheckCircle2, Star, RefreshCw, ExternalLink } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { difficultyColor } from '@/lib/houses';
import { Spinner, EmptyState, ErrorState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import type { Problem } from '@/lib/types';

const TAGS = ['arrays', 'strings', 'graphs', 'dynamic-programming', 'greedy', 'trees', 'binary-search', 'sorting', 'hash-table'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const PAGE_SIZE = 12;

export default function ProblemLibrary() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('all');
  const [tag, setTag] = useState('all');
  const [sort, setSort] = useState('popularity');
  const [page, setPage] = useState(1);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('problems')
      .select('*')
      .order('popularity', { ascending: false });
    if (err) setError('Could not load the problem archive.');
    else setProblems((data ?? []) as Problem[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    let list = problems.filter((p) => {
      if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
      if (tag !== 'all' && !p.tags.includes(tag)) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === 'difficulty-asc') return a.rating - b.rating;
      if (sort === 'difficulty-desc') return b.rating - a.rating;
      return b.popularity - a.popularity;
    });
    return list;
  }, [problems, search, difficulty, tag, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const syncCodeforces = async () => {
    setSyncing(true);
    setSyncNote('');
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/codeforces-sync`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ count: 30 }),
        }
      );
      const body = await res.json();
      if (!res.ok || body.error) {
        setSyncNote(body.error ?? `Sync failed (${res.status}).`);
      } else {
        setSyncNote(body.message ?? 'Sync complete.');
        await load();
      }
    } catch {
      setSyncNote('Could not reach the Codeforces sync service.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gold-300">
              Problem Archive
            </h1>
            <p className="text-slate-400 text-sm mt-2">
              {problems.length} problems in the restricted section
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button onClick={syncCodeforces} disabled={syncing} className="btn-secondary">
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Summoning from Codeforces...' : 'Sync Codeforces'}
            </button>
            {syncNote && <p className="text-xs text-slate-400 max-w-xs text-right">{syncNote}</p>}
          </div>
        </div>

        <div className="card p-4 mb-8 grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              className="input pl-9"
              placeholder="Search problems..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="input"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            className="input"
            value={tag}
            onChange={(e) => {
              setTag(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All tags</option>
            {TAGS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="popularity">Most popular</option>
            <option value="difficulty-asc">Easiest first</option>
            <option value="difficulty-desc">Hardest first</option>
          </select>
        </div>

        {loading ? (
          <Spinner label="Unrolling the scrolls..." />
        ) : error ? (
          <ErrorState message={error} retry={load} />
        ) : pageItems.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No problems match"
            hint="Try loosening the filters or clearing the search."
          />
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pageItems.map((p) => (
                <Link
                  key={p.id}
                  to={`/workspace/${p.slug}`}
                  className="card card-hover p-5 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <h3 className="font-semibold text-parchment leading-snug">{p.title}</h3>
                    {p.cf_id ? (
                      <span className="tag-chip shrink-0 font-mono">{p.cf_id}</span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {p.tags.slice(0, 3).map((t) => (
                      <span key={t} className="tag-chip">{t}</span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between text-xs">
                    <span className={`verdict border ${difficultyColor(p.difficulty)}`}>
                      {p.difficulty} · {p.rating}
                    </span>
                    <span className="flex items-center gap-1 text-gold-400 font-medium">
                      <Star className="w-3.5 h-3.5" /> {p.points}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {pageCount > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-ghost"
                >
                  Prev
                </button>
                <span className="text-sm text-slate-400">
                  Page {page} of {pageCount}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  disabled={page === pageCount}
                  className="btn-ghost"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
