import type { Lang } from "./db";

export type Out = { kind: "out" | "err"; text: string };

// Code runs in a Web Worker on the learner's own device. Stop = terminate the worker,
// which also ends infinite loops.
const jsWorker = `
const fmt = (v) => typeof v === "object" ? JSON.stringify(v) : String(v);
console.log = (...a) => postMessage({ kind: "out", text: a.map(fmt).join(" ") });
console.error = (...a) => postMessage({ kind: "err", text: a.map(fmt).join(" ") });
const pending = new Map();
let seq = 0;
self.askAI = (prompt) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); postMessage({ kind: "ai", id, prompt: String(prompt) }); });
onmessage = async (e) => {
  if (e.data && e.data.kind === "aiResult") {
    const p = pending.get(e.data.id); pending.delete(e.data.id);
    if (p) { if (e.data.error) p.reject(new Error(e.data.error)); else p.resolve(e.data.text); }
    return;
  }
  try { await (0, eval)("(async () => {" + e.data + "\\n})()"); }
  catch (x) { postMessage({ kind: "err", text: String(x) }); }
  postMessage({ kind: "done" });
};`;

export const PY_BASE = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";

export const pyWorker = `
importScripts("${PY_BASE}pyodide.js");
// Show learners only their own lines of a Python error, not Pyodide's internal frames.
const friendly = (t) => {
  let skip = false;
  return t.split("\\n").map((line) => {
    if (/^\\s+File "/.test(line)) { skip = line.includes("/_pyodide/") || /, in ask_ai\\s*$/.test(line); return skip ? null : line.replace('"<exec>"', '"your code"'); }
    if (/^\\S/.test(line)) { skip = false; return line; }
    return skip ? null : line;
  }).filter((l) => l !== null).join("\\n");
};
let py;
const pending = new Map();
let seq = 0;
const aiBridge = (prompt) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); postMessage({ kind: "ai", id, prompt }); });
const ready = loadPyodide().then((p) => {
  py = p;
  p.setStdout({ batched: (t) => postMessage({ kind: "out", text: t }) });
  p.setStderr({ batched: (t) => postMessage({ kind: "err", text: t }) });
  p.globals.set("__ai_bridge", aiBridge);
  p.runPython("class AIError(Exception):\\n    pass\\n\\nasync def ask_ai(prompt):\\n    try:\\n        return str(await __ai_bridge(str(prompt)))\\n    except Exception as e:\\n        raise AIError(str(e).replace('Error: ', '', 1)) from None");
});
onmessage = async (e) => {
  if (e.data && e.data.kind === "aiResult") {
    const p = pending.get(e.data.id); pending.delete(e.data.id);
    if (p) { if (e.data.error) p.reject(new Error(e.data.error)); else p.resolve(e.data.text); }
    return;
  }
  await ready;
  try { await py.runPythonAsync(e.data); }
  catch (x) { postMessage({ kind: "err", text: friendly(String((x && x.message) || x)) }); }
  postMessage({ kind: "done" });
};`;

type Ctx = { lesson?: string };
let aiHandler: ((lesson: string, prompt: string) => Promise<string>) | null = null;
export const setAiHandler = (fn: (lesson: string, prompt: string) => Promise<string>) => { aiHandler = fn; };

async function answerAI(worker: Worker, m: { id: number; prompt: string }, ctx?: Ctx) {
  try {
    if (!ctx?.lesson || !aiHandler) throw new Error("The AI is available only inside AI lessons.");
    worker.postMessage({ kind: "aiResult", id: m.id, text: await aiHandler(ctx.lesson, m.prompt) });
  } catch (e) {
    worker.postMessage({ kind: "aiResult", id: m.id, error: (e as Error).message });
  }
}

function spawn(source: string, payload: unknown, lang: Lang, onOut: (o: Out) => void, onDone: () => void, ctx?: Ctx) {
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url);
  const stop = () => { worker.terminate(); URL.revokeObjectURL(url); };
  worker.onmessage = (e) => {
    if (e.data.kind === "ai") { void answerAI(worker, e.data, ctx); return; }
    if (e.data.kind === "done") { stop(); onDone(); } else onOut(e.data);
  };
  worker.onerror = (e) => {
    onOut({ kind: "err", text: lang === "python"
      ? "Could not load the Python runtime. Connect to the internet once to download it."
      : e.message });
    stop(); onDone();
  };
  worker.postMessage(payload);
  return () => { stop(); onDone(); };
}

export const PASS_MARK = "__QIMURO_PASS__";

