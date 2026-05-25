import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://vcsplonytqsiysaxudok.supabase.co";

const supabaseAnonKey =
  "sb_publishable_RzYFm2eIbezns4w9XMoFZg_gsac9oln";

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);