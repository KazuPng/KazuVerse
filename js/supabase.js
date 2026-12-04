// Koneksi Supabase. Isi 2 nilai ini dari Supabase → Project Settings → API.
// HANYA publishable (anon) key. JANGAN taruh service_role/secret key di sini.
const SUPABASE_URL = "https://hvwjcxssghnmtsjhpsxh.supabase.co";
const SUPABASE_KEY = "sb_publishable_0X_3vUulHIibLKwqtdLI5w_Hs3pmtk4";

// v1.9.2: fetch dipanggil lewat window.fetch saat dipakai (bukan disalin saat dibuat) supaya loader global bisa menghitung permintaan.
window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  global: { fetch: (...a) => window.fetch(...a) },
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
