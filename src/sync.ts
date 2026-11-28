import { db, type Project } from "./db";
import { supabase } from "./supabase";

// Local-first: the device database is the source of truth while working;
// this module copies changes to/from the learner's account when online.
let userId: string | null = null;
let timer = 0;
let running = false;

export const setSyncUser = (id: string | null) => { userId = id; };

const iso = (ms: number) => new Date(ms).toISOString();
const toRow = (p: Project) => ({
  id: p.id, name: p.name, language: p.language, code: p.code,
  updated_at: iso(p.updatedAt), deleted_at: p.deletedAt ? iso(p.deletedAt) : null,
});
const fromRow = (r: any, uid: string): Project => ({
  id: r.id, name: r.name, language: r.language, code: r.code,
  updatedAt: Date.parse(r.updated_at), userId: uid, dirty: 0,
});

// Work created while signed out becomes part of the account on sign-in.
export const adoptLocalProjects = (uid: string) =>
  Promise.all([
    db.projects.filter((p) => !p.userId).modify({ userId: uid, dirty: 1 }),
    db.progress.filter((p) => !p.userId).modify({ userId: uid, dirty: 1 }),
  ]);

// Lesson progress: newest code wins, but a completed lesson is never un-completed.
async function syncProgress(uid: string) {
  const { data, error } = await supabase.from("lesson_progress").select("*");
  if (error) throw error;
  for (const r of data ?? []) {
    const l = await db.progress.get(r.lesson_id);
    const at = Date.parse(r.updated_at);
    if (!l) { await db.progress.add({ lessonId: r.lesson_id, code: r.code, passed: r.passed, updatedAt: at, userId: uid, dirty: 0 }); continue; }
    const passed = l.passed || r.passed;
    if (at > l.updatedAt) await db.progress.put({ ...l, code: r.code, passed, updatedAt: at, userId: uid, dirty: passed !== r.passed ? 1 : 0 });
    else if (passed !== l.passed) await db.progress.update(l.lessonId, { passed, dirty: 1 });
  }
  const dirty = await db.progress.where("dirty").equals(1).and((p) => p.userId === uid).toArray();
  if (dirty.length) {
    const { error: e2 } = await supabase.from("lesson_progress").upsert(
      dirty.map((p) => ({ user_id: uid, lesson_id: p.lessonId, code: p.code, passed: p.passed, updated_at: iso(p.updatedAt) })),
      { onConflict: "user_id,lesson_id" },
    );
    if (e2) throw e2;
    for (const p of dirty) {
      await db.progress.where("lessonId").equals(p.lessonId).and((x) => x.updatedAt === p.updatedAt).modify({ dirty: 0 });
    }
  }
}

export async function syncNow() {
  const uid = userId;
  if (!uid || running || !navigator.onLine) return;
  running = true;
  try {
    // 1. Pull everything the account has and merge it in.
    const { data, error } = await supabase.from("projects").select("*");
    if (error) throw error;
    for (const r of data ?? []) {
      const l = await db.projects.get(r.id);
      if (!l) { if (!r.deleted_at) await db.projects.add(fromRow(r, uid)); continue; }
      if (l.userId !== uid || Date.parse(r.updated_at) <= l.updatedAt) continue;
      // Remote is newer. If this device also has unsynced edits, keep them as a copy, never lose work.
      if (l.dirty && !l.deletedAt) {
        await db.projects.add({ ...l, id: crypto.randomUUID(), name: `${l.name} (my copy)`, updatedAt: Date.now(), dirty: 1 });
      }
      if (r.deleted_at) await db.projects.delete(l.id); else await db.projects.put(fromRow(r, uid));
    }
    // 2. Push local changes.
    const dirty = await db.projects.where("dirty").equals(1).and((p) => p.userId === uid).toArray();
    if (dirty.length) {
      const { error: e2 } = await supabase.from("projects").upsert(dirty.map(toRow));
      if (e2) throw e2;
      for (const p of dirty) {
        const unchanged = db.projects.where("id").equals(p.id).and((x) => x.updatedAt === p.updatedAt);
        if (p.deletedAt) await unchanged.delete(); else await unchanged.modify({ dirty: 0 });
      }
    }
    try { await syncProgress(uid); } catch (err) { console.warn("Progress sync failed, will retry:", err); }
  } catch (err) {
    console.warn("Sync failed, will retry:", err);
  } finally {
    running = false;
  }
}

export const requestSync = () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(), 800);
};

export async function signOutSafely() {
  await syncNow();
  const uid = userId;
  const pending = uid
    ? (await db.projects.where("dirty").equals(1).and((p) => p.userId === uid).count())
      + (await db.progress.where("dirty").equals(1).and((p) => p.userId === uid).count())
    : 0;
  if (pending && !confirm("Some of your work has not synced yet and will be lost on this device if you sign out. Sign out anyway?")) return;
  if (uid) { await db.projects.where("userId").equals(uid).delete(); await db.progress.clear(); }
  await supabase.auth.signOut();
}

// Permanently deletes the account on the server (projects, progress and profile go with it), then clears this device.
export async function deleteAccount() {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) throw error;
  await db.projects.clear();
  await db.progress.clear();
  await supabase.auth.signOut({ scope: "local" });
}
