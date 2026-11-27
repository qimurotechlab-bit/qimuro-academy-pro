import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, starter, type Lang } from "./db";
import { PY_BASE, run, type Out } from "./runner";
import { Editor } from "./Editor";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import { requestSync, signOutSafely } from "./sync";

function Shell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <>
      <header className="bar">
        <Link to="/"><b>QIMURO</b> Academy Pro</Link>
        <Link to="/account" className="muted">{user ? user.email : "Sign in"}</Link>
      </header>
      <main>{children}</main>
      <footer>Your work is always saved on this device first. Signed-in accounts also sync online.</footer>
    </>
  );
}

function OfflineStatus() {
  const [state, setState] = useState<"checking" | "ready" | "missing" | "loading">("checking");
  const check = () =>
    ("caches" in window ? caches.match(PY_BASE + "pyodide.js") : Promise.resolve(undefined))
      .then((hit) => setState(hit ? "ready" : "missing"))
      .catch(() => setState("missing"));
  useEffect(() => { void check(); }, []);
  if (state === "checking") return null;
  if (state === "ready") return <p className="muted">Python is saved on this device and works offline.</p>;
  return (
    <p className="muted">
      Python is not saved for offline use yet (about 10 MB, downloaded once).{" "}
      <button className="ghost" disabled={state === "loading"} onClick={() => {
        setState("loading");
        run("python", "pass", () => {}, () => void check());
      }}>{state === "loading" ? "Downloading…" : "Download for offline use"}</button>
    </p>
  );
}

function Home() {
  const { user, ready } = useAuth();
  const uid = user?.id;
  const projects = useLiveQuery(
    () => db.projects.orderBy("updatedAt").reverse().filter((p) => !p.deletedAt && p.userId === uid).toArray(),
    [uid],
  );
  const pending = useLiveQuery(
    () => (uid ? db.projects.where("dirty").equals(1).and((p) => p.userId === uid).count() : 0), [uid]);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [lang, setLang] = useState<Lang>("python");

  async function create(e: FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    const id = crypto.randomUUID();
    await db.projects.add({ id, name: n, language: lang, code: starter[lang], updatedAt: Date.now(), userId: uid, dirty: 1 });
    requestSync();
    navigate(`/p/${id}`);
  }

  return (
    <Shell>
      <h1>My projects</h1>
      {ready && (user
        ? <p className="muted">{pending ? `${pending} change${pending === 1 ? "" : "s"} waiting to sync.` : "All changes saved to your account."}</p>
        : <p className="muted">You are not signed in, so projects exist only on this device. <Link to="/account">Sign in or create an account</Link> to save them online.</p>)}
      <OfflineStatus />
      <form onSubmit={create} className="row">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" aria-label="Project name" />
        <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language">
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
        </select>
        <button>Create</button>
      </form>
      {ready && projects?.length === 0 && <p className="muted">No projects yet. Create your first one above.</p>}
      <ul className="list">
        {projects?.map((p) => (
          <li key={p.id}>
            <Link to={`/p/${p.id}`}>{p.name}</Link>
            <span className="muted">{p.language} · {new Date(p.updatedAt).toLocaleString()}</span>
            <button className="ghost" onClick={() => {
              if (!confirm(`Delete "${p.name}"?`)) return;
              if (uid) db.projects.update(p.id, { deletedAt: Date.now(), updatedAt: Date.now(), dirty: 1 }).then(requestSync);
              else db.projects.delete(p.id);
            }}>Delete</button>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

function Account() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const res = mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      if (res.error) return setMsg(res.error.message);
      if (mode === "up" && !res.data.session) return setMsg("Check your email and click the confirmation link, then sign in here.");
      navigate("/");
    } catch {
      setMsg("Could not reach the server. Check your internet connection.");
    } finally { setBusy(false); }
  }

  if (user) return (
    <Shell>
      <h1>Account</h1>
      <p>Signed in as <b>{user.email}</b>.</p>
      <p className="muted">Signing out removes your projects from this device. They stay safe in your account and return when you sign in again.</p>
      <button onClick={() => signOutSafely().then(() => navigate("/"))}>Sign out</button>
    </Shell>
  );

  return (
    <Shell>
      <h1>{mode === "in" ? "Sign in" : "Create account"}</h1>
      <form onSubmit={submit} className="col">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" autoComplete="email" />
        <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (at least 8 characters)" aria-label="Password" autoComplete={mode === "in" ? "current-password" : "new-password"} />
        <button disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</button>
      </form>
      {msg && <p role="alert">{msg}</p>}
      <p className="muted">
        {mode === "in" ? "New here? " : "Already have an account? "}
        <a href="#" onClick={(e) => { e.preventDefault(); setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
          {mode === "in" ? "Create an account" : "Sign in"}
        </a>
      </p>
      <p className="muted">Any projects you made on this device while signed out will be added to your account.</p>
    </Shell>
  );
}

function Workspace() {
  const { id = "" } = useParams();
  const { user, ready } = useAuth();
  const project = useLiveQuery(async () => (await db.projects.get(id)) ?? null, [id]);
  const [output, setOutput] = useState<Out[]>([]);
  const [running, setRunning] = useState(false);
  const code = useRef<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const timer = useRef<number>(0);

  if (project === undefined || !ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (project === null || project.deletedAt || project.userId !== user?.id)
    return <Shell><h1>Project not found</h1><Link to="/">Back to projects</Link></Shell>;

  function onChange(v: string) {
    code.current = v;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => db.projects.update(id, { code: v, updatedAt: Date.now(), dirty: 1 }).then(requestSync), 400);
  }

  function runCode() {
    if (!project) return;
    setOutput([]);
    setRunning(true);
    stopRef.current = run(project.language, code.current ?? project.code,
      (o) => setOutput((cur) => [...cur, o]), () => setRunning(false));
  }

  return (
    <Shell>
      <div className="row">
        <h1>{project.name}</h1>
        <span className="muted">{project.language}</span>
        {running
          ? <button onClick={() => stopRef.current?.()}>Stop</button>
          : <button onClick={runCode}>Run</button>}
      </div>
      <Editor key={project.id} value={project.code} language={project.language} onChange={onChange} />
      <pre className="output" aria-live="polite">
        {output.length === 0 ? <span className="muted">{running ? "Running…" : "Output appears here."}</span>
          : output.map((o, i) => <div key={i} className={o.kind}>{o.text}</div>)}
      </pre>
    </Shell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/p/:id" element={<Workspace />} />
      <Route path="/account" element={<Account />} />
      <Route path="*" element={<Shell><h1>Page not found</h1><Link to="/">Back to projects</Link></Shell>} />
    </Routes>
  );
}
