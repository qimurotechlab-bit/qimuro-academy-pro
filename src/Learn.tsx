import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Shell } from "./Shell";
import { Editor } from "./Editor";
import { db } from "./db";
import { useAuth } from "./auth";
import { requestSync } from "./sync";
import { lessons, modules, type Lesson } from "./lessons";
import { checkPython, run, PASS_MARK, type Out } from "./runner";

export function Learn() {
  const progress = useLiveQuery(() => db.progress.toArray(), []);
  const done = new Set((progress ?? []).filter((p) => p.passed).map((p) => p.lessonId));
  return (
    <Shell>
      <section className="hero">
        <h1>Learn to build with code</h1>
        <p className="lead">Short lessons. Read a little, write a little, and the platform checks your answer. It all runs on your device.</p>
      </section>
      {modules.map((m) => {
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
      <h2 className="section">Coming next</h2>
      <ol className="lessons">
        <li className="soon"><span className="num">+</span><span className="lbody"><b>AI as a service</b><span className="muted">Use AI models in your programs. Coming soon.</span></span></li>
      </ol>
      <p className="muted small">Lesson progress is saved on this device, and in your account when you are signed in.</p>
    </Shell>
  );
}

export function LessonPage() {
  const { id = "" } = useParams();
  const index = lessons.findIndex((l) => l.id === id);
  if (index < 0) return <Shell><h1>Lesson not found</h1><Link to="/learn">Back to lessons</Link></Shell>;
  return <LessonView key={id} lesson={lessons[index]} next={lessons[index + 1]} index={index} />;
}

function LessonView({ lesson, next, index }: { lesson: Lesson; next?: Lesson; index: number }) {
  const { user } = useAuth();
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
    stopRef.current = kind === "run" ? run("python", src, onOut, onDone) : checkPython(src, lesson.test, onOut, onDone);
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
      <Link to="/learn" className="back">All lessons</Link>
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
          <Editor key={resetKey} value={start} language="python" onChange={onChange} />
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
