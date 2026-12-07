// Supabase: Project Settings > API Keys. Use the PUBLISHABLE (or anon) key only, never the secret key.
const SUPABASE_URL = "https://YOUR-PROJECT-REF.supabase.co";
const SUPABASE_KEY = "YOUR-PUBLISHABLE-KEY";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
