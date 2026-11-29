import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Shell } from "./Shell";
import { useAuth } from "./auth";
import { getIsMinor, getMyProfile, listBlocks, saveMyProfile, unblockUser, type Blocked } from "./community";

export function Settings() {
  const { user, ready } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [minor, setMinor] = useState(false);
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState("");
  const [discoverable, setDiscoverable] = useState(false);
  const [blocks, setBlocks] = useState<Blocked[]>([]);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [p, m, b] = await Promise.all([getMyProfile(), getIsMinor(), listBlocks()]);
        setMinor(m); setBlocks(b);
        if (p) { setName(p.display_name); setHeadline(p.headline); setLocation(p.location); setSkills(p.skills.join(", ")); setDiscoverable(p.discoverable); }
      } catch { setMsg("Could not load your settings. Check your internet connection."); }
      setLoaded(true);
    })();
  }, [user?.id]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(""); setNote("");
    const list = skills.split(",").map((s) => s.trim()).filter(Boolean);
    if (list.length > 8) return setMsg("Add at most 8 skills.");
    if (list.some((s) => s.length > 24)) return setMsg("Each skill can be at most 24 characters.");
    setBusy(true);
    try {
      await saveMyProfile({ display_name: name, headline, location, skills: list, discoverable: discoverable && !minor });
      setNote("Saved.");
    } catch { setMsg("Could not save. Check your internet connection and the length of each field."); }
    setBusy(false);
  }

  async function unblock(b: Blocked) {
    try { await unblockUser(b.user_id); setBlocks((cur) => cur.filter((x) => x.user_id !== b.user_id)); }
    catch { setMsg("Could not unblock. Check your internet connection."); }
  }

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (!user) return <Shell><div className="panel account"><h2>Settings</h2><p>Sign in to manage your profile and privacy.</p><Link to="/account" className="cta">Sign in</Link></div></Shell>;
  if (!loaded) return <Shell><p className="muted">Loading…</p></Shell>;

  return (
    <Shell>
      <h1 className="page-title">Settings</h1>
      <form onSubmit={save} className="panel">
        <h2>Your profile</h2>
        <div className="col">
          <div className="field"><label htmlFor="dn">Display name</label>
            <input id="dn" required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            <span className="hint">This is the name other members see. Never your email.</span></div>
          <div className="field"><label htmlFor="hl">Headline</label>
            <input id="hl" maxLength={80} value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="For example: Learning Python and building farm tools" /></div>
          <div className="field"><label htmlFor="lc">Location</label>
            <input id="lc" maxLength={60} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Town or county" /></div>
          <div className="field"><label htmlFor="sk">Skills and interests</label>
            <input id="sk" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Python, data, agriculture" />
            <span className="hint">Separate with commas. Up to 8.</span></div>
          <label className="radio">
            <input type="checkbox" checked={discoverable && !minor} disabled={minor} onChange={(e) => setDiscoverable(e.target.checked)} />
            <span>Show me in the People directory, so other signed-in members can find me and send me a nudge to connect.</span>
          </label>
          {minor && <p className="status warn">Because you are under 18, your profile stays private and you are not shown in the People directory.</p>}
          <button disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        </div>
        {note && <p role="status" className="note">{note}</p>}
        {msg && <p role="alert" className="alert">{msg}</p>}
      </form>

      <h2 className="section">Blocked members</h2>
      {blocks.length === 0 ? <p className="empty">You have not blocked anyone.</p> : (
        <ul className="list">
          {blocks.map((b) => (
            <li key={b.user_id}><span style={{ flex: 1 }}>{b.display_name}</span><button className="ghost" onClick={() => unblock(b)}>Unblock</button></li>
          ))}
        </ul>
      )}
      <p className="muted small">Sign out, delete your account and see your sign-in details on the <Link to="/account">Account</Link> page.</p>
    </Shell>
  );
}
