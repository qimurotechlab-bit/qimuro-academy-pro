import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "./Shell";
import { useAuth } from "./auth";
import { blockUser, getIsMinor, getMyProfile, listLinks, removeLink, reportUser, searchPeople, sendNudge, type Link as Conn, type Person } from "./community";

type State = "loading" | "noprofile" | "minor" | "ready";

export function Collaboration() {
  const { user, ready } = useAuth();
  const [tab, setTab] = useState<"people" | "connections">("people");
  const [state, setState] = useState<State>("loading");
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [conns, setConns] = useState<Conn[]>([]);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");

  const flash = (m: string) => setMsg(m.replace(/^.*?:\s*/, ""));

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        if (await getIsMinor()) return setState("minor");
        if (!(await getMyProfile())) return setState("noprofile");
        setState("ready");
      } catch { setMsg("Could not load. Check your internet connection."); setState("ready"); }
    })();
  }, [user?.id]);

  const load = useCallback(async () => {
    try {
      setPeople(await searchPeople(q));
      setConns((await listLinks()).filter((c) => c.status === "accepted"));
    } catch { setMsg("Could not load. Check your internet connection."); }
  }, [q]);
  useEffect(() => {
    if (state !== "ready") return;
    const t = window.setTimeout(() => void load(), 350);
    return () => window.clearTimeout(t);
  }, [state, load]);

  async function act(fn: () => Promise<unknown>, done?: string) {
    setMsg(""); setNote("");
    try { await fn(); if (done) setNote(done); await load(); } catch (e) { flash((e as Error).message); }
  }

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (!user) return <Shell><div className="panel account"><h2>Collaboration</h2><p>Sign in to find and connect with other learners.</p><Link to="/account" className="cta">Sign in</Link></div></Shell>;
  if (state === "loading") return <Shell><p className="muted">Loading…</p></Shell>;
  if (state === "minor") return (
    <Shell><h1 className="page-title">Collaboration</h1>
      <div className="panel account"><h2>Coming soon for you</h2>
        <p>To keep young learners safe, the People directory is for members aged 18 and over. Under-18s will connect with classmates and mentors through groups, which are on the way.</p></div></Shell>);
  if (state === "noprofile") return (
    <Shell><h1 className="page-title">Collaboration</h1>
      <div className="panel account"><h2>Create your profile first</h2>
        <p>Add a display name, and choose whether to appear in the directory, so people know who they are connecting with.</p>
        <Link to="/settings" className="cta">Open settings</Link></div></Shell>);

  return (
    <Shell>
      <h1 className="page-title">Collaboration</h1>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "people"} className={tab === "people" ? "on" : ""} onClick={() => setTab("people")}>People</button>
        <button role="tab" aria-selected={tab === "connections"} className={tab === "connections" ? "on" : ""} onClick={() => setTab("connections")}>My connections ({conns.length})</button>
      </div>
      {msg && <p role="alert" className="alert">{msg}</p>}
      {note && <p role="status" className="note">{note}</p>}

      {tab === "people" && (
        <>
          <input className="search" type="search" placeholder="Search by name, skill or place" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} />
          <p className="muted small">Members who chose to appear in the directory. Only signed-in members can see it.</p>
          {people.length === 0 && <p className="empty">No one to show yet. Try a different search.</p>}
          <ul className="people">
            {people.map((p) => (
              <li key={p.user_id} className="panel">
                <div className="pinfo">
                  <b>{p.display_name}</b>
                  {p.headline && <span>{p.headline}</span>}
                  {p.location && <span className="muted">{p.location}</span>}
                  {p.skills.length > 0 && <span className="skills">{p.skills.map((s) => <span key={s} className="chip todo">{s}</span>)}</span>}
                </div>
                <div className="ractions">
                  {p.relation === "none" && <button onClick={() => act(() => sendNudge(p.user_id), `Nudge sent to ${p.display_name}.`)}>Connect</button>}
                  {p.relation === "sent" && <span className="chip todo">Request sent</span>}
                  {p.relation === "received" && <Link to="/notifications" className="btn-outline">Respond</Link>}
                  {p.relation === "connected" && <span className="chip done">Connected</span>}
                  <button className="ghost" onClick={() => { if (confirm(`Block ${p.display_name}? You will no longer see each other.`)) void act(() => blockUser(p.user_id)); }}>Block</button>
                  <button className="ghost" onClick={() => { const r = window.prompt(`Why are you reporting ${p.display_name}?`); if (r && r.trim()) void act(() => reportUser(p.user_id, r), "Thank you. We will review your report."); }}>Report</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "connections" && (
        <>
          {conns.length === 0 && <p className="empty">No connections yet. Send a nudge from the People tab.</p>}
          <ul className="people">
            {conns.map((c) => (
              <li key={c.id} className="panel">
                <div className="pinfo"><b>{c.display_name}</b>{c.headline && <span>{c.headline}</span>}</div>
                <div className="ractions"><button className="ghost" onClick={() => { if (confirm(`Remove ${c.display_name} from your connections?`)) void act(() => removeLink(c.other)); }}>Remove</button></div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Shell>
  );
}
