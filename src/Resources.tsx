import { useCallback, useEffect, useState } from "react";
import { Shell } from "./Shell";
import { resources, type Resource } from "./resourceList";

const CACHE = "academy-resources";
const size = (b: number) => (b < 1024 ? "Under 1 KB" : `${(b / 1024).toFixed(1)} KB`);

export function Resources() {
  const supported = "caches" in window;
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");

  const refresh = useCallback(async () => {
    if (!supported) return;
    const s = new Set<string>();
    for (const r of resources) if (await caches.match(r.file, { ignoreVary: true })) s.add(r.id);
    setSaved(s);
  }, [supported]);
  useEffect(() => { void refresh(); }, [refresh]);

  async function save(r: Resource) {
    setBusy(r.id); setMsg("");
    try { await (await caches.open(CACHE)).add(r.file); await refresh(); }
    catch { setMsg("Could not save it. Check your internet connection and try again."); }
    setBusy(null);
  }
  async function remove(r: Resource) {
    setMsg("");
    await (await caches.open(CACHE)).delete(r.file, { ignoreVary: true });
    await refresh();
  }
  async function view(r: Resource) {
    if (open === r.id) { setOpen(null); return; }
    setOpen(r.id); setText("Loading…");
    try {
      // Read a saved copy straight from the device first, so viewing never depends on the network.
      const saved = supported ? await caches.match(r.file, { ignoreVary: true }) : undefined;
      const res = saved ?? (await fetch(r.file));
      setText(res.ok ? await res.text() : "Could not load this resource.");
    } catch { setText("This resource is not saved on this device, and you are offline."); }
  }

  return (
    <Shell>
      <section className="hero">
        <h1>Resources</h1>
        <p className="lead">References, practice data and guides for your lessons. Save any of them to this device and they work without internet.</p>
      </section>
      {msg && <p role="alert" className="alert">{msg}</p>}
      <ul className="rlist">
        {resources.map((r) => (
          <li key={r.id} className="panel">
            <div className="rtop">
              <div className="rinfo">
                <b>{r.title}</b>
                <span className="muted">{r.blurb}</span>
                <span className="rmeta">
                  <span className="chip todo">{r.kind}</span>
                  <span className="date">{size(r.bytes)}</span>
                  {supported && <span className={saved.has(r.id) ? "rsaved" : "date"}>{saved.has(r.id) ? "Saved on this device" : "Online only"}</span>}
                </span>
              </div>
              <div className="ractions">
                <button className="ghost big" onClick={() => view(r)}>{open === r.id ? "Hide" : "View"}</button>
                <a className="btn-outline" href={r.file} download>Download</a>
                {supported && (saved.has(r.id)
                  ? <button className="ghost big" onClick={() => remove(r)}>Remove from device</button>
                  : <button disabled={busy === r.id} onClick={() => save(r)}>{busy === r.id ? "Saving…" : "Save for offline"}</button>)}
              </div>
            </div>
            {open === r.id && <pre className="viewer">{text}</pre>}
          </li>
        ))}
      </ul>
      <p className="muted small">Saved copies stay on this device until you remove them or clear your browser data.</p>
    </Shell>
  );
}
