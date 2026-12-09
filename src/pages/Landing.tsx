import { Link } from 'react-router-dom';
import {
  Shield,
  Swords,
  Sparkles,
  Trophy,
  Flame,
  Code2,
  ArrowRight,
  BookOpen,
  Wand2,
} from 'lucide-react';
import { Starfield, FloatingCandles, FogLayer } from '@/components/Starfield';
import { useUser } from '@/lib/user';

const CASTLE_NIGHT =
  'https://images.pexels.com/photos/29136180/pexels-photo-29136180.png?auto=compress&cs=tinysrgb&h=650&w=940';
const CASTLE_TOWERS =
  'https://images.pexels.com/photos/8475141/pexels-photo-8475141.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const STAR_TRAILS =
  'https://images.pexels.com/photos/5919910/pexels-photo-5919910.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const GREAT_HALL =
  'https://images.pexels.com/photos/37801115/pexels-photo-37801115.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const LIBRARY =
  'https://images.pexels.com/photos/32499853/pexels-photo-32499853.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const FOREST =
  'https://images.pexels.com/photos/11336947/pexels-photo-11336947.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

const HOUSES = [
  {
    name: 'Gryffindor',
    trait: 'Courage',
    description: 'Charge at the hardest problems — the trickier the graph, the better.',
    accent: 'text-red-300 border-red-700/50 from-red-950/60',
  },
  {
    name: 'Slytherin',
    trait: 'Ambition',
    description: 'Master every optimization and race to the top with cunning efficiency.',
    accent: 'text-emerald-300 border-emerald-700/50 from-emerald-950/60',
  },
  {
    name: 'Ravenclaw',
    trait: 'Wisdom',
    description: 'See the elegant proof behind every algorithm before anyone else.',
    accent: 'text-blue-300 border-blue-700/50 from-blue-950/60',
  },
  {
    name: 'Hufflepuff',
    trait: 'Dedication',
    description: 'Outwork everyone, one steady correct submission at a time.',
    accent: 'text-yellow-200 border-yellow-600/50 from-yellow-950/50',
  },
];

const FEATURES = [
  { icon: BookOpen, title: 'Real Problem Library', text: 'Browse problems by difficulty and tag, synced from the Codeforces archive with curated academy originals.' },
  { icon: Code2, title: 'Real Code Execution', text: 'Write C++, Python or Java in a full Monaco editor and run it against real test cases via Judge0.' },
  { icon: Shield, title: 'House Cup', text: 'Every solved problem pours points into your house. Four houses, one trophy, endless rivalry.' },
  { icon: Swords, title: '1v1 Duels', text: 'Challenge a classmate head-to-head on the same problem. First accepted solution wins the duel.' },
  { icon: Trophy, title: 'Contests', text: 'Enter timed contests, climb the scoreboard, and host your own tournament for the academy.' },
  { icon: Wand2, title: 'AI Hint Assistant', text: 'Stuck? Ask for a progressive nudge — concepts, approaches and edge cases, never a full spoiler.' },
];

