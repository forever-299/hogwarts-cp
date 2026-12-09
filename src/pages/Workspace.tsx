import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, Send, Loader2, ArrowLeft, History, Wand2, X, Swords } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { difficultyColor, verdictColor } from '@/lib/houses';
import { Spinner, ErrorState } from '@/components/States';
import { HintAssistant } from '@/components/HintAssistant';
import { encodeForJudge } from '@/lib/judge';
import type { Problem, Submission } from '@/lib/types';

const LANGS: Record<string, { label: string; id: string }> = {
  cpp: { label: 'C++', id: 'cpp' },
  python: { label: 'Python', id: 'python' },
  java: { label: 'Java', id: 'java' },
};

const STARTERS: Record<string, string> = {
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // your code here\n    return 0;\n}\n`,
  python: `# your code here\n`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // your code here\n    }\n}\n`,
};

export default function Workspace() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, refresh } = useUser();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('cpp');
  const [code, setCode] = useState(STARTERS.cpp);
  const [customInput, setCustomInput] = useState('');
  const [runResult, setRunResult] = useState<{ verdict: string; stdout: string; stderr: string } | null>(null);
  const [runBusy, setRunBusy] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [history, setHistory] = useState<Submission[]>([]);
  const [activeBattleId, setActiveBattleId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [panel, setPanel] = useState<'description' | 'submissions'>('description');

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('problems')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (err || !data) {
        setError('Problem not found in the archive.');
      } else {
        setProblem(data as Problem);
      }
      setLoading(false);
    })();
  }, [slug]);

  const loadHistory = async () => {
    if (!profile || !problem) return;
    const { data } = await supabase
      .from('submissions')
      .select('*, problems(title, slug)')
      .eq('user_id', profile.id)
      .eq('problem_id', problem.id)
      .order('created_at', { ascending: false })
      .limit(15);
    if (data) setHistory(data as Submission[]);
  };

  useEffect(() => {
    if (problem && profile) loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem?.id, profile?.id]);

  useEffect(() => {
    if (!problem || !profile) return;
    (async () => {
      const { data } = await supabase
        .from('battles')
        .select('id, battle_participants!inner(user_id, solved)')
        .eq('problem_id', problem.id)
        .eq('status', 'active')
        .eq('battle_participants.user_id', profile.id)
        .eq('battle_participants.solved', false)
        .limit(1);
      const row = (data ?? []) as unknown as { id: string }[];
      setActiveBattleId(row[0]?.id ?? null);
    })();
  }, [problem?.id, profile?.id]);

  const runCode = async () => {
    setRunBusy(true);
    setRunResult(null);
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
            language,
            input: encodeForJudge(customInput || problem?.sample_input || ''),
          }),
        }
      );
      const body = await res.json();
      if (!res.ok || body.error) {
        setRunResult({
          verdict: 'Error',
          stdout: '',
          stderr: body.error ?? `Request failed (${res.status}).`,
        });
      } else {
        setRunResult({ verdict: body.verdict, stdout: body.stdout, stderr: body.stderr });
      }
    } catch {
      setRunResult({ verdict: 'Error', stdout: '', stderr: 'Could not reach the judge service.' });
    } finally {
      setRunBusy(false);
    }
  };

  const submitSolution = async () => {
    if (!profile || !problem) return;
    setSubmitBusy(true);
    setSubmitError('');

    // 1) execute against the sample via Judge0
    let verdict = 'Wrong Answer';
    let runtime: number | null = null;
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
            language,
            input: encodeForJudge(problem.sample_input),
          }),
        }
      );
      const body = await res.json();
      if (res.ok && !body.error && body.verdict) {
        if (body.verdict === 'Accepted') {
          const expected = problem.sample_output.trim().split(/\s+/).join(' ');
          const actual = (body.stdout ?? '').trim().split(/\s+/).join(' ');
          verdict = actual === expected ? 'Accepted' : 'Wrong Answer';
        } else {
          verdict = body.verdict;
        }
        runtime = body.time_ms ?? null;
      } else {
        setSubmitError(body.error ?? 'Execution failed during submission.');
        setSubmitBusy(false);
        return;
      }
    } catch {
      setSubmitError('Could not reach the judge service.');
      setSubmitBusy(false);
      return;
    }

    const { data, error: rpcError } = await supabase.rpc('record_submission', {
      p_user_id: profile.id,
      p_problem_id: problem.id,
      p_verdict: verdict,
      p_language: language,
      p_code: code,
      p_runtime_ms: runtime,
      p_battle_id: activeBattleId,
    });
    if (rpcError) {
      setSubmitError('Could not save your submission: ' + rpcError.message);
      setSubmitBusy(false);
      return;
    }

    await loadHistory();
    await refresh();
    setSubmitBusy(false);
    setPanel('submissions');
  };

  const solved = useMemo(
    () => history.some((s) => s.verdict === 'Accepted'),
    [history]
  );

  if (loading) return <Spinner label="Opening the spellbook..." />;
  if (error || !problem)
    return (
      <div className="min-h-screen bg-night-950 flex items-center justify-center">
        <ErrorState message={error || 'Problem not found.'} />
      </div>
    );

  return (
    <div className="min-h-screen bg-night-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <Link to="/problems" className="btn-ghost">
              <ArrowLeft className="w-4 h-4" /> Archive
            </Link>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-gold-300 leading-tight">
                {problem.title}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span className={`verdict border ${difficultyColor(problem.difficulty)}`}>
                  {problem.difficulty} · {problem.rating}
                </span>
                {solved && (
                  <span className="verdict text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
                    Solved
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              className="input w-32"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setCode(STARTERS[e.target.value]);
              }}
            >
              {Object.entries(LANGS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <button onClick={runCode} disabled={runBusy} className="btn-secondary">
              {runBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Run
            </button>
            <button onClick={submitSolution} disabled={submitBusy} className="btn-primary">
              {submitBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Submit
            </button>
          </div>
        </div>

        {submitError && (
          <div className="card p-4 mb-4 border-amber-500/40 bg-amber-500/5 text-sm text-amber-200">
            {submitError}
          </div>
        )}

        {activeBattleId && (
          <Link
            to={`/battles/${activeBattleId}`}
            className="card p-4 mb-4 flex items-center justify-between gap-3 border-gold-500/40 bg-gold-500/5 text-sm text-gold-200 hover:border-gold-400/60 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-gold-400" />
              You have a live duel on this problem — your next accepted solution wins it.
            </span>
            <span className="text-xs underline underline-offset-2 shrink-0">View arena</span>
          </Link>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <div className="card">
              <div className="flex border-b border-night-600/60">
                <button
                  onClick={() => setPanel('description')}
                  className={`px-5 py-3 text-sm font-medium transition-colors ${panel === 'description' ? 'text-gold-300 border-b-2 border-gold-500' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  Description
                </button>
                <button
                  onClick={() => setPanel('submissions')}
                  className={`px-5 py-3 text-sm font-medium transition-colors flex items-center gap-2 ${panel === 'submissions' ? 'text-gold-300 border-b-2 border-gold-500' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <History className="w-4 h-4" /> Submissions
                </button>
                <div className="ml-auto flex items-center pr-3">
                  <button onClick={() => setShowHint(!showHint)} className="btn-ghost text-xs">
                    <Wand2 className="w-3.5 h-3.5" /> Hints
                  </button>
                </div>
              </div>

              {panel === 'description' ? (
                <div className="p-6">
                  <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {problem.description}
                  </p>
                  {problem.sample_input && (
                    <div className="mt-6 grid sm:grid-cols-2 gap-4">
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
                  {problem.url && (
                    <a
                      href={problem.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-gold-400 hover:text-gold-300 mt-4"
                    >
                      Original statement on Codeforces (opens in a new tab)
                    </a>
                  )}
                </div>
              ) : (
                <div className="p-6">
                  {history.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      No submissions on this problem yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-night-600/60">
                      {history.map((s) => (
                        <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <span className={`verdict ${verdictColor(s.verdict)}`}>{s.verdict}</span>
                            <p className="text-xs text-slate-500 mt-1">
                              {LANGS[s.language]?.label ?? s.language} · {new Date(s.created_at).toLocaleString()}
                              {s.runtime_ms != null && ` · ${s.runtime_ms} ms`}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {showHint && (
              <div className="relative">
                <button
                  onClick={() => setShowHint(false)}
                  className="absolute -top-2 -right-2 z-10 p-1.5 rounded-full bg-night-700 border border-night-600 text-slate-400 hover:text-slate-200"
                  aria-label="Close hints"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <HintAssistant problem={problem} />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="card overflow-hidden">
              <div className="px-4 py-2.5 border-b border-night-600/60 text-xs text-slate-500 flex items-center justify-between">
                <span className="font-mono">solution.{language === 'python' ? 'py' : language === 'java' ? 'java' : 'cpp'}</span>
                <span className="text-gold-500/70">{LANGS[language].label} · Monaco</span>
              </div>
              <Editor
                height="420px"
                theme="vs-dark"
                language={LANGS[language].id}
                value={code}
                onChange={(v) => setCode(v ?? '')}
                options={{
                  fontSize: 13,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 12 },
                  automaticLayout: true,
                }}
              />
            </div>

            <div className="card p-4">
              <label htmlFor="custom-input" className="text-xs uppercase tracking-wide text-slate-500 mb-2 block">
                Custom input (falls back to the sample)
              </label>
              <textarea
                id="custom-input"
                className="input font-mono text-xs h-24 resize-y"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={problem.sample_input}
              />
            </div>

            {runResult && (
              <div className="card p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">Run result</p>
                <span className={`verdict ${verdictColor(runResult.verdict)}`}>{runResult.verdict}</span>
                {runResult.stdout && (
                  <pre className="mt-3 p-3 rounded-lg bg-night-900 border border-night-600 text-xs font-mono text-slate-200 overflow-x-auto">{runResult.stdout}</pre>
                )}
                {runResult.stderr && (
                  <pre className="mt-2 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-xs font-mono text-rose-200 overflow-x-auto max-h-40 overflow-y-auto">{runResult.stderr}</pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
