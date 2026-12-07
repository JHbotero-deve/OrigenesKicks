"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type DbUser = { id: string; email: string; name: string; role: string };

type AuthContextType = {
  user: User | null;
  dbUser: DbUser | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  dbUser: null,
  session: null,
  isLoading: true,
  signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchDbUser = async () => {
      try {
        const response = await fetch("/api/user", { cache: "no-store" });
        if (!response.ok) {
          if (isMounted) setDbUser(null);
          return null;
        }
        const data = await response.json();
        if (isMounted) setDbUser(data);
        return data as DbUser;
      } catch {
        if (isMounted) setDbUser(null);
        return null;
      }
    };

    const initializeSession = async () => {
      try {
        await fetchDbUser();

        if (supabase) {
          const {
            data: { session: currentSession },
          } = await supabase.auth.getSession();

          if (!isMounted) return;
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
        }
      } catch {
        if (isMounted) {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    const handleOnline = async () => {
      if (isMounted) await fetchDbUser();
    };

    void initializeSession();
    window.addEventListener("online", handleOnline);

    const subscription = supabase
      ? supabase.auth.onAuthStateChange(async (_event, nextSession) => {
          if (!isMounted) return;
          setSession(nextSession);
          setUser(nextSession?.user ?? null);
          await fetchDbUser();
          if (isMounted) setIsLoading(false);
        }).data.subscription
      : null;

    return () => {
      isMounted = false;
      window.removeEventListener("online", handleOnline);
      subscription?.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setSession(null);
    setDbUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, dbUser, session, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
