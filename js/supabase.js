// Koneksi Supabase. Isi 2 nilai ini dari Supabase → Project Settings → API.
// HANYA publishable (anon) key. JANGAN taruh service_role/secret key di sini.
const SUPABASE_URL = "ISI_PROJECT_URL";
const SUPABASE_KEY = "ISI_PUBLISHABLE_KEY";

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
