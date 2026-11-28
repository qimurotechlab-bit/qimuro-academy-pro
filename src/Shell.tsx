import { Link } from "react-router-dom";
import { useAuth } from "./auth";

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useAuth();
  return (
    <>
      <header className="bar">
        <Link to="/" className="brand"><span className="mark">Q</span><span>Qimuro <span className="brand-sub">Academy Pro</span></span></Link>
        <nav className="nav"><Link to="/learn">Learn</Link><Link to="/">Projects</Link>{isAdmin && <Link to="/admin">Admin</Link>}</nav>
        <Link to="/account" className={user ? "pill" : "btn-outline"}>{user ? user.email : "Sign in"}</Link>
      </header>
      <main>{children}</main>
      <footer>Your work is always saved on this device first. Signed-in accounts also sync online. <Link to="/privacy">Privacy notice</Link></footer>
    </>
  );
}
