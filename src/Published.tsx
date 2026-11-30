import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Shell } from "./Shell";
import { useAuth } from "./auth";
import { db } from "./db";
import { requestSync } from "./sync";
import {
  getIsMinor, getPublished, listGroups, listPublished, myPublished, publishProject, reportUser, unpublishProject,
  type Group, type MyPublished, type Published, type PublishedFull,
} from "./community";

const lang = (l: string) => (l === "python" ? "Python" : "JavaScript");
const when = (iso: string) => new Date(iso).toLocaleDateString();

/* Share panel shown under a project's editor */
export function SharePanel({ projectId, name, language, getCode }: { projectId: string; name: string; language: string; getCode: () => string }) {
  const { user } = useAuth();
  const [minor, setMinor] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [mine, setMine] = useState<MyPublished | null>(null);
  const [title, setTitle] = useState(name);
  const [desc, setDesc] = useState("");
  const [audience, setAudience] = useState<"members" | "group">("group");
  const [groupId, setGroupId] = useState("");
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [m, g, p] = await Promise.all([getIsMinor(), listGroups(), myPublished()]);
        setMinor(m); setGroups(g);
        const cur = p.find((x) => x.source_project === projectId) ?? null;
        setMine(cur);
        if (cur) { setTitle(cur.title); setDesc(cur.description); setAudience(cur.audience); setGroupId(cur.group_id ?? g[0]?.id ?? ""); }
        else { setAudience(m ? "group" : "members"); setGroupId(g[0]?.id ?? ""); }
      } catch { /* offline: the panel stays usable once online */ }
    })();
  }, [user?.id, projectId]);

  async function publish(e: FormEvent) {
    e.preventDefault();
    setMsg(""); setNote(""); setBusy(true);
    try {
      await publishProject({ source: projectId, title, description: desc, language, code: getCode(), audience, group: audience === "group" ? groupId : null });
      setMine((await myPublished()).find((x) => x.source_project === projectId) ?? null);
      setNote(mine ? "Your published copy is updated." : "Published.");
    } catch (err) { setMsg((err as Error).message || "Could not publish. Check your internet connection."); }
    setBusy(false);
  }
  async function unpublish() {
    setMsg(""); setNote("");
    try { await unpublishProject(projectId); setMine(null); setNote("Unpublished."); }
    catch { setMsg("Could not unpublish. Check your internet connection."); }
  }

  if (!user) return <details className="panel share"><summary>Share this project</summary><p className="muted">Sign in to share your work with other members.</p></details>;

  return (
    <details className="panel share">
      <summary>Share this project{mine ? " (published)" : ""}</summary>
      <form onSubmit={publish} className="col" style={{ marginTop: 14 }}>
        <p className="muted small">Sharing publishes a copy of the code as it is now. Other members can read it and copy it to their own projects. You can update or unpublish it at any time.</p>
        <div className="field"><label htmlFor="pt">Title</label><input id="pt" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="field"><label htmlFor="pd">Description</label><input id="pd" maxLength={300} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What does it do?" /></div>
        <div className="field"><label htmlFor="pa">Who can see it</label>
          <select id="pa" value={audience} onChange={(e) => setAudience(e.target.value as "members" | "group")}>
            <option value="members" disabled={minor}>Everyone who is signed in{minor ? " (members 18 and over)" : ""}</option>
            <option value="group">A group I am in</option>
          </select></div>
        {audience === "group" && (groups.length === 0
          ? <p className="status warn">You are not in a group yet. Join one from Collaboration first.</p>
          : <div className="field"><label htmlFor="pg">Group</label>
              <select id="pg" value={groupId} onChange={(e) => setGroupId(e.target.value)}>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>)}
        <div className="row">
          <button disabled={busy || (audience === "group" && !groupId)}>{busy ? "Please wait…" : mine ? "Update published copy" : "Publish"}</button>
          {mine && <button type="button" className="ghost big" onClick={unpublish}>Unpublish</button>}
        </div>
      </form>
      {note && <p role="status" className="note">{note}</p>}
      {msg && <p role="alert" className="alert">{msg}</p>}
    </details>
  );
}

