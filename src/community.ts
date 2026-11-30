import { supabase } from "./supabase";

export type Relation = "none" | "sent" | "received" | "connected";
export type Person = { user_id: string; display_name: string; headline: string; location: string; skills: string[]; relation: Relation };
export type MyProfile = { display_name: string; headline: string; location: string; skills: string[]; discoverable: boolean };
export type Link = { id: string; other: string; display_name: string; headline: string; status: "pending" | "accepted"; direction: "incoming" | "outgoing"; created_at: string };
export type Blocked = { user_id: string; display_name: string };

type Res<T> = { data: T | null; error: { message: string } | null };
const ok = <T,>(r: Res<T>): T => { if (r.error) throw new Error(r.error.message); return r.data as T; };

export const getMyProfile = async () =>
  ok(await supabase.from("people").select("display_name, headline, location, skills, discoverable").maybeSingle()) as MyProfile | null;
export const getIsMinor = async () =>
  !!(ok(await supabase.from("profiles").select("is_minor").maybeSingle()) as { is_minor: boolean } | null)?.is_minor;
export const saveMyProfile = async (p: MyProfile) =>
  ok(await supabase.rpc("save_my_profile", { p_name: p.display_name, p_headline: p.headline, p_location: p.location, p_skills: p.skills, p_discoverable: p.discoverable }));
export const searchPeople = async (q: string) => (ok(await supabase.rpc("search_people", { p_query: q })) ?? []) as Person[];
export const sendNudge = async (to: string) => ok(await supabase.rpc("send_nudge", { p_to: to })) as string;
export const respond = async (id: string, accept: boolean) => ok(await supabase.rpc("respond_connection", { p_id: id, p_accept: accept }));
export const removeLink = async (other: string) => ok(await supabase.rpc("remove_connection", { p_other: other }));
export const blockUser = async (u: string) => ok(await supabase.rpc("block_user", { p_user: u }));
export const unblockUser = async (u: string) => ok(await supabase.rpc("unblock_user", { p_user: u }));
export const listBlocks = async () => (ok(await supabase.rpc("my_blocks")) ?? []) as Blocked[];
export const listLinks = async () => (ok(await supabase.rpc("my_connections")) ?? []) as Link[];
export const pendingCount = async () => (ok(await supabase.rpc("my_pending_count")) ?? 0) as number;
export const reportUser = async (u: string, reason: string) => ok(await supabase.rpc("report_user", { p_user: u, p_reason: reason }));

export type Group = { id: string; name: string; description: string; role: "leader" | "member"; member_count: number; join_code: string | null; closed: boolean; leader_name: string };
export type Member = { user_id: string; display_name: string; role: "leader" | "member"; joined_at: string; completed: number | null };
export const listGroups = async () => (ok(await supabase.rpc("my_groups")) ?? []) as Group[];
export const listMembers = async (g: string) => (ok(await supabase.rpc("group_member_list", { p_group: g })) ?? []) as Member[];
export const createGroup = async (name: string, description: string) => ok(await supabase.rpc("create_group", { p_name: name, p_description: description }));
export const joinGroup = async (code: string) => ok(await supabase.rpc("join_group", { p_code: code })) as string;
export const leaveGroup = async (g: string) => ok(await supabase.rpc("leave_group", { p_group: g }));
export const removeMember = async (g: string, u: string) => ok(await supabase.rpc("remove_member", { p_group: g, p_user: u }));
export const setGroupClosed = async (g: string, closed: boolean) => ok(await supabase.rpc("set_group_closed", { p_group: g, p_closed: closed }));
export const regenerateCode = async (g: string) => ok(await supabase.rpc("regenerate_code", { p_group: g })) as string;
export const deleteGroup = async (g: string) => ok(await supabase.rpc("delete_group", { p_group: g }));

export type Published = { id: string; owner: string; owner_name: string; title: string; description: string; language: "python" | "javascript"; audience: "members" | "group"; group_name: string | null; published_at: string };
export type PublishedFull = Published & { code: string };
export type MyPublished = { source_project: string; id: string; title: string; description: string; audience: "members" | "group"; group_id: string | null; published_at: string };
export const listPublished = async (scope: "members" | "group", group: string | null, q: string) =>
  (ok(await supabase.rpc("list_published", { p_scope: scope, p_group: group, p_query: q })) ?? []) as Published[];
export const getPublished = async (id: string) => ((ok(await supabase.rpc("get_published", { p_id: id })) ?? []) as PublishedFull[])[0] ?? null;
export const myPublished = async () => (ok(await supabase.rpc("my_published")) ?? []) as MyPublished[];
export const unpublishProject = async (source: string) => ok(await supabase.rpc("unpublish_project", { p_source: source }));
export const publishProject = async (a: { source: string; title: string; description: string; language: string; code: string; audience: "members" | "group"; group: string | null }) =>
  ok(await supabase.rpc("publish_project", { p_source: a.source, p_title: a.title, p_description: a.description, p_language: a.language, p_code: a.code, p_audience: a.audience, p_group: a.group }));
