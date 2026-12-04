import { supabase } from "./supabase";

// Calls the "ai-lesson" Edge Function with the learner's own sign-in. The AI key never reaches the browser.
// On failure the learner sees a plain message plus a short code, and the admin sees the detail in Admin, AI.
export async function callAI(lesson: string, prompt: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke("ai-lesson", { body: { lesson, prompt } });
  if (error) {
    let msg = "The AI service is not available right now.";
    let code = "network";
    const res = (error as unknown as { context?: Response }).context;
    if (res) {
      code = `http_${res.status}`;
      try { const j = await res.json(); if (j?.error) msg = j.error; if (j?.code) code = j.code; } catch { /* keep the defaults */ }
    }
    throw new Error(`${msg} (${code})`);
  }
  return String((data as { text?: string })?.text ?? "");
}