/* Projects tab inside Collaboration */
export function PublishedList({ ownerFilter, onClearOwner }: { ownerFilter: string | null; onClearOwner: () => void }) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [scope, setScope] = useState("members");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Published[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => { listGroups().then(setGroups).catch(() => {}); }, []);
  const load = useCallback(async () => {
    try { setItems(await listPublished(scope === "members" ? "members" : "group", scope === "members" ? null : scope, q)); setMsg(""); }
    catch { setMsg("Could not load projects. Check your internet connection."); }
  }, [scope, q]);
  useEffect(() => { const t = window.setTimeout(() => void load(), 350); return () => window.clearTimeout(t); }, [load]);

  const shown = ownerFilter ? items.filter((p) => p.owner === ownerFilter) : items;
  return (
    <>
      <div className="row">
        <select value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Whose projects">
          <option value="members">Shared with everyone</option>
          {groups.map((g) => <option key={g.id} value={g.id}>Group: {g.name}</option>)}
        </select>
        <input className="search" style={{ margin: 0 }} type="search" placeholder="Search projects" aria-label="Search projects" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {ownerFilter && <p className="status ok">Showing one member's projects. <a href="#" onClick={(e) => { e.preventDefault(); onClearOwner(); }}>Show everyone's</a></p>}
      {msg && <p role="alert" className="alert">{msg}</p>}
      {shown.length === 0 && !msg && <p className="empty">No published projects here yet.</p>}
      <ul className="people">
        {shown.map((p) => (
          <li key={p.id} className="panel">
            <div className="pinfo">
              <b>{p.title}</b>
              {p.description && <span>{p.description}</span>}
              <span className="rmeta"><span className={`chip ${p.language}`}>{lang(p.language)}</span><span className="date">by {p.owner_name}</span><span className="date">{when(p.published_at)}</span></span>
            </div>
            <div className="ractions"><Link to={`/published/${p.id}`} className="btn-outline">View</Link></div>
          </li>
        ))}
      </ul>
    </>
  );
}

/* One published project: read the code, copy it, report it */
export function PublishedView() {
  const { id = "" } = useParams();
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [p, setP] = useState<PublishedFull | null | undefined>(undefined);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    getPublished(id).then(setP).catch(() => { setP(null); setMsg("Could not load this project. Check your internet connection."); });
  }, [id, user?.id]);

  async function copy() {
    if (!p || !user) return;
    const newId = crypto.randomUUID();
    await db.projects.add({ id: newId, name: `${p.title} (from ${p.owner_name})`, language: p.language, code: p.code, updatedAt: Date.now(), userId: user.id, dirty: 1 });
    requestSync();
    navigate(`/p/${newId}`);
  }
  async function report() {
    if (!p) return;
    const r = window.prompt("Why are you reporting this project?");
    if (!r || !r.trim()) return;
    try { await reportUser(p.owner, `Project "${p.title}" (${p.id}): ${r}`); setMsg("Thank you. We will review your report."); }
    catch { setMsg("Could not send the report. Check your internet connection."); }
  }

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (!user) return <Shell><div className="panel account"><h2>Published project</h2><p>Sign in to view shared projects.</p><Link to="/account" className="cta">Sign in</Link></div></Shell>;
  if (p === undefined) return <Shell><p className="muted">Loading…</p></Shell>;
  if (p === null) return <Shell><h1>Project not found</h1>{msg && <p className="alert">{msg}</p>}<Link to="/collaboration">Back to Collaboration</Link></Shell>;

  return (
    <Shell>
      <Link to="/collaboration" className="back">Back to Collaboration</Link>
      <div className="bench">
        <h1>{p.title}</h1>
        <span className={`chip ${p.language}`}>{lang(p.language)}</span>
      </div>
      <p className="muted">by {p.owner_name} · {when(p.published_at)}{p.group_name ? ` · shared with ${p.group_name}` : ""}</p>
      {p.description && <p>{p.description}</p>}
      <p className="status warn">This code was written by another member. Read it first, and only run it if you trust it.</p>
      <pre className="viewer" style={{ maxHeight: 480 }}>{p.code}</pre>
      <div className="actions">
        <button onClick={copy}>Copy to my projects</button>
        <button className="ghost big" onClick={report}>Report</button>
      </div>
      {msg && <p role="status" className="note">{msg}</p>}
    </Shell>
  );
}
