import { Routes, Route, Navigate } from 'react-router-dom';
import { UserProvider } from '@/lib/user';
import { RequireUser } from '@/components/RequireUser';
import Landing from '@/pages/Landing';
import Enter from '@/pages/Enter';
import SignIn, { SignUp } from '@/pages/Auth';
import AuthCallback from '@/pages/AuthCallback';
import Sorting from '@/pages/Sorting';
import Dashboard from '@/pages/Dashboard';
import ProblemLibrary from '@/pages/ProblemLibrary';
import Workspace from '@/pages/Workspace';
import Houses from '@/pages/Houses';
import Leaderboard from '@/pages/Leaderboard';
import Contests from '@/pages/Contests';
import ContestDetail from '@/pages/ContestDetail';
import Battles from '@/pages/Battles';
import BattleDetail from '@/pages/BattleDetail';
import Profile from '@/pages/Profile';
import Learn from '@/pages/Learn';

export default function App() {
  return (
    <UserProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/enter" element={<Enter />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/sorting" element={<RequireUser><Sorting /></RequireUser>} />
        <Route path="/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
        <Route path="/problems" element={<RequireUser><ProblemLibrary /></RequireUser>} />
        <Route path="/workspace/:slug" element={<RequireUser><Workspace /></RequireUser>} />
        <Route path="/houses" element={<RequireUser><Houses /></RequireUser>} />
        <Route path="/leaderboard" element={<RequireUser><Leaderboard /></RequireUser>} />
        <Route path="/contests" element={<RequireUser><Contests /></RequireUser>} />
        <Route path="/contests/:id" element={<RequireUser><ContestDetail /></RequireUser>} />
        <Route path="/battles" element={<RequireUser><Battles /></RequireUser>} />
        <Route path="/battles/:id" element={<RequireUser><BattleDetail /></RequireUser>} />
        <Route path="/profile/:username" element={<RequireUser><Profile /></RequireUser>} />
        <Route path="/learn" element={<RequireUser><Learn /></RequireUser>} />
        <Route path="/learn/:trackSlug" element={<RequireUser><Learn /></RequireUser>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </UserProvider>
  );
}
