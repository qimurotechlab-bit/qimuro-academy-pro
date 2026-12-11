import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, starter, type Lang } from "./db";
import { PY_BASE, run, type Out } from "./runner";
import { Editor } from "./Editor";
import { Shell } from "./Shell";
import { LessonPage, PathwayCards, PathwayPage, Pathways } from "./Learn";
import { lessons } from "./lessons";
import { resources } from "./resourceList";
import { getIsMinor, listGroups, listLinks } from "./community";
import { Resources } from "./Resources";
import { Collaboration } from "./Collaboration";
import { Notifications } from "./Notifications";
import { Settings } from "./Settings";
import { PublishedView, SharePanel } from "./Published";
import { TwoStep } from "./TwoStep";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import { deleteAccount, requestSync, signOutSafely } from "./sync";
import { Privacy } from "./Privacy";
import { Admin } from "./Admin";
import { NOTICE_VERSION } from "./legal";

function OfflineStatus() {
  const [state, setState] = useState<"checking" | "ready" | "missing" | "loading">("checking");
  const check = () =>
    ("caches" in window ? caches.match(PY_BASE + "pyodide.js") : Promise.resolve(undefined))
      .then((hit) => setState(hit ? "ready" : "missing"))
      .catch(() => setState("missing"));
  useEffect(() => { void check(); }, []);
  if (state === "checking") return null;
  if (state === "ready") return <p className="status ok">Python is saved on this device and works offline.</p>;
  return (
    <p className="status info">
      Python is not saved for offline use yet (about 10 MB, downloaded once).{" "}
      <button className="ghost" disabled={state === "loading"} onClick={() => {
        setState("loading");
        run("python", "pass", () => {}, () => void check());
      }}>{state === "loading" ? "Downloading…" : "Download for offline use"}</button>
    </p>
  );
}

function Dashboard() {
  const { user, ready } = useAuth();
  const uid = user?.id;
  const projects = useLiveQuery(
    () => db.projects.orderBy("updatedAt").reverse().filter((p) => !p.deletedAt && p.userId === uid).limit(3).toArray(), [uid]);
  const pending = useLiveQuery(
    () => (uid ? db.projects.where("dirty").equals(1).and((p) => p.userId === uid).count() : 0), [uid]);
  const progress = useLiveQuery(() => db.progress.toArray(), []);
  const done = new Set((progress ?? []).filter((p) => p.passed).map((p) => p.lessonId));
  const next = lessons.find((l) => !done.has(l.id));
  const doneCount = lessons.filter((l) => done.has(l.id)).length;
  const myProjects = useLiveQuery(() => db.projects.filter((p) => !p.deletedAt && p.userId === uid).count(), [uid]);
  const [savedRes, setSavedRes] = useState(0);
  const [groupCount, setGroupCount] = useState<number | null>(null);
  const [connCount, setConnCount] = useState<number | null>(null);
  useEffect(() => {
    if (!("caches" in window)) return;
    (async () => {
      let n = 0;
      for (const r of resources) if (await caches.match(r.file, { ignoreVary: true })) n++;
      setSavedRes(n);
    })();
  }, []);
  useEffect(() => {
    if (!uid) { setGroupCount(null); setConnCount(null); return; }
    (async () => {
      try {
        setGroupCount((await listGroups()).length);
        if (!(await getIsMinor())) setConnCount((await listLinks()).filter((c) => c.status === "accepted").length);
      } catch { /* offline: those tiles stay hidden */ }
    })();
  }, [uid]);

  return (
    <Shell>
      <section className="hero">
        <h1>Build real technology, on any device.</h1>
        <p className="lead">Learn, build and run code right here. Your work saves on your device first, so it keeps working without internet.</p>
        {next
          ? <Link to={`/learn/${next.id}`} className="cta">{done.size ? "Continue learning" : "Start learning"}</Link>
          : <Link to="/pathways" className="cta">Explore pathways</Link>}
      </section>
      {ready && (user
        ? <p className="status ok">{pending ? `${pending} change${pending === 1 ? "" : "s"} waiting to sync` : "Everything is saved to your account"}</p>
        : <p className="status warn">Your work is saved on this device only. <Link to="/account">Sign in</Link> to keep it safe online.</p>)}
      <h2 className="section">Your progress</h2>
      <div className="tiles">
        <div className="tile"><b>{doneCount}</b><span>of {lessons.length} lessons complete</span></div>
        <div className="tile"><b>{myProjects ?? 0}</b><span>{myProjects === 1 ? "project" : "projects"}</span></div>
        <div className="tile"><b>{savedRes}</b><span>of {resources.length} resources saved offline</span></div>
        {groupCount !== null && <div className="tile"><b>{groupCount}</b><span>{groupCount === 1 ? "group" : "groups"}</span></div>}
        {connCount !== null && <div className="tile"><b>{connCount}</b><span>{connCount === 1 ? "connection" : "connections"}</span></div>}
      </div>
      <div className="progressbar" role="progressbar" aria-label="Lessons completed" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={doneCount}><i style={{ width: `${Math.round((100 * doneCount) / lessons.length)}%` }} /></div>
      <h2 className="section">Engineering pathways</h2>
      <PathwayCards />
      <h2 className="section">Recent projects</h2>
      {ready && projects?.length === 0 && <p className="empty">No projects yet. <Link to="/projects">Start your first project.</Link></p>}
      <ul className="list">
        {projects?.map((p) => (
          <li key={p.id}>
            <Link to={`/p/${p.id}`}>{p.name}</Link>
            <span className={`chip ${p.language}`}>{p.language === "python" ? "Python" : "JavaScript"}</span>
            <span className="date">{new Date(p.updatedAt).toLocaleDateString()}</span>
          </li>
        ))}
      </ul>
      {!!projects?.length && <p><Link to="/projects">All projects</Link></p>}
    </Shell>
  );
}

