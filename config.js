// Supabase: Project Settings > API Keys. Use the PUBLISHABLE (or anon) key only, never the secret key.
const SUPABASE_URL = "https://jeohscwmfjtkvwmrhcgw.supabase.co";
const SUPABASE_KEY = "sb_publishable_tUEPlwvhA8p9aCVaDVVo0Q_gVTvktO9";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
