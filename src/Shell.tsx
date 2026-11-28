import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "./auth";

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
  account: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  admin: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
};

function Item({ to, icon, end, children }: { to: string; icon: keyof typeof icons; end?: boolean; children: ReactNode }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => (isActive ? "active" : "")}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[icon]}</svg>
      {children}
    </NavLink>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { user, isAdmin } = useAuth();
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="app">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side${open ? " open" : ""}`}>
        <Link to="/" className="sidebrand"><span className="mark">Q</span><span><b>QIMURO</b><small>Academy Pro</small></span></Link>
        <nav aria-label="Main">
          <Item to="/" icon="dashboard" end>Dashboard</Item>
          <Item to="/projects" icon="projects">My Projects</Item>
          <Item to="/pathways" icon="pathways">Engineering Pathways</Item>
          <Item to="/resources" icon="resources">Resources</Item>
          <Item to="/account" icon="account">Account</Item>
          {isAdmin && <Item to="/admin" icon="admin">Admin</Item>}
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