// Runs the learner's code, then the lesson's test. The test sees `ns` (the learner's
// variables and functions), `output` (what the code printed) and check(condition, message).
export const buildHarness = (code: string, test: string) => `
import io, sys, json, traceback, contextlib
__code = json.loads(${JSON.stringify(JSON.stringify(code))})
__test = json.loads(${JSON.stringify(JSON.stringify(test))})
ns = {}
buf = io.StringIO()
ok = True
try:
    with contextlib.redirect_stdout(buf):
        exec(compile(__code, "your code", "exec"), ns)
except BaseException as e:
    ok = False
    sys.stdout.write(buf.getvalue())
    if isinstance(e, SyntaxError):
        line = e.lineno
    else:
        line = next((f.lineno for f in reversed(traceback.extract_tb(e.__traceback__)) if f.filename == "your code"), None)
    print("Your code stopped with an error" + (f" on line {line}" if line else "") + ":", file=sys.stderr)
    print(f"{type(e).__name__}: {e}", file=sys.stderr)
if ok:
    output = buf.getvalue()
    sys.stdout.write(output)
    failures = []
    def check(cond, msg):
        if not cond:
            failures.append(msg)
    try:
        exec(compile(__test, "check", "exec"), {"ns": ns, "output": output, "check": check})
    except Exception as e:
        failures.append(f"Your code raised {type(e).__name__}: {e}")
    if failures:
        print("Not quite yet:")
        for f in failures:
            print("- " + f)
    else:
        print("${PASS_MARK}")
`;

export const checkPython = (code: string, test: string, onOut: (o: Out) => void, onDone: () => void) =>
  run("python", buildHarness(code, test), onOut, onDone);

export const run = (lang: Lang, code: string, onOut: (o: Out) => void, onDone: () => void, ctx?: Ctx) =>
  spawn(lang === "python" ? pyWorker : jsWorker, code, lang, onOut, onDone, ctx);

// JavaScript lessons: the learner's code and the lesson test run in one scope, so the test can read
// the learner's constants and functions directly. The test sees check(condition, message) and `output`.
export const jsCheckWorker = `
const fmt = (v) => typeof v === "object" ? JSON.stringify(v) : String(v);
onmessage = async (e) => {
  const { code, test } = e.data;
  const lines = [];
  const failures = [];
  console.log = (...a) => { const t = a.map(fmt).join(" "); lines.push(t); postMessage({ kind: "out", text: t }); };
  console.error = (...a) => postMessage({ kind: "err", text: a.map(fmt).join(" ") });
  self.__lines = lines;
  self.__check = (cond, msg) => { if (!cond) failures.push(msg); };
  self.askAI = async () => "(The AI is not called while your answer is being checked.)";
  const src = "(async () => {\\n" + code + "\\n;\\nawait (async function (check, output) {\\n" + test + "\\n})(self.__check, self.__lines.join(String.fromCharCode(10)));\\n})()";
  try { await (0, eval)(src); }
  catch (x) {
    postMessage({ kind: "err", text: "Your code stopped with an error: " + (x && x.name ? x.name + ": " : "") + String((x && x.message) || x) });
    postMessage({ kind: "done" });
    return;
  }
  if (failures.length) {
    postMessage({ kind: "out", text: "Not quite yet:" });
    failures.forEach((f) => postMessage({ kind: "out", text: "- " + f }));
  } else {
    postMessage({ kind: "out", text: "${PASS_MARK}" });
  }
  postMessage({ kind: "done" });
};`;

export const checkJavaScript = (code: string, test: string, onOut: (o: Out) => void, onDone: () => void) =>
  spawn(jsCheckWorker, { code, test }, "javascript", onOut, onDone);

// Python lessons that use `await` (the AI lessons): same checks, but the code and the test may await, and
// ask_ai is a pretend AI that the test replaces with its own, so checking never uses the real AI.
export const buildAsyncHarness = (code: string, test: string) =>
  buildHarness(code, test)
    .replace("import io, sys, json, traceback, contextlib", `import io, sys, json, traceback, contextlib, ast, inspect
async def __run(src, name, g):
    r = eval(compile(src, name, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), g)
    if inspect.isawaitable(r):
        await r
async def __ai_off(prompt):
    return "(The AI is not called while your answer is being checked.)"`)
    .replace("ns = {}", 'ns = {"ask_ai": __ai_off}')
    .replace('exec(compile(__code, "your code", "exec"), ns)', 'await __run(__code, "your code", ns)')
    .replace('exec(compile(__test, "check", "exec"), {"ns": ns, "output": output, "check": check})', 'await __run(__test, "check", {"ns": ns, "output": output, "check": check})');

export const checkPythonAsync = (code: string, test: string, onOut: (o: Out) => void, onDone: () => void) =>
  run("python", buildAsyncHarness(code, test), onOut, onDone);
