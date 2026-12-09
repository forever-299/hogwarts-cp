import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sparkles, Loader2, Shield, ArrowRight } from 'lucide-react';
import { Starfield, FloatingCandles, FogLayer } from '@/components/Starfield';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/lib/user';
import type { House } from '@/lib/types';

type Phase = 'intro' | 'choosing' | 'sorting' | 'sorted';

export default function Sorting() {
  const navigate = useNavigate();
  const { profile, houses, refresh, needsProfile, createProfile } = useUser();
  const [username, setUsername] = useState('');
  const [phase, setPhase] = useState<Phase>('intro');
  const [assigned, setAssigned] = useState<House | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Not signed in at all -> go sign in. Signed in with a sorted profile -> show result.
  // Only switch to the result screen once the house is actually resolvable; otherwise
  // the page would render the sorted phase with no house and show a blank screen.
  useEffect(() => {
    if (!profile?.house_id || phase === 'sorted') return;
    const joined = profile.houses && profile.houses.id === profile.house_id ? profile.houses : null;
    const house = houses.find((h) => h.id === profile.house_id) ?? joined;
    if (!house) return; // house list not loaded yet — keep waiting
    setAssigned(house);
    setPhase('sorted');
  }, [profile, houses, phase]);

  const sortedWithoutHouse = phase === 'sorted' && !assigned && !busy;

  const beginCeremony = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (needsProfile && (username.trim().length < 2 || username.trim().length > 20)) {
      setError('Your wizard name must be 2-20 characters.');
      return;
    }
    setPhase('choosing');
  };

  const sort = async (houseId?: string) => {
    setError('');
    setBusy(true);
    setPhase('sorting');

    try {
      let target: House;
      if (houseId) {
        target = houses.find((h) => h.id === houseId)!;
      } else {
        // Balanced random: among houses with the fewest members, pick at random.
        const { data: counts } = await supabase.from('profiles').select('house_id');
        const tally: Record<string, number> = {};
        for (const p of counts ?? []) {
          if (p.house_id) tally[p.house_id] = (tally[p.house_id] ?? 0) + 1;
        }
        const min = Math.min(...houses.map((h) => tally[h.id] ?? 0));
        const least = houses.filter((h) => (tally[h.id] ?? 0) === min);
        target = least[Math.floor(Math.random() * least.length)];
      }

      // The hat deliberates...
      await new Promise((r) => setTimeout(r, 2400));

      if (needsProfile) {
        const result = await createProfile(username.trim());
        if (result.error) {
          setError(result.error);
          setPhase('intro');
          setBusy(false);
          return;
        }
      }

      // Refresh to get the profile id, then bind the house (or re-read after create).
      await refresh();
      const { data: sessionData } = await supabase.auth.getSession();
      const authUserId = sessionData.session?.user.id;
      const { data: current } = await supabase
        .from('profiles')
        .select('id')
        .eq('auth_user_id', authUserId ?? '')
        .maybeSingle();
      if (!current) {
        setError('Could not find your student record.');
        setPhase('intro');
        setBusy(false);
        return;
      }

      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ house_id: target.id, sorted_at: new Date().toISOString() })
        .eq('id', current.id);
      if (updateErr) throw updateErr;

      await refresh();
      setAssigned(target);
      setPhase('sorted');
      setBusy(false);
    } catch {
      setError('The hat got tangled. Try again.');
      setPhase('choosing');
      setBusy(false);
    }
  };

  // Session guard: if the auth check has settled and there is no session, go sign in.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate('/signin', { replace: true });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-night-950 relative flex items-center justify-center px-4 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-25"
        style={{
          backgroundImage:
            "url('https://images.pexels.com/photos/15923183/pexels-photo-15923183.jpeg?auto=compress&cs=tinysrgb&h=650&w=940')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-night-950/85 via-night-950/65 to-night-950" />
      <Starfield />
      <FloatingCandles count={11} />
      <FogLayer />

      <div className="relative z-10 w-full max-w-lg text-center py-12">
        {sortedWithoutHouse ? (
          <div className="py-24">
            <Loader2 className="w-6 h-6 animate-spin text-gold-400 mx-auto mb-4" />
            <p className="text-slate-400 text-sm">Summoning your house banner...</p>
            <button
              onClick={() => {
                setPhase('choosing');
                setBusy(false);
              }}
              className="btn-ghost text-xs mt-4"
            >
              Choose a house again
            </button>
          </div>
        ) : (
          <>
        {phase === 'intro' && (
          <div className="animate-fade-up">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-shimmer mb-4">
              The Sorting Ceremony
            </h1>
            <p className="text-slate-300 leading-relaxed max-w-md mx-auto">
              Before you join the academy, the Sorting Hat must decide where you belong.
              It weighs your courage, wit, ambition and loyalty — and it has never been wrong.
            </p>
            <form onSubmit={beginCeremony} className="mt-8 space-y-4">
              {needsProfile && (
                <input
                  className="input text-center"
                  placeholder="Choose your wizard name (e.g. hermione)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={20}
                />
              )}
              {error && <p className="text-sm text-rose-400">{error}</p>}
              <button type="submit" className="btn-primary w-full">
                Take a Seat on the Stool <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {phase === 'choosing' && (
          <div className="animate-fade-up">
            <h2 className="font-display text-3xl font-semibold text-gold-300 mb-3">
              Ah... difficult. Very difficult.
            </h2>
            <p className="text-slate-400 mb-8">
              Plenty of courage, I see. Not a bad mind either. Let the hat consider — or
              perhaps you already know where your loyalty lies?
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {houses.map((h) => (
                <button
                  key={h.id}
                  onClick={() => sort(h.id)}
                  disabled={busy}
                  className="card card-hover p-4 flex flex-col items-center gap-2"
                  style={{ borderColor: `${h.color_primary}55` }}
                >
                  <Shield className="w-6 h-6" style={{ color: h.color_primary }} />
                  <span className="font-display text-sm text-gold-200">{h.name}</span>
                </button>
              ))}
            </div>
            <button onClick={() => sort()} disabled={busy} className="btn-primary">
              <Sparkles className="w-4 h-4" /> Let the Hat Decide
            </button>
            {error && <p className="text-sm text-rose-400 mt-3">{error}</p>}
          </div>
        )}

        {phase === 'sorting' && (
          <div className="py-24">
            <div className="text-7xl mb-8 animate-flicker" aria-hidden>🎩</div>
            <h2 className="font-display text-2xl text-gold-300 mb-3">The hat is thinking...</h2>
            <p className="text-slate-400 text-sm italic">
              "Difficult, very difficult. Plenty of courage, I see..."
            </p>
            <Loader2 className="w-5 h-5 animate-spin text-gold-400 mx-auto mt-6" />
          </div>
        )}

        {phase === 'sorted' && assigned && (
          <div className="animate-reveal" key={assigned.id}>
            <p className="font-serif italic text-xl text-gold-200 mb-2">"You belong in...</p>
            <h1
              className="font-display text-6xl sm:text-7xl font-bold mb-4"
              style={{
                color: assigned.color_primary,
                textShadow: `0 0 40px ${assigned.color_primary}66`,
              }}
            >
              {assigned.name.toUpperCase()}!
            </h1>
            <p className="text-slate-300 max-w-md mx-auto mb-8">
              Every point you earn now feeds House {assigned.name}'s quest for the cup.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={() => navigate('/dashboard')} className="btn-primary">
                Enter the Academy <ArrowRight className="w-4 h-4" />
              </button>
              <Link to="/houses" className="btn-secondary">
                Meet Your Housemates
              </Link>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
