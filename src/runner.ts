import type { Lang } from "./db";

export type Out = { kind: "out" | "err"; text: string };

// Code runs in a Web Worker on the learner's own device. Stop = terminate the worker,
// which also ends infinite loops.
const jsWorker = `
const fmt = (v) => typeof v === "object" ? JSON.stringify(v) : String(v);
console.log = (...a) => postMessage({ kind: "out", text: a.map(fmt).join(" ") });
console.error = (...a) => postMessage({ kind: "err", text: a.map(fmt).join(" ") });
onmessage = async (e) => {
  try { await (0, eval)("(async () => {" + e.data + "\\n})()"); }
  catch (x) { postMessage({ kind: "err", text: String(x) }); }
  postMessage({ kind: "done" });
};`;

export const PY_BASE = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";

const pyWorker = `
importScripts("${PY_BASE}pyodide.js");
let py;
const ready = loadPyodide().then((p) => {
  py = p;
  p.setStdout({ batched: (t) => postMessage({ kind: "out", text: t }) });
  p.setStderr({ batched: (t) => postMessage({ kind: "err", text: t }) });
});
onmessage = async (e) => {
  await ready;
  try { await py.runPythonAsync(e.data); }
  catch (x) { postMessage({ kind: "err", text: String((x && x.message) || x) }); }
  postMessage({ kind: "done" });
};`;

function spawn(source: string, payload: unknown, lang: Lang, onOut: (o: Out) => void, onDone: () => void) {
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url);
  const stop = () => { worker.terminate(); URL.revokeObjectURL(url); };
  worker.onmessage = (e) => {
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

export const run = (lang: Lang, code: string, onOut: (o: Out) => void, onDone: () => void) =>
  spawn(lang === "python" ? pyWorker : jsWorker, code, lang, onOut, onDone);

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
  const src = "(async () => {\\n" + code + "\\n;\\n(function (check, output) {\\n" + test + "\\n})(self.__check, self.__lines.join(String.fromCharCode(10)));\\n})()";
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
