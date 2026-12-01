import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { adoptLocalProjects, requestSync, setSyncUser } from "./sync";

const Ctx = createContext<{ user: User | null; ready: boolean; isAdmin: boolean; isAdminAccount: boolean }>({ user: null, ready: false, isAdmin: false, isAdminAccount: false });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setAdmin] = useState(false);
  const [isAdminAccount, setAdminAccount] = useState(false);
  const navigate = useNavigate();

  // isAdmin needs the second step (when the account has it); isAdminAccount only says the account is an admin.
  const checkAdmin = useCallback(() => {
    supabase.rpc("is_admin").then(({ data }) => setAdmin(data === true));
    supabase.rpc("is_admin_account").then(({ data }) => setAdminAccount(data === true));
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setUser(s?.user ?? null);
      if (event === "PASSWORD_RECOVERY") navigate("/reset");
      if (event === "MFA_CHALLENGE_VERIFIED" || event === "TOKEN_REFRESHED") window.setTimeout(checkAdmin, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [checkAdmin]);

  const uid = user?.id ?? null;
  useEffect(() => {
    setSyncUser(uid);
    setAdmin(false);
    setAdminAccount(false);
    if (!uid) return;
    checkAdmin();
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
  }, [uid, checkAdmin]);

  return <Ctx.Provider value={{ user, ready, isAdmin, isAdminAccount }}>{children}</Ctx.Provider>;
}
