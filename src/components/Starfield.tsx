import { useMemo } from 'react';

export function Starfield() {
  const stars = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: Math.random() * 2 + 1,
        delay: Math.random() * 6,
        duration: 3 + Math.random() * 4,
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {stars.map((s) => (
        <div
          key={s.id}
          className="absolute rounded-full bg-gold-200 animate-twinkle"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

// Floating candles — a Great Hall style ambiance layer.
export function FloatingCandles({ count = 9 }: { count?: number }) {
  const candles = useMemo(() => {
    const seeds = [8, 18, 30, 44, 55, 68, 78, 88, 95, 24, 62, 82];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: seeds[i % seeds.length] + (i * 7) % 11,
      top: 6 + ((i * 13) % 55),
      scale: 0.7 + ((i * 29) % 60) / 100,
      delay: (i * 1.3) % 8,
      duration: 10 + ((i * 7) % 14),
    }));
  }, [count]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {candles.map((c) => (
        <div
          key={c.id}
          className="absolute animate-float-slow"
          style={{
            left: `${c.left}%`,
            top: `${c.top}%`,
            transform: `scale(${c.scale})`,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.duration}s`,
          }}
        >
          <div className="relative flex flex-col items-center">
            <div className="w-1.5 h-1.5 rounded-full bg-gold-200 animate-flicker shadow-[0_0_14px_6px_rgba(240,217,140,0.35)]" />
            <div className="w-2 h-6 bg-gradient-to-b from-parchment to-night-600 rounded-b-full opacity-80" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Slow-drifting fog bands, evoking the Forbidden Forest mist.
export function FogLayer() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-x-[-20%] bottom-0 h-64 animate-drift opacity-40 blur-2xl"
        style={{
          background:
            'radial-gradient(ellipse 60% 100% at 20% 100%, rgba(120,140,200,0.12), transparent 70%), radial-gradient(ellipse 50% 100% at 70% 100%, rgba(160,180,230,0.10), transparent 70%)',
        }}
      />
      <div
        className="absolute inset-x-[-20%] bottom-24 h-48 animate-drift opacity-30 blur-3xl"
        style={{
          animationDuration: '38s',
          animationDirection: 'alternate-reverse',
          background:
            'radial-gradient(ellipse 55% 100% at 45% 100%, rgba(140,160,220,0.10), transparent 70%)',
        }}
      />
    </div>
  );
}
