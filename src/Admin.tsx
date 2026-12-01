import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "./Shell";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import { lessons } from "./lessons";

type Overview = { total: number; minors: number; new_7d: number; active_7d: number; lessons_completed: number };
type LessonRow = { lesson: string; started: number; completed: number };
type Report = { id: string; created_at: string; reported: string; reported_name: string; reported_email: string | null; reporter_email: string | null; reason: string };
type AdminGroup = { id: string; name: string; leader_email: string | null; members: number; minors: number; closed: boolean; created_at: string };
type Learner = { email: string; joined: string; last_seen: string | null; is_minor: boolean; guardian_name: string | null; guardian_email: string | null; completed: number };

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : "Never");

export function Admin() {
  const { isAdmin, isAdminAccount, ready } = useAuth();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [rows, setRows] = useState<LessonRow[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [a, b, c] = await Promise.all([supabase.rpc("admin_overview"), supabase.rpc("admin_lessons"), supabase.rpc("admin_learners")]);
      const err = a.error || b.error || c.error;
      const gp = await supabase.rpc("admin_groups");
      setGroups(gp.error ? [] : ((gp.data ?? []) as AdminGroup[]));
      const rp = await supabase.rpc("admin_reports");
      setReports(rp.error ? [] : ((rp.data ?? []) as Report[]));
      if (err) setError(err.message);
      else { setOverview(a.data as Overview); setRows((b.data ?? []) as LessonRow[]); setLearners((c.data ?? []) as Learner[]); }
    } catch { setError("Could not reach the server. Check your internet connection."); }
    setLoading(false);
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (!isAdmin && isAdminAccount) return (
    <Shell><div className="panel account"><h2>Two-step verification needed</h2>
      <p>The Admin pages hold personal information, so they open only after two-step verification. Set it up, or enter your code, on the Account page.</p>
      <Link to="/account" className="cta">Open Account</Link></div></Shell>);
  if (!isAdmin) return <Shell><h1>Page not found</h1></Shell>;

  const byId = new Map(rows.map((r) => [r.lesson, r]));
  const shown = learners.filter((l) => l.email.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Shell>
      <div className="admin-head">
        <h1>Admin</h1>
        <button className="ghost big" onClick={load} disabled={loading}>{loading ? "Loading…" : "Refresh"}</button>
      </div>
      {error && <p role="alert" className="alert">{error}</p>}
      {overview && (
        <div className="tiles">
          <div className="tile"><b>{overview.total}</b><span>Learners</span></div>
          <div className="tile"><b>{overview.minors}</b><span>Under 18</span></div>
          <div className="tile"><b>{overview.new_7d}</b><span>New this week</span></div>
          <div className="tile"><b>{overview.active_7d}</b><span>Signed in this week</span></div>
          <div className="tile"><b>{overview.lessons_completed}</b><span>Lessons completed</span></div>
        </div>
      )}

      <h2 className="section">Lessons</h2>
      <p className="muted small">Started means the learner has saved code or finished it. A big gap between started and completed shows where learners get stuck.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Lesson</th><th>Started</th><th>Completed</th><th>Completion</th></tr></thead>
          <tbody>
            {lessons.map((l) => {
              const r = byId.get(l.id);
              const started = r?.started ?? 0, completed = r?.completed ?? 0;
              const rate = started ? Math.round((100 * completed) / started) : null;
              return (
                <tr key={l.id}>
                  <td>{l.title}</td><td>{started}</td><td>{completed}</td>
                  <td>{rate === null ? "No data yet" : <><span className="meter"><i style={{ width: `${rate}%` }} /></span>{rate}%</>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="section">Reports</h2>
      {reports.length === 0 ? <p className="empty">No open reports.</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Reported member</th><th>Reason</th><th>Reported by</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>{r.reported_name}<br /><span className="muted small">{r.reported_email}</span></td>
                  <td style={{ whiteSpace: "normal", minWidth: 220 }}>{r.reason}</td>
                  <td>{r.reporter_email}</td><td>{day(r.created_at)}</td>
                  <td>
                    <button className="ghost" onClick={async () => { if (confirm("Hide this member from the directory?")) { await supabase.rpc("admin_hide_profile", { p_user: r.reported }); await supabase.rpc("admin_resolve_report", { p_id: r.id }); void load(); } }}>Hide and resolve</button>{" "}
                    <button className="ghost" onClick={async () => { await supabase.rpc("admin_resolve_report", { p_id: r.id }); void load(); }}>Dismiss</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="section">Groups</h2>
      {groups.length === 0 ? <p className="empty">No groups yet.</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Group</th><th>Leader</th><th>Members</th><th>Under 18</th><th>Created</th><th></th></tr></thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id}>
                  <td>{g.name}{g.closed && <span className="muted small"> (closed)</span>}</td><td>{g.leader_email}</td><td>{g.members}</td><td>{g.minors}</td><td>{day(g.created_at)}</td>
                  <td>{!g.closed && <button className="ghost" onClick={async () => { if (confirm("Close this group to new members?")) { await supabase.rpc("admin_close_group", { p_group: g.id }); void load(); } }}>Close joining</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="section">Learners</h2>
      <input className="search" type="search" placeholder="Search by email" aria-label="Search learners by email" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Email</th><th>Joined</th><th>Last signed in</th><th>Age group</th><th>Lessons done</th><th>Parent or guardian</th></tr></thead>
          <tbody>
            {shown.slice(0, 100).map((l) => (
              <tr key={l.email}>
                <td>{l.email}</td><td>{day(l.joined)}</td><td>{day(l.last_seen)}</td>
                <td>{l.is_minor ? "Under 18" : "Adult"}</td><td>{l.completed}</td>
                <td>{l.is_minor ? `${l.guardian_name ?? ""} · ${l.guardian_email ?? ""}` : ""}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={6} className="muted">No learners to show.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="muted small">Showing up to 100 of {shown.length}. This page contains personal information, so only share your screen or exports with people who need it.</p>
    </Shell>
  );
}
