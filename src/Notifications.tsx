import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "./Shell";
import { useAuth } from "./auth";
import { listLinks, removeLink, respond, type Link as Conn } from "./community";

export function Notifications() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState<Conn[] | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try { setItems((await listLinks()).filter((c) => c.status === "pending")); }
    catch { setMsg("Could not load. Check your internet connection."); setItems([]); }
  }, []);
  useEffect(() => { if (user) void load(); }, [user?.id, load]);

  async function run(fn: () => Promise<unknown>) {
    setMsg("");
    try { await fn(); await load(); } catch { setMsg("That did not work. Check your internet connection and try again."); }
  }

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (!user) return <Shell><div className="panel account"><h2>Notifications</h2><p>Sign in to see requests from other members.</p><Link to="/account" className="cta">Sign in</Link></div></Shell>;
  const incoming = (items ?? []).filter((c) => c.direction === "incoming");
  const outgoing = (items ?? []).filter((c) => c.direction === "outgoing");

  return (
    <Shell>
      <h1 className="page-title">Notifications</h1>
      {msg && <p role="alert" className="alert">{msg}</p>}
      <h2 className="section">Requests to connect</h2>
      {items && incoming.length === 0 && <p className="empty">No requests right now.</p>}
      <ul className="people">
        {incoming.map((c) => (
          <li key={c.id} className="panel">
            <div className="pinfo"><b>{c.display_name}</b>{c.headline && <span>{c.headline}</span>}<span className="muted">wants to connect with you</span></div>
            <div className="ractions">
              <button onClick={() => run(() => respond(c.id, true))}>Accept</button>
              <button className="ghost" onClick={() => run(() => respond(c.id, false))}>Decline</button>
            </div>
          </li>
        ))}
      </ul>
      {outgoing.length > 0 && <>
        <h2 className="section">Requests you sent</h2>
        <ul className="people">
          {outgoing.map((c) => (
            <li key={c.id} className="panel">
              <div className="pinfo"><b>{c.display_name}</b><span className="muted">Waiting for a reply</span></div>
              <div className="ractions"><button className="ghost" onClick={() => run(() => removeLink(c.other))}>Cancel request</button></div>
            </li>
          ))}
        </ul>
      </>}
    </Shell>
  );
}
