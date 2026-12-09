export interface House {
  id: string;
  name: string;
  motto: string;
  description: string;
  color_primary: string;
  color_secondary: string;
  emblem: string;
  total_points: number;
}

export interface Profile {
  id: string;
  username: string;
  house_id: string | null;
  points: number;
  xp: number;
  problems_solved: number;
  streak: number;
  last_solved_date: string | null;
  is_admin: boolean;
  created_at: string;
  houses?: House | null;
}

export interface Problem {
  id: string;
  slug: string;
  cf_id: string | null;
  title: string;
  rating: number;
  difficulty: string;
  tags: string[];
  points: number;
  description: string;
  sample_input: string;
  sample_output: string;
  source: string;
  url: string | null;
  popularity: number;
}

export interface Submission {
  id: string;
  user_id: string;
  problem_id: string;
  contest_id: string | null;
  battle_id: string | null;
  language: string;
  code: string;
  verdict: string;
  runtime_ms: number | null;
  created_at: string;
  problems?: { title: string; slug: string } | null;
}

export interface Contest {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  created_by: string | null;
  created_at: string;
  contest_problems?: { problem_id: string; position: number; problems?: Problem }[];
  contest_participants?: { user_id: string; score: number; profiles?: Partial<Profile> }[];
}

export interface Battle {
  id: string;
  challenger_id: string;
  opponent_id: string | null;
  problem_id: string;
  status: string;
  winner_id: string | null;
  created_at: string;
  problems?: Problem | null;
  battle_participants?: { user_id: string; solved: boolean; solved_at: string | null; profiles?: { username: string } }[];
}

export interface Achievement {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  requirement_type: string;
  requirement_value: number;
}

export interface UserAchievement {
  user_id: string;
  achievement_id: string;
  earned_at: string;
  achievements?: Achievement;
}
