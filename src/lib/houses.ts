export const HOUSE_THEME: Record<
  string,
  { gradient: string; text: string; border: string; glow: string }
> = {
  Gryffindor: {
    gradient: 'from-red-900/60 via-night-850 to-night-900',
    text: 'text-red-300',
    border: 'border-red-700/50',
    glow: 'shadow-[0_0_30px_rgba(220,60,60,0.25)]',
  },
  Slytherin: {
    gradient: 'from-emerald-900/60 via-night-850 to-night-900',
    text: 'text-emerald-300',
    border: 'border-emerald-700/50',
    glow: 'shadow-[0_0_30px_rgba(40,180,110,0.25)]',
  },
  Ravenclaw: {
    gradient: 'from-blue-900/60 via-night-850 to-night-900',
    text: 'text-blue-300',
    border: 'border-blue-700/50',
    glow: 'shadow-[0_0_30px_rgba(80,120,220,0.25)]',
  },
  Hufflepuff: {
    gradient: 'from-yellow-900/50 via-night-850 to-night-900',
    text: 'text-yellow-200',
    border: 'border-yellow-600/50',
    glow: 'shadow-[0_0_30px_rgba(230,200,60,0.25)]',
  },
};

export function houseTheme(name: string | null | undefined) {
  if (name && HOUSE_THEME[name]) return HOUSE_THEME[name];
  return {
    gradient: 'from-night-800 via-night-850 to-night-900',
    text: 'text-gold-300',
    border: 'border-gold-500/30',
    glow: 'shadow-[0_0_30px_rgba(211,166,37,0.2)]',
  };
}

export function difficultyColor(difficulty: string): string {
  switch (difficulty) {
    case 'Easy':
      return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    case 'Medium':
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    case 'Hard':
      return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
    default:
      return 'text-slate-400 bg-slate-500/10 border-slate-500/30';
  }
}

export function verdictColor(verdict: string): string {
  switch (verdict) {
    case 'Accepted':
      return 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/30';
    case 'Wrong Answer':
      return 'text-rose-400 bg-rose-500/10 border border-rose-500/30';
    case 'Time Limit Exceeded':
      return 'text-amber-400 bg-amber-500/10 border border-amber-500/30';
    case 'Runtime Error':
      return 'text-orange-400 bg-orange-500/10 border border-orange-500/30';
    case 'Compilation Error':
      return 'text-purple-300 bg-purple-500/10 border border-purple-400/30';
    default:
      return 'text-slate-400 bg-slate-500/10 border border-slate-500/30';
  }
}
