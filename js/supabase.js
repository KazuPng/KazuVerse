// Koneksi Supabase. Isi 2 nilai ini dari Supabase → Project Settings → API.
// HANYA publishable (anon) key. JANGAN taruh service_role/secret key di sini.
const SUPABASE_URL = "https://hvwjcxssghnmtsjhpsxh.supabase.co";
const SUPABASE_KEY = "sb_publishable_0X_3vUulHIibLKwqtdLI5w_Hs3pmtk4";

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
