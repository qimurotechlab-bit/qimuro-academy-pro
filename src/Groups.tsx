import { useCallback, useEffect, useState, type FormEvent } from "react";
import { lessons } from "./lessons";
import { createGroup, deleteGroup, joinGroup, leaveGroup, listGroups, listMembers, regenerateCode, removeMember, setGroupClosed, type Group, type Member } from "./community";

export function Groups({ minor }: { minor: boolean }) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    try { setGroups(await listGroups()); } catch { setMsg("Could not load your groups. Check your internet connection."); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function openGroup(id: string) {
    if (openId === id) return setOpenId(null);
    setOpenId(id); setMembers([]);
    try { setMembers(await listMembers(id)); } catch { setMsg("Could not load the members."); }
  }
  async function run(fn: () => Promise<string | void>, refreshMembers?: string) {
    setMsg(""); setNote("");
    try {
      const done = await fn();
      if (done) setNote(done);
      await load();
      if (refreshMembers) setMembers(await listMembers(refreshMembers));
    } catch (e) { setMsg((e as Error).message || "That did not work."); }
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    if (!confirm("Joining shares your display name with the group, and the group leader can see how many lessons you have completed. Join this group?")) return;
    await run(async () => { const n = await joinGroup(code); setCode(""); return `You joined ${n}.`; });
  }
  async function create(e: FormEvent) {
    e.preventDefault();
    await run(async () => { await createGroup(name, desc); setName(""); setDesc(""); return "Group created. Share its join code with your members."; });
  }

  return (
    <>
      {msg && <p role="alert" className="alert">{msg}</p>}
      {note && <p role="status" className="note">{note}</p>}

      <form onSubmit={join} className="panel">
        <h2>Join a group</h2>
        <p className="muted small">Ask your teacher, mentor or group leader for the join code.</p>
        <div className="row">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Join code" aria-label="Join code" required maxLength={20} />
          <button>Join group</button>
        </div>
      </form>

      {!minor && (
        <form onSubmit={create} className="panel" style={{ marginTop: 12 }}>
          <h2>Start a group</h2>
          <p className="muted small">For a class, club or community. You will get a code to share. As leader you can see each member's display name and how many lessons they have completed.</p>
          <div className="col">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name" aria-label="Group name" required minLength={3} maxLength={60} />
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short description (optional)" aria-label="Description" maxLength={200} />
            <button>Create group</button>
          </div>
        </form>
      )}

      <h2 className="section">Your groups</h2>
      {groups.length === 0 && <p className="empty">You are not in any group yet.</p>}
      <ul className="people">
        {groups.map((g) => (
          <li key={g.id} className="panel" style={{ display: "block" }}>
            <div className="rtop">
              <div className="rinfo">
                <b>{g.name}</b>
                {g.description && <span className="muted">{g.description}</span>}
                <span className="rmeta">
                  <span className={g.role === "leader" ? "chip done" : "chip todo"}>{g.role === "leader" ? "Leader" : "Member"}</span>
                  <span className="date">{g.member_count} {g.member_count === 1 ? "member" : "members"}</span>
                  {g.role === "member" && <span className="date">Led by {g.leader_name}</span>}
                  {g.closed && <span className="date">Closed to new members</span>}
                </span>
              </div>
              <div className="ractions"><button className="ghost big" onClick={() => openGroup(g.id)}>{openId === g.id ? "Hide" : "Open"}</button></div>
            </div>

            {openId === g.id && (
              <div className="gdetail">
                {g.role === "leader" && (
                  <>
                    <p>Join code: <span className="code">{g.join_code}</span></p>
                    <div className="gactions">
                      <button className="ghost" onClick={() => { void navigator.clipboard?.writeText(g.join_code ?? ""); setNote("Code copied."); }}>Copy code</button>
                      <button className="ghost" onClick={() => { if (confirm("Make a new code? The old one will stop working.")) void run(async () => { await regenerateCode(g.id); return "New code created."; }); }}>New code</button>
                      <button className="ghost" onClick={() => run(async () => { await setGroupClosed(g.id, !g.closed); })}>{g.closed ? "Open joining" : "Close joining"}</button>
                      <button className="ghost" onClick={() => { if (confirm(`Delete "${g.name}" for everyone? This cannot be undone.`)) void run(async () => { await deleteGroup(g.id); setOpenId(null); return "Group deleted."; }); }}>Delete group</button>
                    </div>
                  </>
                )}
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Member</th><th>Role</th>{g.role === "leader" && <th>Lessons completed</th>}<th></th></tr></thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.user_id}>
                          <td>{m.display_name}</td>
                          <td>{m.role === "leader" ? "Leader" : "Member"}</td>
                          {g.role === "leader" && <td>{m.completed ?? 0} of {lessons.length}</td>}
                          <td>{g.role === "leader" && m.role === "member" && <button className="ghost" onClick={() => { if (confirm(`Remove ${m.display_name} from the group?`)) void run(async () => { await removeMember(g.id, m.user_id); }, g.id); }}>Remove</button>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {g.role === "member" && (
                  <div className="gactions"><button className="ghost" onClick={() => { if (confirm(`Leave "${g.name}"?`)) void run(async () => { await leaveGroup(g.id); setOpenId(null); return "You left the group."; }); }}>Leave group</button></div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
