import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Shell } from "./Shell";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import { lessons, modules, pathways } from "./lessons";

type Overview = { total: number; minors: number; new_7d: number; active_7d: number; lessons_completed: number };
type LessonRow = { lesson: string; started: number; completed: number };
type Report = { id: string; created_at: string; reported: string; reported_name: string; reported_email: string | null; reporter_email: string | null; reason: string };
type AdminGroup = { id: string; name: string; leader_email: string | null; members: number; minors: number; closed: boolean; created_at: string };
type AiInfo = { enabled: boolean; daily_limit: number; calls_today: number; calls_7d: number; users_7d: number; last_error?: string | null; last_error_at?: string | null };
type Learner = { email: string; joined: string; last_seen: string | null; is_minor: boolean; guardian_name: string | null; guardian_email: string | null; completed: number };

const TABS = ["overview", "lessons", "learners", "groups", "reports", "ai"] as const;
type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = { overview: "Overview", lessons: "Lessons", learners: "Learners", groups: "Groups", reports: "Reports", ai: "AI" };
const PAGE = 20;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : "Never");

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  if (total <= PAGE) return null;
  const pages = Math.ceil(total / PAGE);
  return (
    <div className="pager">
      <span className="muted small">Showing {page * PAGE + 1} to {Math.min(total, (page + 1) * PAGE)} of {total}</span>
      <span className="row">
        <button className="ghost" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="ghost" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Next</button>
      </span>
    </div>
  );
}

