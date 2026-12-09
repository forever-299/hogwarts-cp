import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Spinner } from '@/components/States';

// Legacy entry path: route into the real auth flow.
export default function Enter() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/sorting', { replace: true });
      else navigate('/signin', { replace: true });
    });
  }, [navigate]);

  return <Spinner label="Consulting the sorting hat..." />;
}
