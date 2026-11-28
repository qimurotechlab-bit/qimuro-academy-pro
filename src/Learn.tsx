import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Shell } from "./Shell";
import { Editor } from "./Editor";
import { db } from "./db";
import { useAuth } from "./auth";
import { requestSync } from "./sync";
import { lessons, modules, pathways, type Lesson, type PathwayId } from "./lessons";
import { checkJavaScript, checkPython, run, PASS_MARK, type Out } from "./runner";

function PathwayIcon({ id }: { id: PathwayId }) {
  const paths: Record<PathwayId, ReactNode> = {
    "software-engineering": <><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></>,
    "ai-engineering": <><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="9" y="9" width="6" height="6" /></>,
    "cloud-infrastructure": <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />,
    "systems-architecture": <><rect x="9" y="2" width="6" height="6" /><rect x="2" y="16" width="6" height="6" /><rect x="16" y="16" width="6" height="6" /><path d="M5 16v-3h14v3M12 13V8" /></>,
  };
  return <span className="picon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[id]}</svg></span>;
}

const useDone = () => {
  const progress = useLiveQuery(() => db.progress.toArray(), []);
  return new Set((progress ?? []).filter((p) => p.passed).map((p) => p.lessonId));
};

export function PathwayCards() {
  const done = useDone();
  return (
    <div className="pcards">
      {pathways.map((p) => {
        const mods = modules.filter((m) => m.pathway === p.id);
        const ls = lessons.filter((l) => mods.some((m) => m.id === l.module));
        const c = ls.filter((l) => done.has(l.id)).length;
        return (
          <Link key={p.id} to={`/pathways/${p.id}`} className="pcard">
            <PathwayIcon id={p.id} />
            <b>{p.title}</b>
            <span className="muted">{p.blurb}</span>
            <span className="pmeta">{ls.length ? `${mods.length} ${mods.length === 1 ? "module" : "modules"}, ${ls.length} lessons, ${c} complete` : "Lessons coming soon"}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function Pathways() {
  return (
    <Shell>
      <section className="hero">
        <h1>Engineering pathways</h1>
        <p className="lead">Practical routes through building and experimentation. Pick a pathway, then work through its lessons at your own pace. Everything runs on your device.</p>
      </section>
      <PathwayCards />
    </Shell>
  );
}

export function PathwayPage() {
  const { id = "" } = useParams();
  const done = useDone();
  const pathway = pathways.find((p) => p.id === id);
  if (!pathway) return <Shell><h1>Pathway not found</h1><Link to="/pathways">Back to pathways</Link></Shell>;
  const mods = modules.filter((m) => m.pathway === pathway.id);
  return (
    <Shell>
      <Link to="/pathways" className="back">All pathways</Link>
      <section className="hero">
        <h1>{pathway.title}</h1>
        <p className="lead">{pathway.blurb}</p>
      </section>
      {mods.length === 0 && <p className="empty">We are writing the lessons for this pathway. They will appear here when they are ready.</p>}
      {mods.map((m) => {
        const list = lessons.filter((l) => l.module === m.id);
        const count = list.filter((l) => done.has(l.id)).length;
        return (
          <section key={m.id}>
            <h2 className="section">{m.title}</h2>
            <p className="muted modblurb">{m.blurb}</p>
            <p className="status ok">{count} of {list.length} lessons complete</p>
            <ol className="lessons">
              {list.map((l, i) => (
                <li key={l.id}>
                  <Link to={`/learn/${l.id}`}>
                    <span className="num">{i + 1}</span>
                    <span className="lbody"><b>{l.title}</b><span className="muted">{l.summary}</span></span>
                    <span className={done.has(l.id) ? "chip done" : "chip todo"}>{done.has(l.id) ? "Complete" : "Start"}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      {pathway.id === "ai-engineering" && (
        <ol className="lessons">
          <li className="soon"><span className="num">+</span><span className="lbody"><b>AI as a service</b><span className="muted">Use AI models in your programs. Coming soon.</span></span></li>
        </ol>
      )}
      <p className="muted small">Lesson progress is saved on this device, and in your account when you are signed in.</p>
    </Shell>
  );
}

export function LessonPage() {
  const { id = "" } = useParams();
  const index = lessons.findIndex((l) => l.id === id);
  if (index < 0) return <Shell><h1>Lesson not found</h1><Link to="/pathways">Back to pathways</Link></Shell>;
  return <LessonView key={id} lesson={lessons[index]} next={lessons[index + 1]} index={index} />;
}

function LessonView({ lesson, next, index }: { lesson: Lesson; next?: Lesson; index: number }) {
  const { user } = useAuth();
  const lang = lesson.language ?? "python";
  const mod = modules.find((m) => m.id === lesson.module)!;
  const inModule = lessons.filter((l) => l.module === lesson.module);
  const [start, setStart] = useState<string | null>(null);
  const [passed, setPassed] = useState(false);
  const [result, setResult] = useState<"pass" | "fail" | null>(null);
  const [output, setOutput] = useState<Out[]>([]);
  const [running, setRunning] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const code = useRef<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const timer = useRef(0);

  async function save(patch: { code?: string; passed?: boolean }) {
    const cur = await db.progress.get(lesson.id);
    await db.progress.put({ lessonId: lesson.id, code: cur?.code ?? lesson.starter, passed: cur?.passed ?? false, ...patch, userId: user?.id, dirty: 1, updatedAt: Date.now() });
    requestSync();
  }

  useEffect(() => {
    db.progress.get(lesson.id).then((p) => { setStart(p?.code || lesson.starter); setPassed(!!p?.passed); });
  }, [lesson.id]);

  function onChange(v: string) {
    code.current = v;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save({ code: v }), 400);
  }

  function go(kind: "run" | "check") {
    setOutput([]); setResult(null); setRunning(true);
    const src = code.current ?? start ?? lesson.starter;
    let ok = false;
    const onOut = (o: Out) => { if (o.text === PASS_MARK) ok = true; else setOutput((cur) => [...cur, o]); };
    const onDone = () => {
      setRunning(false);
      if (kind !== "check") return;
      if (ok) { setPassed(true); setResult("pass"); void save({ passed: true }); } else setResult("fail");
    };
    stopRef.current = kind === "run" ? run(lang, src, onOut, onDone) : (lang === "python" ? checkPython : checkJavaScript)(src, lesson.test, onOut, onDone);
  }

  function stop() { stopRef.current?.(); setResult(null); }

  function reset() {
    if (!confirm("Reset to the starting code? Your current code will be replaced.")) return;
    code.current = lesson.starter; setStart(lesson.starter); setOutput([]); setResult(null);
    void save({ code: lesson.starter }); setResetKey((k) => k + 1);
  }

  if (start === null) return <Shell><p className="muted">Loading…</p></Shell>;

  return (
    <Shell>
      <Link to={`/pathways/${mod.pathway}`} className="back">All lessons</Link>
      <div className="bench">
        <h1>{lesson.title}</h1>
        <span className="chip todo">Lesson {inModule.indexOf(lesson) + 1} of {inModule.length}</span>
        {passed && <span className="chip done">Complete</span>}
      </div>
      <div className="lesson">
        <div className="panel lesson-text">
          {lesson.body.map((p, i) => <p key={i}>{p}</p>)}
          <pre className="example">{lesson.example}</pre>
          <div className="task"><b>Your task.</b> {lesson.task}</div>
          <details className="hint"><summary>Need a hint?</summary><p>{lesson.hint}</p></details>
        </div>
        <div>
          <Editor key={resetKey} value={start} language={lang} onChange={onChange} />
          <div className="actions">
            {running
              ? <button className="stop" onClick={stop}>Stop</button>
              : <><button onClick={() => go("check")}>Check my answer</button>
                  <button className="ghost big" onClick={() => go("run")}>Run</button>
                  <button className="ghost big" onClick={reset}>Reset code</button></>}
          </div>
          {result === "pass" && (
            <p className="status ok" role="status">
              Correct. {next ? <>Ready for the next one? <Link to={`/learn/${next.id}`}>{next.title}</Link></> : "You have finished every lesson so far."}
            </p>
          )}
          <pre className="output" aria-live="polite">
            {output.length === 0 ? <span className="muted">{running ? "Running…" : "Output appears here."}</span>
              : output.map((o, i) => <div key={i} className={o.kind}>{o.text}</div>)}
          </pre>
        </div>
      </div>
    </Shell>
  );
}
