import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Spinner } from '@/components/States';

type PerPlatform = Record<string, Record<string, number>>; // platform -> daySeconds -> count

export interface SubmissionHeatmapProps {
  userId?: string;
  weeks?: number;
  title?: string;
}

const LEVEL_STYLES = [
  'bg-night-700/60',
  'bg-gold-900/70',
  'bg-gold-700/80',
  'bg-gold-500',
  'bg-gold-300',
];

function levelFor(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface DayCell {
  key: string;
  date: Date;
  total: number;
  per: Record<string, number>;
  future: boolean;
}

function dayKey(d: Date): string {
  return String(Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000));
}

export default function SubmissionHeatmap({ userId, weeks = 26, title = 'Submission activity' }: SubmissionHeatmapProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activity, setActivity] = useState<PerPlatform>({});
  const [linked, setLinked] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      let targetId = userId;
      if (!targetId) {
        const { data: me } = await supabase.auth.getUser();
        targetId = me.user?.id;
        if (!targetId) {
          setError('Sign in to see your submission activity.');
          setLoading(false);
          return;
        }
        const { data: prof } = await supabase
          .from('profiles')
          .select('id')
          .eq('auth_user_id', targetId)
          .maybeSingle();
        targetId = prof?.id;
        if (!targetId) {
          setError('No student record found for your account.');
          setLoading(false);
          return;
        }
      }

      const since = new Date();
      since.setDate(since.getDate() - weeks * 7);
      const sinceIso = since.toISOString();

      const [localRes, extRes] = await Promise.all([
        supabase
          .from('submissions')
          .select('created_at')
          .eq('user_id', targetId)
          .gte('created_at', sinceIso),
        supabase
          .from('external_profiles')
          .select('provider, handle, data')
          .eq('profile_id', targetId),
      ]);

      if (localRes.error) {
        setError('Could not load submission activity.');
        setLoading(false);
        return;
      }

      const next: PerPlatform = { academy: {}, codeforces: {}, leetcode: {} };
      for (const row of localRes.data ?? []) {
        const day = new Date(row.created_at);
        const key = dayKey(day);
        next.academy[key] = (next.academy[key] ?? 0) + 1;
      }
      const handles: Record<string, string> = {};
      for (const ext of extRes.data ?? []) {
        if (ext.provider !== 'codeforces' && ext.provider !== 'leetcode') continue;
        handles[ext.provider] = ext.handle;
        const days = (ext.data as { activity?: Record<string, number> } | null)?.activity;
        if (days && typeof days === 'object') {
          for (const [day, count] of Object.entries(days)) {
            const sec = Number(day);
            if (!Number.isFinite(sec)) continue;
            next[ext.provider][String(sec)] = (next[ext.provider][String(sec)] ?? 0) + Number(count ?? 0);
          }
        }
      }
      setActivity(next);
      setLinked(handles);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, weeks]);

  // Columns are weeks (Sunday-first); rows are the seven weekdays, GitHub style.
  const columns = useMemo<DayCell[][]>(() => {
    const merged = new Map<string, { total: number; per: Record<string, number> }>();
    for (const [platform, days] of Object.entries(activity)) {
      for (const [day, count] of Object.entries(days)) {
        const entry = merged.get(day) ?? { total: 0, per: {} };
        entry.total += count;
        entry.per[platform] = (entry.per[platform] ?? 0) + count;
        merged.set(day, entry);
      }
    }

    const today = new Date();
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - (weeks - 1) * 7);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay()); // back to Sunday

    const cols: DayCell[][] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      const week: DayCell[] = [];
      for (let dow = 0; dow < 7; dow++) {
        const cell: DayCell = {
          key: dayKey(cursor),
          date: new Date(cursor),
          total: 0,
          per: {},
          future: cursor > end,
        };
        const entry = merged.get(cell.key);
        if (entry) {
          cell.total = entry.total;
          cell.per = entry.per;
        }
        week.push(cell);
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      cols.push(week);
    }
    return cols;
  }, [activity, weeks]);

  const totalSubmissions = useMemo(
    () => columns.flat().reduce((sum, c) => sum + c.total, 0),
    [columns]
  );
  const activeDays = useMemo(
    () => columns.flat().filter((c) => c.total > 0).length,
    [columns]
  );

  if (loading) return <Spinner label="Charting your activity..." />;
  if (error) return <p className="text-sm text-slate-500">{error}</p>;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <h3 className="font-display text-sm tracking-wide text-gold-300 uppercase">{title}</h3>
        <p className="text-xs text-slate-500">
          {totalSubmissions} submissions · {activeDays} active days
        </p>
      </div>

      {linked.codeforces || linked.leetcode ? (
        <p className="text-xs text-slate-500 mb-3 flex flex-wrap items-center gap-x-3">
          {linked.codeforces && <span className="text-emerald-400">Codeforces: {linked.codeforces}</span>}
          {linked.leetcode && <span className="text-amber-400">LeetCode: {linked.leetcode}</span>}
          <span>merged with academy submissions</span>
        </p>
      ) : (
        <p className="text-xs text-slate-500 mb-3">
          Academy submissions only —{' '}
          <span className="text-slate-400">link Codeforces or LeetCode on your profile to add them here</span>
        </p>
      )}

      <div className="overflow-x-auto pb-1">
        <div className="flex gap-[3px] min-w-max">
          {columns.map((week, wi) => {
            const showMonth =
              wi === 0 || week[0].date.getUTCMonth() !== columns[wi - 1][0].date.getUTCMonth();
            return (
              <div key={week[0].key} className="flex flex-col gap-[3px]">
                <span className="text-[9px] leading-none text-slate-600 h-3 mb-0.5">
                  {showMonth ? MONTH_LABELS[week[0].date.getUTCMonth()] : ''}
                </span>
                {week.map((day) => {
                  const label = `${day.date.toUTCString().slice(0, 16)} — ${day.total} submission${
                    day.total === 1 ? '' : 's'
                  }`;
                  const platforms = Object.entries(day.per)
                    .filter(([, n]) => n > 0)
                    .map(([p, n]) => `${p}: ${n}`)
                    .join(' · ');
                  const tooltip = platforms ? `${label} (${platforms})` : label;
                  return (
                    <span
                      key={day.key}
                      title={tooltip}
                      className={`w-3 h-3 rounded-[2px] ${
                        day.future ? 'bg-transparent' : LEVEL_STYLES[levelFor(day.total)]
                      } transition-transform hover:scale-125`}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1.5 mt-3 justify-end">
        <span className="text-[10px] text-slate-500 mr-1">less</span>
        {LEVEL_STYLES.map((s) => (
          <span key={s} className={`w-3 h-3 rounded-[2px] ${s}`} />
        ))}
        <span className="text-[10px] text-slate-500 ml-1">more</span>
      </div>
    </div>
  );
}
