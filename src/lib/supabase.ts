import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://placeholder.supabase.co";

const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_local_placeholder";

const supabaseClient = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const supabase = supabaseClient;
export const getSupabaseClient = () => supabaseClient;
