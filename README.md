# KazuVerse

Funpage Kazu.Png_: gallery, tools, game kartu koleksi. PRD: `docs/PRD_KazuVerse.md`.

## Setup
1. Isi `js/supabase.js` (Project URL + publishable key). Jangan pernah commit secret/service_role key.
2. Push ke `main` → Vercel auto-deploy (Framework Preset: Other, tanpa build).
3. Supabase → Authentication → URL Configuration → Site URL `https://kazutools.vercel.app`.

## Status
v0.1 Fondasi: struktur, layout, tema, auth dasar.
v0.7 Draw: jalankan `docs/supabase_v0.7.sql` di Supabase SQL Editor sekali. Admin hanya akun pemilik.
v0.8: jalankan `docs/supabase_v0.8.sql` setelah v0.7. `vercel.json` mengatur URL bersih dan header keamanan.
v0.9: jalankan `docs/supabase_v0.9.sql` setelah v0.8 (open_packs + admin_grant_draws). Beranda kini di `/` (`/home` dialihkan). Di Supabase → Authentication → URL Configuration pastikan Redirect URLs memuat `https://kazu-verse.vercel.app/**`.
v1.0: jalankan `docs/supabase_v1.0.sql` setelah v0.9 (kolom `sets.back_url` untuk desain belakang kartu per set).