export function Admin() {
  const { isAdmin, isAdminAccount, ready } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.get("tab") ?? "") ? (params.get("tab") as Tab) : "overview";
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true });

  const [overview, setOverview] = useState<Overview | null>(null);
  const [rows, setRows] = useState<LessonRow[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [ai, setAi] = useState<AiInfo | null>(null);
  const [aiLimit, setAiLimit] = useState(20);
  const [aiMsg, setAiMsg] = useState("");

  // filters
  const [course, setCourse] = useState("all");
  const [activeOnly, setActiveOnly] = useState(false);
  const [q, setQ] = useState("");
  const [age, setAge] = useState<"all" | "adult" | "minor">("all");
  const [sort, setSort] = useState<"joined" | "seen" | "lessons">("joined");
  const [lpage, setLpage] = useState(0);
  const [gq, setGq] = useState("");
  const [gMinors, setGMinors] = useState(false);
  const [gpage, setGpage] = useState(0);
  useEffect(() => setLpage(0), [q, age, sort]);
  useEffect(() => setGpage(0), [gq, gMinors]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const aiRes = await supabase.rpc("admin_ai");
      if (!aiRes.error && aiRes.data) { setAi(aiRes.data as AiInfo); setAiLimit((aiRes.data as AiInfo).daily_limit); }
      const [a, b, c, g, r] = await Promise.all([
        supabase.rpc("admin_overview"), supabase.rpc("admin_lessons"), supabase.rpc("admin_learners"),
        supabase.rpc("admin_groups"), supabase.rpc("admin_reports"),
      ]);
      const err = a.error || b.error || c.error;
      setGroups(g.error ? [] : ((g.data ?? []) as AdminGroup[]));
      setReports(r.error ? [] : ((r.data ?? []) as Report[]));
      if (err) setError(err.message);
      else { setOverview(a.data as Overview); setRows((b.data ?? []) as LessonRow[]); setLearners((c.data ?? []) as Learner[]); setUpdated(new Date()); }
    } catch { setError("Could not reach the server. Check your internet connection."); }
    setLoading(false);
  }, []);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const byId = useMemo(() => new Map(rows.map((r) => [r.lesson, r])), [rows]);
  const stuck = useMemo(() => lessons
    .map((l) => ({ l, s: byId.get(l.id)?.started ?? 0, c: byId.get(l.id)?.completed ?? 0 }))
    .filter((x) => x.s > x.c)
    .sort((a, b) => a.c / a.s - b.c / b.s || b.s - a.s)
    .slice(0, 3), [byId]);
  const groupsWithMinors = groups.filter((g) => g.minors > 0);

  const shownLearners = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = learners.filter((l) => l.email.toLowerCase().includes(s) && (age === "all" || (age === "minor") === l.is_minor));
    if (sort === "seen") return [...list].sort((a, b) => (b.last_seen ? Date.parse(b.last_seen) : 0) - (a.last_seen ? Date.parse(a.last_seen) : 0));
    if (sort === "lessons") return [...list].sort((a, b) => b.completed - a.completed);
    return list;
  }, [learners, q, age, sort]);
  const shownGroups = useMemo(() => {
    const s = gq.trim().toLowerCase();
    return groups.filter((g) => (g.name + " " + (g.leader_email ?? "")).toLowerCase().includes(s) && (!gMinors || g.minors > 0));
  }, [groups, gq, gMinors]);

  if (!ready) return <Shell><p className="muted">Loading…</p></Shell>;
  if (!isAdmin && isAdminAccount) return (
    <Shell><div className="panel account"><h2>Two-step verification needed</h2>
      <p>The Admin pages hold personal information, so they open only after two-step verification. Set it up, or enter your code, on the Account page.</p>
      <Link to="/account" className="cta">Open Account</Link></div></Shell>);
  if (!isAdmin) return <Shell><h1>Page not found</h1></Shell>;

  const count: Record<Tab, number | null> = { overview: null, lessons: lessons.length, learners: learners.length, groups: groups.length, reports: reports.length, ai: null };

  return (
    <Shell>
      <div className="admin-head">
        <h1>Admin</h1>
        {updated && <span className="muted small">Updated {updated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
        <button className="ghost big" onClick={load} disabled={loading}>{loading ? "Loading…" : "Refresh"}</button>
      </div>
      <div className="tabs admintabs" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {LABEL[t]}{count[t] !== null && count[t]! > 0 && <span className={`tabcount${t === "reports" ? " hot" : ""}`}>{count[t]}</span>}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="alert">{error}</p>}

      {tab === "overview" && overview && (
        <>
          <div className="tiles">
            <div className="tile"><b>{overview.total}</b><span>Learners</span></div>
            <div className="tile"><b>{overview.minors}</b><span>Under 18</span></div>
            <div className="tile"><b>{overview.new_7d}</b><span>New this week</span></div>
            <div className="tile"><b>{overview.active_7d}</b><span>Signed in this week</span></div>
            <div className="tile"><b>{overview.lessons_completed}</b><span>Lessons completed</span></div>
          </div>
          <h2 className="section">Needs attention</h2>
          <ul className="attn">
            <li className="panel"><span><b>{reports.length}</b> open {reports.length === 1 ? "report" : "reports"}</span>{reports.length > 0 && <button className="ghost" onClick={() => setTab("reports")}>Review</button>}</li>
            <li className="panel"><span><b>{groupsWithMinors.length}</b> {groupsWithMinors.length === 1 ? "group has" : "groups have"} members under 18</span>{groupsWithMinors.length > 0 && <button className="ghost" onClick={() => { setGMinors(true); setTab("groups"); }}>Review</button>}</li>
            <li className="panel">
              <span>{stuck.length === 0 ? "No lessons where learners are stuck yet" : <>Lessons where learners get stuck: {stuck.map((x) => x.l.title).join(", ")}</>}</span>
              {stuck.length > 0 && <button className="ghost" onClick={() => { setActiveOnly(true); setTab("lessons"); }}>Review</button>}
            </li>
          </ul>
        </>
      )}

      {tab === "lessons" && (
        <>
          <p className="muted small">Started means the learner has saved code or finished it. A big gap between started and completed shows where learners get stuck.</p>
          <div className="controls">
            <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Course">
              <option value="all">All courses</option>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
            <label className="radio"><input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} /> Only lessons with activity</label>
          </div>
          {modules.filter((m) => course === "all" || m.id === course).map((m) => {
            const list = lessons.filter((l) => l.module === m.id && (!activeOnly || (byId.get(l.id)?.started ?? 0) > 0));
            const done = list.reduce((n, l) => n + (byId.get(l.id)?.completed ?? 0), 0);
            return (
              <details key={m.id} className="acc" open>
                <summary>{m.title} <span className="muted small">{pathways.find((p) => p.id === m.pathway)?.title} · {list.length} lessons · {done} completions</span></summary>
                {list.length === 0 ? <p className="empty">No lessons with activity.</p> : (
                  <div className="table-wrap"><table>
                    <thead><tr><th>Lesson</th><th>Started</th><th>Completed</th><th>Stuck</th><th>Completion</th></tr></thead>
                    <tbody>
                      {list.map((l) => {
                        const s = byId.get(l.id)?.started ?? 0, c = byId.get(l.id)?.completed ?? 0;
                        const rate = s ? Math.round((100 * c) / s) : null;
                        return (
                          <tr key={l.id}>
                            <td>{l.title}</td><td>{s}</td><td>{c}</td><td className={s - c > 0 ? "stuck" : ""}>{s - c}</td>
                            <td>{rate === null ? "No data yet" : <><span className="meter"><i style={{ width: `${rate}%` }} /></span>{rate}%</>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table></div>
                )}
              </details>
            );
          })}
        </>
      )}

      {tab === "learners" && (
        <>
          <div className="controls">
            <input className="search" type="search" placeholder="Search by email" aria-label="Search learners by email" value={q} onChange={(e) => setQ(e.target.value)} />
            <select value={age} onChange={(e) => setAge(e.target.value as typeof age)} aria-label="Age group">
              <option value="all">All ages</option><option value="adult">Adults</option><option value="minor">Under 18</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort by">
              <option value="joined">Newest first</option><option value="seen">Last signed in</option><option value="lessons">Most lessons done</option>
            </select>
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th>Email</th><th>Joined</th><th>Last signed in</th><th>Age group</th><th>Lessons done</th><th>Parent or guardian</th></tr></thead>
            <tbody>
              {shownLearners.slice(lpage * PAGE, (lpage + 1) * PAGE).map((l) => (
                <tr key={l.email}>
                  <td>{l.email}</td><td>{day(l.joined)}</td><td>{day(l.last_seen)}</td>
                  <td>{l.is_minor ? "Under 18" : "Adult"}</td><td>{l.completed}</td>
                  <td>{l.is_minor ? `${l.guardian_name ?? ""} · ${l.guardian_email ?? ""}` : ""}</td>
                </tr>
              ))}
              {shownLearners.length === 0 && <tr><td colSpan={6} className="muted">No learners match.</td></tr>}
            </tbody>
          </table></div>
          <Pager page={lpage} total={shownLearners.length} onPage={setLpage} />
          <p className="muted small">This page contains personal information, so only share your screen or exports with people who need it. The list shows up to 500 of the newest learners.</p>
        </>
      )}

      {tab === "groups" && (
        <>
          <div className="controls">
            <input className="search" type="search" placeholder="Search by group or leader" aria-label="Search groups" value={gq} onChange={(e) => setGq(e.target.value)} />
            <label className="radio"><input type="checkbox" checked={gMinors} onChange={(e) => setGMinors(e.target.checked)} /> Only groups with members under 18</label>
          </div>
          {shownGroups.length === 0 ? <p className="empty">No groups to show.</p> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Group</th><th>Leader</th><th>Members</th><th>Under 18</th><th>Created</th><th></th></tr></thead>
              <tbody>
                {shownGroups.slice(gpage * PAGE, (gpage + 1) * PAGE).map((g) => (
                  <tr key={g.id}>
                    <td>{g.name}{g.closed && <span className="muted small"> (closed)</span>}</td><td>{g.leader_email}</td><td>{g.members}</td><td>{g.minors}</td><td>{day(g.created_at)}</td>
                    <td>{!g.closed && <button className="ghost" onClick={async () => { if (confirm("Close this group to new members?")) { await supabase.rpc("admin_close_group", { p_group: g.id }); void load(); } }}>Close joining</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
          <Pager page={gpage} total={shownGroups.length} onPage={setGpage} />
        </>
      )}

      {tab === "ai" && (
        <>
          {!ai ? <p className="empty">The AI controls are not set up yet. Run supabase-ai-setup.sql in Supabase, then press Refresh.</p> : (
            <>
              <div className="tiles">
                <div className="tile"><b>{ai.enabled ? "On" : "Off"}</b><span>AI in lessons</span></div>
                <div className="tile"><b>{ai.calls_today}</b><span>Requests today</span></div>
                <div className="tile"><b>{ai.calls_7d}</b><span>Requests, last 7 days</span></div>
                <div className="tile"><b>{ai.users_7d}</b><span>Learners, last 7 days</span></div>
              </div>
              <h2 className="section">Settings</h2>
              <div className="panel">
                <div className="controls">
                  <label className="radio"><input type="checkbox" checked={ai.enabled} onChange={(e) => setAi({ ...ai, enabled: e.target.checked })} /> Allow learners to use the AI in AI lessons</label>
                </div>
                <div className="field" style={{ maxWidth: 260 }}>
                  <label htmlFor="ailimit">Requests per learner per day</label>
                  <input id="ailimit" type="number" min={1} max={500} value={aiLimit} onChange={(e) => setAiLimit(Number(e.target.value))} />
                </div>
                <div className="row" style={{ marginTop: 14 }}>
                  <button onClick={async () => { setAiMsg(""); const r = await supabase.rpc("admin_set_ai", { p_enabled: ai.enabled, p_daily_limit: aiLimit }); if (r.error) { setAiMsg("Could not save: " + r.error.message); return; } setAiMsg("Saved."); void load(); }}>Save settings</button>
                  {aiMsg && <span role="status" className="muted small">{aiMsg}</span>}
                </div>
              </div>
              <h2 className="section">Last error</h2>
              {ai.last_error
                ? <p className="alert" style={{ marginTop: 0 }}>{ai.last_error}<br /><span className="muted small">{ai.last_error_at ? new Date(ai.last_error_at).toLocaleString() : ""}</span></p>
                : <p className="empty">No errors recorded.</p>}
              <p className="muted small">The AI key and model are kept as secrets in Supabase (Edge Functions, Secrets), never here. Prompts and replies are not stored; only the number of requests per learner per day. Set a spending limit with your AI provider as well.</p>
            </>
          )}
        </>
      )}

      {tab === "reports" && (
        reports.length === 0 ? <p className="empty">No open reports.</p> : (
          <div className="table-wrap"><table>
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
          </table></div>
        )
      )}
    </Shell>
  );
}
