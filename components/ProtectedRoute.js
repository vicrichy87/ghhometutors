import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const router = useRouter();
  const [state, setState] = useState({ loading: true, user: null, profile: null });

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;

      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!active) return;

      if (!profile) {
        router.replace('/login');
        return;
      }

      if (profile.is_active === false) {
        await supabase.auth.signOut();
        router.replace('/login?suspended=1');
        return;
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(profile.role)) {
        router.replace(`/dashboard/${profile.role}`);
        return;
      }

      setState({ loading: false, user, profile });
    }

    checkAuth();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace('/login');
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [router, allowedRoles]);

  if (state.loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm font-medium text-slate-600">
        Loading workspace...
      </div>
    );
  }

  return children({ user: state.user, profile: state.profile });
}