function Projects() {
  const { user, ready } = useAuth();
  const uid = user?.id;
  const projects = useLiveQuery(
    () => db.projects.orderBy("updatedAt").reverse().filter((p) => !p.deletedAt && p.userId === uid).toArray(), [uid]);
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
      <h1 className="page-title">My projects</h1>
      <form onSubmit={create} className="panel">
        <h2>Start a project</h2>
        <div className="row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" aria-label="Project name" />
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language">
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
          </select>
          <button>Create project</button>
        </div>
      </form>
      <OfflineStatus />
      <h2 className="section">Your projects</h2>
      {ready && projects?.length === 0 && <p className="empty">Nothing here yet. Name your first project above and press Create project.</p>}
      <ul className="list">
        {projects?.map((p) => (
          <li key={p.id}>
            <Link to={`/p/${p.id}`}>{p.name}</Link>
            <span className={`chip ${p.language}`}>{p.language === "python" ? "Python" : "JavaScript"}</span>
            <span className="date">{new Date(p.updatedAt).toLocaleDateString()}</span>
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

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {off ? (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      ) : (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

function PasswordField({ id, label = "Password", value, onChange, autoComplete, hint }:
  { id: string; label?: string; value: string; onChange: (v: string) => void; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input id={id} type={show ? "text" : "password"} required minLength={8} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} />
        <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
          <EyeIcon off={show} />
        </button>
      </div>
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

function Account() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState<string | null>(null); // email we are waiting to be confirmed
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [adult, setAdult] = useState<"yes" | "no" | "">("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [agreed, setAgreed] = useState(false);

  const switchTo = (m: "in" | "up" | "forgot") => { setMode(m); setMsg(""); setNote(""); };
  const offline = "Could not reach the server. Check your internet connection.";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(""); setNote("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset` });
        if (error) return setMsg(error.message);
        return setNote("If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.");
      }
      const minor = adult === "no";
      if (mode === "up" && minor && guardianEmail.trim().toLowerCase() === email.trim().toLowerCase())
        return setMsg("Please enter your parent or guardian's email address, not your own.");
      const res = mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { is_minor: minor, guardian_name: minor ? guardianName.trim() : "", guardian_email: minor ? guardianEmail.trim() : "", notice_version: NOTICE_VERSION },
          },
        });
      if (res.error) {
        if (res.error.message.toLowerCase().includes("not confirmed")) return setSent(email);
        return setMsg(res.error.message);
      }
      if (mode === "up" && !res.data.session) return setSent(email);
      const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal.data?.nextLevel === "aal2" && aal.data.currentLevel !== "aal2") return; // stay here: the code step appears
      navigate("/");
    } catch {
      setMsg(offline);
    } finally { setBusy(false); }
  }

  async function resend() {
    if (!sent) return;
    setBusy(true); setMsg(""); setNote("");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: sent, options: { emailRedirectTo: window.location.origin } });
      if (error) setMsg(error.message); else setNote("Sent again. It can take a minute to arrive.");
    } catch {
      setMsg(offline);
    } finally { setBusy(false); }
  }

  async function removeAccount() {
    const typed = window.prompt("This permanently deletes your account, projects and lesson progress. It cannot be undone. Type DELETE to confirm.");
    if (typed !== "DELETE") return;
    try { await deleteAccount(); navigate("/"); }
    catch { window.alert("Could not delete your account. Check your internet connection and try again."); }
  }

  if (user) return (
    <Shell>
      <div className="panel account">
        <h2>Your account</h2>
        <p>Signed in as <b>{user.email}</b>.</p>
        <p className="muted">Signing out removes your projects and lesson progress from this device. They stay safe in your account and return when you sign in again.</p>
        <button onClick={() => signOutSafely().then(() => navigate("/"))}>Sign out</button>
        <hr className="rule" />
        <TwoStep />
        <hr className="rule" />
        <h3>Delete my account</h3>
        <p className="muted small">This permanently deletes your account, projects and lesson progress. It cannot be undone.</p>
        <button className="stop" onClick={removeAccount}>Delete my account</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <div className="auth">
        <aside className="auth-side">
          <h1>Your projects, on every device.</h1>
          <p>Sign in to keep your work safe online. Everything you build still works offline and syncs when you reconnect.</p>
          <ul>
            <li>Write and run Python and JavaScript</li>
            <li>Keep working without internet after your first visit</li>
            <li>Continue on your phone what you started on a laptop</li>
          </ul>
        </aside>
        <div className="auth-form panel">
          {sent ? (
            <>
              <h2>Check your email</h2>
              <p>We sent a confirmation link to <b>{sent}</b>. Click it to activate your account. You will be signed in automatically.</p>
              <p className="muted small">Can't find it? Look in your spam folder.</p>
              <div className="row">
                <button className="ghost" onClick={resend} disabled={busy}>Resend email</button>
                <button className="ghost" onClick={() => { setSent(null); setMsg(""); setNote(""); }}>Use a different email</button>
              </div>
              {note && <p role="status" className="note">{note}</p>}
              {msg && <p role="alert" className="alert">{msg}</p>}
            </>
          ) : (
            <>
              <h2>{mode === "in" ? "Welcome back" : mode === "up" ? "Create your account" : "Reset your password"}</h2>
              {mode === "forgot" && <p className="muted">Enter your email and we will send you a link to choose a new password.</p>}
              <form onSubmit={submit} className="col">
                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </div>
                {mode !== "forgot" && (
                  <PasswordField id="password" value={password} onChange={setPassword}
                    autoComplete={mode === "in" ? "current-password" : "new-password"}
                    hint={mode === "up" ? "At least 8 characters. Use the eye to check what you typed." : undefined} />
                )}
                {mode === "up" && (
                  <>
                    <fieldset className="field choice">
                      <legend>Are you 18 or older?</legend>
                      <label className="radio"><input type="radio" name="adult" required checked={adult === "yes"} onChange={() => setAdult("yes")} /> Yes</label>
                      <label className="radio"><input type="radio" name="adult" checked={adult === "no"} onChange={() => setAdult("no")} /> No, I am under 18</label>
                    </fieldset>
                    {adult === "no" && (
                      <div className="guardian">
                        <p className="muted small">Learners under 18 need a parent or guardian's agreement. Please enter their details.</p>
                        <div className="field">
                          <label htmlFor="g-name">Parent or guardian's full name</label>
                          <input id="g-name" required value={guardianName} onChange={(e) => setGuardianName(e.target.value)} autoComplete="off" />
                        </div>
                        <div className="field">
                          <label htmlFor="g-email">Parent or guardian's email</label>
                          <input id="g-email" type="email" required value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} autoComplete="off" />
                        </div>
                        <label className="radio">
                          <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                          <span>My parent or guardian has read the <a href="/privacy" target="_blank" rel="noopener">privacy notice</a> and agrees to me using Qimuro Academy Pro.</span>
                        </label>
                      </div>
                    )}
                    <p className="muted small">By creating an account you accept our <a href="/privacy" target="_blank" rel="noopener">privacy notice</a>.</p>
                  </>
                )}
                <button disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send reset link"}</button>
              </form>
              {note && <p role="status" className="note">{note}</p>}
              {msg && <p role="alert" className="alert">{msg}</p>}
              <p className="switch">
                {mode === "in" && <>New here? <a href="#" onClick={(e) => { e.preventDefault(); switchTo("up"); }}>Create an account</a></>}
                {mode === "up" && <>Already have an account? <a href="#" onClick={(e) => { e.preventDefault(); switchTo("in"); }}>Sign in</a></>}
                {mode === "forgot" && <>Remembered it? <a href="#" onClick={(e) => { e.preventDefault(); switchTo("in"); }}>Back to sign in</a></>}
              </p>
              {mode === "in" && <p className="switch"><a href="#" onClick={(e) => { e.preventDefault(); switchTo("forgot"); }}>Forgot your password?</a></p>}
              {mode !== "forgot" && <p className="muted small">Projects you made on this device while signed out will be added to your account.</p>}
            </>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Reset() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return setMsg(error.message);
      setDone(true);
    } catch {
      setMsg("Could not reach the server. Check your internet connection.");
    } finally { setBusy(false); }
  }

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  return (
    <Shell>
      <div className="panel account">
        {done ? (
          <>
            <h2>Password updated</h2>
            <p>You are signed in with your new password.</p>
            <button onClick={() => navigate("/")}>Go to my projects</button>
          </>
        ) : user ? (
          <>
            <h2>Choose a new password</h2>
            <form onSubmit={submit} className="col">
              <PasswordField id="new-password" label="New password" value={password} onChange={setPassword}
                autoComplete="new-password" hint="At least 8 characters. Use the eye to check what you typed." />
              <button disabled={busy}>{busy ? "Please wait…" : "Update password"}</button>
            </form>
            {msg && <p role="alert" className="alert">{msg}</p>}
          </>
        ) : (
          <>
            <h2>This link has expired</h2>
            <p>Reset links work once and only for a short time.</p>
            <Link to="/account">Request a new link</Link>
          </>
        )}
      </div>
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
      <Link to="/projects" className="back">All projects</Link>
      <div className="bench">
        <h1>{project.name}</h1>
        <span className={`chip ${project.language}`}>{project.language === "python" ? "Python" : "JavaScript"}</span>
        {running
          ? <button className="stop" onClick={() => stopRef.current?.()}>Stop</button>
          : <button onClick={runCode}>Run</button>}
      </div>
      {project.name.includes(" (from ") && <p className="status warn">This project started as another member's code. Only run code you trust.</p>}
      <Editor key={project.id} value={project.code} language={project.language} onChange={onChange} />
      <h2 className="section">Output</h2>
      <pre className="output" aria-live="polite">
        {output.length === 0 ? <span className="muted">{running ? "Running…" : "Output appears here."}</span>
          : output.map((o, i) => <div key={i} className={o.kind}>{o.text}</div>)}
      </pre>
      <SharePanel projectId={project.id} name={project.name} language={project.language} getCode={() => code.current ?? project.code} />
    </Shell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/p/:id" element={<Workspace />} />
      <Route path="/account" element={<Account />} />
      <Route path="/reset" element={<Reset />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/learn" element={<Navigate to="/pathways" replace />} />
      <Route path="/pathways" element={<Pathways />} />
      <Route path="/resources" element={<Resources />} />
      <Route path="/collaboration" element={<Collaboration />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/published/:id" element={<PublishedView />} />
      <Route path="/pathways/:id" element={<PathwayPage />} />
      <Route path="/learn/:id" element={<LessonPage />} />
      <Route path="*" element={<Shell><h1>Page not found</h1><Link to="/">Back to projects</Link></Shell>} />
    </Routes>
  );
}
