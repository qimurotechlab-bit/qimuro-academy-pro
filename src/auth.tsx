import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { adoptLocalProjects, requestSync, setSyncUser } from "./sync";

const Ctx = createContext<{ user: User | null; ready: boolean; isAdmin: boolean }>({ user: null, ready: false, isAdmin: false });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setUser(s?.user ?? null);
      if (event === "PASSWORD_RECOVERY") navigate("/reset");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = user?.id ?? null;
  useEffect(() => {
    setSyncUser(uid);
    setAdmin(false);
    if (!uid) return;
    supabase.rpc("is_admin").then(({ data }) => setAdmin(data === true));
    void adoptLocalProjects(uid).then(requestSync);
    const onVisible = () => { if (document.visibilityState === "visible") requestSync(); };
    const interval = window.setInterval(requestSync, 60_000);
    window.addEventListener("online", requestSync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("online", requestSync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [uid]);

  return <Ctx.Provider value={{ user, ready, isAdmin }}>{children}</Ctx.Provider>;
}
