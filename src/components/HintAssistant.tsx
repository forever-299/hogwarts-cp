import { useState } from 'react';
import { Wand2, Loader2, Sparkles, Lightbulb } from 'lucide-react';
import { fallbackHints } from '@/lib/hints';
import type { Problem } from '@/lib/types';

export function HintAssistant({ problem }: { problem: Problem }) {
  const [hint, setHint] = useState('');
  const [level, setLevel] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const ask = async (nextLevel: number, reveal = false) => {
    setLoading(true);
    setNotice('');
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-hint`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            problemTitle: problem.title,
            problemTags: problem.tags,
            problemDescription: problem.description,
            hintLevel: nextLevel,
            revealSolution: reveal,
          }),
        }
      );
      const body = await res.json();
      if (!res.ok || body.error) {
        if (body.error === 'not_configured') {
          setHint(fallbackHints(problem.tags)[nextLevel - 1] ?? fallbackHints(problem.tags)[0]);
          setLevel(nextLevel);
          setNotice('Offline mentor mode: these are built-in hints for this problem type. Add an AI key to unlock the enchanted assistant.');
        } else {
          setNotice(body.error ?? 'The hint service is unavailable.');
        }
      } else {
        setHint(body.hint);
        setLevel(nextLevel);
      }
    } catch {
      setHint(fallbackHints(problem.tags)[nextLevel - 1] ?? fallbackHints(problem.tags)[0]);
      setLevel(nextLevel);
      setNotice('Offline mentor mode: built-in hints shown.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Wand2 className="w-5 h-5 text-gold-400" />
        <h3 className="font-serif text-lg font-semibold text-gold-300">Hint Assistant</h3>
      </div>
      <p className="text-xs text-slate-500 mb-4">
        Progressive nudges — the mentor reveals more only when you ask.
      </p>

      {hint && (
        <div className="mb-4 p-4 rounded-lg bg-gold-500/5 border border-gold-500/20">
          <p className="text-xs uppercase tracking-wide text-gold-400 mb-2 flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5" /> Hint {level}
          </p>
          <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{hint}</p>
        </div>
      )}
      {notice && <p className="text-xs text-amber-300/80 mb-4">{notice}</p>}

      <div className="flex flex-wrap gap-2">
        <button onClick={() => ask(level + 1)} disabled={loading || level >= 3} className="btn-secondary text-xs">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {level === 0 ? 'Get a hint' : level >= 3 ? 'No more hints' : `Deeper hint (${level + 1}/3)`}
        </button>
        <button onClick={() => ask(3, true)} disabled={loading} className="btn-ghost text-xs text-rose-300 hover:text-rose-200">
          Reveal full solution
        </button>
      </div>
    </div>
  );
}
