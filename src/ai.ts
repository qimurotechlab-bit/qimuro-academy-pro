import { supabase } from "./supabase";

// Calls the "ai-lesson" Edge Function with the learner's own sign-in. The AI key never reaches the browser.
export async function callAI(lesson: string, prompt: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke("ai-lesson", { body: { lesson, prompt } });
  if (error) {
    let msg = "The AI service is not available right now.";
    try { const j = await (error as unknown as { context: Response }).context.json(); if (j?.error) msg = j.error; } catch { /* keep the default */ }
    throw new Error(msg);
  }
  return String((data as { text?: string })?.text ?? "");
}
