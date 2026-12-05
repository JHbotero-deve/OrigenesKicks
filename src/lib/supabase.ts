import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "Faltan la URL y la clave pública de Supabase en la configuración de la aplicación.",
  );
}

const supabaseClient = createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export const supabase = supabaseClient;
export const getSupabaseClient = () => supabaseClient;
