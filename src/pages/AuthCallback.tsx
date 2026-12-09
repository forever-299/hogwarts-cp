import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Spinner } from '@/components/States';

// OAuth redirect target: exchanges the code for a session, then routes on.
export default function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        navigate('/signin', { replace: true });
        return;
      }
      // Google sign-ups need a student profile + sorting before the dashboard.
      const { data: existing } = await supabase
        .from('profiles')
        .select('id, house_id')
        .eq('auth_user_id', data.session.user.id)
        .maybeSingle();
      if (!existing) navigate('/sorting', { replace: true });
      else if (!existing.house_id) navigate('/sorting', { replace: true });
      else navigate('/dashboard', { replace: true });
    })();
  }, [navigate]);

  return <Spinner label="Confirming your credentials..." />;
}
