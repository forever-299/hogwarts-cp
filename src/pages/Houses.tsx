import { useEffect, useState } from 'react';
import { Shield, Star, Users, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import { houseTheme } from '@/lib/houses';
import { Spinner, ErrorState } from '@/components/States';
import { Starfield } from '@/components/Starfield';
import type { House, Profile } from '@/lib/types';

export default function Houses() {
  const { profile, refresh } = useUser();
  const [houses, setHouses] = useState<House[]>([]);
  const [members, setMembers] = useState<Record<string, Profile[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState<string | null>(null);

  const load = async () => {
    const [housesRes, profilesRes] = await Promise.all([
      supabase.from('houses').select('*').order('total_points', { ascending: false }),
      supabase
        .from('profiles')
        .select('id, username, house_id, points, problems_solved')
        .order('points', { ascending: false })
        .limit(200),
    ]);
    if (housesRes.error) {
      setError('Could not load the houses.');
      setLoading(false);
      return;
    }
    const list = (housesRes.data ?? []) as House[];
    setHouses(list);
    const grouped: Record<string, Profile[]> = {};
    for (const p of (profilesRes.data ?? []) as Profile[]) {
      if (!p.house_id) continue;
      (grouped[p.house_id] ??= []).push(p);
    }
    setMembers(grouped);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const joinHouse = async (houseId: string) => {
    if (!profile) return;
    setJoining(houseId);
    const { error: err } = await supabase
      .from('profiles')
      .update({ house_id: houseId })
      .eq('id', profile.id);
    setJoining(null);
    if (!err) {
      await refresh();
      await load();
    }
  };

  if (loading) return <Spinner label="Summoning the house banners..." />;
  if (error) return <ErrorState message={error} retry={load} />;

  const cupLeader = houses[0];

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gold-300 mb-2">
          The House Cup
        </h1>
        <p className="text-slate-400 text-sm mb-10">
          {cupLeader
            ? `${cupLeader.name} leads with ${cupLeader.total_points} points. Points earned from solving problems flow straight into your house's total.`
            : 'Join a house and start earning points.'}
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          {houses.map((h, i) => {
            const theme = houseTheme(h.name);
            const isMine = profile?.house_id === h.id;
            const top = (members[h.id] ?? []).slice(0, 5);
            return (
              <div
                key={h.id}
                className={`card p-6 bg-gradient-to-br ${theme.gradient} ${isMine ? theme.border : 'border-night-600/60'} ${isMine ? theme.glow : ''}`}
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-lg flex items-center justify-center border"
                      style={{ borderColor: h.color_primary, background: `${h.color_primary}22` }}
                    >
                      <Shield className="w-5 h-5" style={{ color: h.color_primary }} />
                    </div>
                    <div>
                      <h2 className="font-serif text-xl font-semibold text-parchment flex items-center gap-2">
                        {h.name}
                        {i === 0 && <span className="text-xs text-gold-400 font-sans">🥇</span>}
                        {isMine && (
                          <span className="text-[10px] uppercase tracking-wider bg-gold-500/20 text-gold-300 px-2 py-0.5 rounded-full border border-gold-500/40">
                            Your house
                          </span>
                        )}
                      </h2>
                      <p className="text-xs text-slate-400 italic mt-0.5">{h.motto}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold" style={{ color: h.color_primary }}>
                      {h.total_points}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">points</p>
                  </div>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed mb-4">{h.description}</p>

                {top.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500 mb-2 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> Top contributors
                    </p>
                    <ul className="space-y-1.5">
                      {top.map((m, mi) => (
                        <li key={m.id} className="flex items-center justify-between text-sm">
                          <span className="text-slate-300">
                            <span className="text-slate-500 font-mono text-xs mr-2">#{mi + 1}</span>
                            {m.username}
                          </span>
                          <span className="text-xs text-gold-400 font-medium flex items-center gap-1">
                            <Star className="w-3 h-3" /> {m.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {!profile?.house_id && (
                  <button
                    onClick={() => joinHouse(h.id)}
                    disabled={joining === h.id}
                    className="btn-secondary w-full"
                  >
                    {joining === h.id ? 'Joining...' : `Join House ${h.name}`}
                  </button>
                )}
                {isMine && (
                  <p className="text-xs text-center text-gold-400/80 flex items-center justify-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> Your points feed this house
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