export default function Landing() {
  const { profile, houses } = useUser();
  const topHouses = [...houses].sort((a, b) => b.total_points - a.total_points);

  return (
    <div className="min-h-screen bg-night-950 relative">
      <Starfield />

      <header className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-gold-400" />
          <span className="font-display text-lg text-gold-300">Hogwarts CP</span>
        </div>
        {profile ? (
          <Link to="/dashboard" className="btn-primary">
            Continue as {profile.username} <ArrowRight className="w-4 h-4" />
          </Link>
        ) : (
          <Link to="/enter" className="btn-primary">
            Enter the Academy <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </header>

      {/* Hero — castle under a living night sky */}
      <section className="relative z-10 min-h-[92vh] flex items-center justify-center overflow-hidden -mt-16">
        <div
          className="absolute inset-0 bg-cover bg-center animate-parallax"
          style={{ backgroundImage: `url(${CASTLE_NIGHT})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-night-950/70 via-night-950/40 to-night-950" />
        <FloatingCandles />
        <FogLayer />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-20 pb-28 text-center">
          <p className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold-500/30 bg-night-950/60 backdrop-blur text-gold-300 text-xs font-medium tracking-[0.2em] uppercase mb-8 animate-fade-up">
            <Sparkles className="w-3.5 h-3.5" /> A magical competitive programming academy
          </p>
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-bold leading-[1.1] text-shimmer animate-reveal">
            Where Code Meets
            <span className="block mt-2">Ancient Magic</span>
          </h1>
          <p className="max-w-2xl mx-auto mt-6 text-lg text-slate-200 leading-relaxed animate-fade-up drop-shadow">
            Sharpen your algorithms the Hogwarts way: duel classmates, earn points for your
            house, and climb from first-year apprentice to Order of Merlin.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-up">
            <Link to="/enter" className="btn-primary text-base px-8 py-3">
              Enter the Academy <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/problems" className="btn-secondary text-base px-8 py-3">
              <BookOpen className="w-4 h-4" /> Explore Problems
            </Link>
          </div>
        </div>
      </section>

      {/* The Four Houses — banner cards over a tower backdrop */}
      <section className="relative z-10 py-24 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${CASTLE_TOWERS})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-night-950 via-night-950/70 to-night-950" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-gold-300 text-center mb-3 text-glow">
            The Four Houses
          </h2>
          <p className="text-slate-400 text-center mb-12 max-w-xl mx-auto">
            Choose where you belong. Every point you earn feeds your house's quest for the cup.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOUSES.map((h) => (
              <div
                key={h.name}
                className={`card card-hover bg-gradient-to-b ${h.accent} to-night-900/90 p-6 flex flex-col`}
              >
                <Shield className={`w-8 h-8 mb-4 ${h.accent.split(' ')[0]}`} />
                <h3 className="font-display text-lg font-semibold text-gold-200">{h.name}</h3>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 mt-1 mb-3">{h.trait}</p>
                <p className="text-sm text-slate-300 leading-relaxed">{h.description}</p>
                {topHouses.find((t) => t.name === h.name) && (
                  <p className="mt-4 text-xs text-gold-400/80 font-mono">
                    {topHouses.find((t) => t.name === h.name)!.total_points} house points
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features — great-hall interior backdrop */}
      <section className="relative z-10 py-24 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{ backgroundImage: `url(${GREAT_HALL})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-night-950 via-night-950/80 to-night-950" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-gold-300 text-center mb-12">
            Everything a Young Spellcoder Needs
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="card card-hover p-6 bg-night-900/70">
                <f.icon className="w-7 h-7 text-gold-400 mb-4" />
                <h3 className="font-display text-base text-gold-200 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Atmosphere strip — framed scenes from the grounds */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-24">
        <div className="grid sm:grid-cols-3 gap-5">
          {[
            { src: STAR_TRAILS, label: 'The astronomy tower, past midnight' },
            { src: LIBRARY, label: 'The restricted section, by candlelight' },
            { src: FOREST, label: 'Where the forest keeps its secrets' },
          ].map((img) => (
            <figure key={img.src} className="frame-gold relative group overflow-hidden">
              <img
                src={img.src}
                alt={img.label}
                loading="lazy"
                className="w-full h-48 object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-transparent to-transparent" />
              <figcaption className="absolute bottom-3 left-4 right-4 text-xs text-gold-200/90 font-serif italic">
                {img.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* House Cup call to action */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-28">
        <div className="card p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 bg-gradient-to-r from-night-900 via-night-850 to-night-900 border-gold-500/30">
          <div className="text-center lg:text-left">
            <h2 className="font-display text-3xl font-semibold text-shimmer">The House Cup Awaits</h2>
            <p className="text-slate-400 mt-2 max-w-lg">
              {topHouses.length > 0
                ? `${topHouses[0].name} currently leads with ${topHouses[0].total_points} points. Help your house strike back.`
                : 'Join the academy, pick a house, and start earning points.'}
            </p>
          </div>
          <Link to="/enter" className="btn-primary text-base px-8 py-3 shrink-0">
            Claim Your Place <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-gold-500/15 py-8 text-center text-xs text-slate-500">
        Hogwarts CP — crafted with React, Supabase &amp; a little magic
      </footer>
    </div>
  );
}
