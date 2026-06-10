import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// ✅ Create Supabase client with auto-refresh and session persistence
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// ✅ Create context
const SupabaseContext = createContext();

export const SupabaseProvider = ({ children }) => {
  const [user, setUser] = useState(null);         // Authenticated user
  const [userProfile, setUserProfile] = useState(null); // From public.users
  const [loading, setLoading] = useState(true);   // App-wide loading state

  useEffect(() => {
    const getSessionAndProfile = async () => {
      setLoading(true);
      const { data: { session }, error } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', currentUser.id)
          .single();

        if (!profileError) {
          setUserProfile(profileData);
        } else {
          console.error('Profile load error:', profileError.message);
        }
      }

      setLoading(false);
    };

    getSessionAndProfile();

    // ✅ Listen to all auth events (sign-in, sign-out, refresh)
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        supabase
          .from('users')
          .select('*')
          .eq('id', currentUser.id)
          .single()
          .then(({ data, error }) => {
            if (!error) setUserProfile(data);
          });
      } else {
        setUserProfile(null);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  return (
    <SupabaseContext.Provider value={{ supabase, user, userProfile, loading }}>
      {children}
    </SupabaseContext.Provider>
  );
};

// ✅ Hook for easy access
export const useSupabase = () => {
  const context = useContext(SupabaseContext);
  if (!context) {
    throw new Error('useSupabase must be used within a SupabaseProvider');
  }
  return context;
};
