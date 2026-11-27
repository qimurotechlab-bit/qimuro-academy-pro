import { createClient } from "@supabase/supabase-js";

// The publishable key is designed to be public; Row Level Security protects the data.
export const supabase = createClient(
  "https://limypjsqhmzkkllglpjb.supabase.co",
  "sb_publishable_KVEsbkFHkNOZDUX6X_kLGw_f97jKe8n",
);
