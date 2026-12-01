import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import { pendingCount } from "./community";

const useOnline = () => {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
};

const icons = {
  dashboard: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></>,
  projects: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  pathways: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>,
  resources: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>,
  collaboration: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  notifications: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
  settings: <><line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" /></>,
  account: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  admin: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
};

function Item({ to, icon, end, badge, children }: { to: string; icon: keyof typeof icons; end?: boolean; badge?: number; children: ReactNode }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => (isActive ? "active" : "")}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[icon]}</svg>
      {children}
      {!!badge && <span className="badge" aria-label={`${badge} new`}>{badge}</span>}
    </NavLink>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { user, isAdmin, isAdminAccount } = useAuth();
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  const [pending, setPending] = useState(0);
  useEffect(() => {
    if (!user) { setPending(0); return; }
    let live = true;
    const load = () => pendingCount().then((n) => { if (live) setPending(n); }).catch(() => {});
    load();
    const t = window.setInterval(load, 60000);
    return () => { live = false; window.clearInterval(t); };
  }, [user?.id, pathname]);

  return (
    <div className="app">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side${open ? " open" : ""}`}>
        <Link to="/" className="sidebrand"><span className="mark">Q</span><span><b>QIMURO</b><small>Academy Pro</small></span></Link>
        <nav aria-label="Main">
          <div className="navgroup" role="group" aria-labelledby="g-overview">
            <p className="navlabel" id="g-overview">Overview</p>
            <Item to="/" icon="dashboard" end>Dashboard</Item>
          </div>
          <div className="navgroup" role="group" aria-labelledby="g-learning">
            <p className="navlabel" id="g-learning">Learning &amp; Development</p>
            <Item to="/pathways" icon="pathways">Engineering Pathways</Item>
            <Item to="/projects" icon="projects">My Projects</Item>
            <Item to="/resources" icon="resources">Resources</Item>
          </div>
          <div className="navgroup" role="group" aria-labelledby="g-community">
            <p className="navlabel" id="g-community">Community</p>
            <Item to="/collaboration" icon="collaboration">Collaboration</Item>
            <Item to="/notifications" icon="notifications" badge={pending}>Notifications</Item>
          </div>
          <div className="navgroup" role="group" aria-labelledby="g-account">
            <p className="navlabel" id="g-account">Account</p>
            <Item to="/account" icon="account">Account</Item>
            <Item to="/settings" icon="settings">Settings</Item>
          </div>
          {(isAdmin || isAdminAccount) && (
            <div className="navgroup" role="group" aria-labelledby="g-admin">
              <p className="navlabel" id="g-admin">Administration</p>
              <Item to="/admin" icon="admin">Admin</Item>
            </div>
          )}
        </nav>
      </aside>
      <div className="maincol">
        <header className="topbar">
          <button className="menu" aria-label="Open menu" onClick={() => setOpen(!open)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
          </button>
          <span className="spacer" />
          <span className={`conn ${online ? "on" : "off"}`}>{online ? "Connected" : "Offline"}</span>
          <Link to="/account" className={user ? "pill" : "btn-outline"}>{user ? user.email : "Sign in"}</Link>
        </header>
        <main>{children}</main>
        <footer>Your work is always saved on this device first. Signed-in accounts also sync online. <Link to="/privacy">Privacy notice</Link></footer>
      </div>
    </div>
  );
}
