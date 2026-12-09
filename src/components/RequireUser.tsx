import { Navigate } from 'react-router-dom';
import { useUser } from '@/lib/user';
import { Spinner } from './States';

export function RequireUser({ children }: { children: React.ReactNode }) {
  const { profile, needsProfile, loading } = useUser();
  if (loading) return <Spinner label="Consulting the sorting hat..." />;
  if (!profile && !needsProfile) return <Navigate to="/signin" replace />;
  if (needsProfile) return <Navigate to="/sorting" replace />;
  return <>{children}</>;
}
