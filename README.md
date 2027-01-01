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
v1.1: jalankan `docs/supabase_v1.1.sql` setelah v1.0 (tabel `store_items` untuk menu Store; barang diisi di panel admin > Store). Menu Portal (situs lain + donasi) tidak butuh SQL; daftar tautannya di `portal.html`.
v1.2: jalankan `docs/supabase_v1.2.sql` setelah v1.1 (kolom `store_items.discount_pct`). Checkout Store membuka DM Discord: isi `DISCORD_ID` di `js/store.js` (ID angka akun @kazu.alther) agar langsung ke profilnya.
v1.3: jalankan `docs/supabase_v1.3.sql` setelah v1.2 (tabel `store_codes` + fungsi `check_store_code`). Kode dikelola di admin > Store > Kode Diskon.
v1.4: jalankan `docs/supabase_v1.4.sql` setelah v1.3 (tier akun member/premium/legend + fungsi `admin_set_tier`). Tier diatur admin di panel Draw (Atur tier). Notifikasi dan submenu tidak butuh SQL. Email kontak: kazuverse.support@gmail.com (email login pemilik/admin di `js/auth.js` `KV.OWNER_EMAIL` tidak berubah).
v1.5: tanpa SQL baru. Halaman baru `information.html` dan `pricing.html` (harga Premium 25K, Legend 40K ada di `pricing.html`; checkout lewat DM Discord memakai `DISCORD_ID` yang sama dengan `js/store.js`).
v1.7: jalankan `docs/supabase_v1.7.sql` setelah v1.6 (kolom `profiles.tier_until`, tabel `tier_grants`, `kv_notices`, `usage_events`, fungsi `admin_grant_tier`, `admin_users`, `admin_user_detail`, `admin_stats`, `kv_track`, `kv_tier_sync`, `kv_my_notices`). Admin Dashboard di `/admin`: Ringkasan, Pengguna & Tier (tier berjangka, otomatis kembali ke Member saat habis, notifikasi mulai/habis), Game Kartu (Kartu, Set, Pack), Store (Barang, Kode Diskon), Log. Ikon baru `assets/icons/rank.png` dan `triquetra.png`.
v1.6: jalankan `docs/supabase_v1.6.sql` setelah v1.4 (v1.5 tanpa SQL). Menambah menu Search All (`search.html`, `js/search.js`), ID Card (`js/idcard.js`), status Online (`js/online.js`, tabel `presence`), kolom privasi `profiles.show_online` dan `show_binder`, pembatas laju, dan constraint validasi profil. Setelah SQL dijalankan, uji: buka `/search`, cari nama, buka ID Card, cek lampu hijau di topbar.

v1.8: tanpa SQL baru. Online User memakai Supabase Realtime Presence (channel `kv-online`, aktif otomatis; bila gagal kembali ke polling `kv_online_count`). Admin Dashboard: filter/urut/cari pengguna, Cabut tier (`admin_grant_tier` dengan tier member), Perpanjang cepat, ekspor CSV, Ringkasan auto-refresh, Log berfilter. Ikon lampu di foto daftar online dihapus; bug Changelog dan kapsul tier Legend diperbaiki; skeleton loading.

v1.9: jalankan `docs/supabase_v1.9.sql` (tabel `kv_friends`, `kv_inbox`, `kv_inbox_reads`; fungsi `kv_friend_request/respond/remove/list`, `kv_inbox_list/read`, `admin_broadcast/_list/_delete`). Tombol Online User kini melayang kanan bawah dengan tab Semua dan Teman Anda. Notifikasi: hasil Draw (lokal), klaim login, teman, broadcast admin. Admin > Broadcast. Loader global di `js/layout.js`, `js/supabase.js` memakai `window.fetch` saat panggilan agar ikut terhitung.

v1.9.1: tanpa SQL baru. Skeleton loading gaya netral (js/layout.js `KV.skel`, kerangka halaman `.pgsk`), `KV.inside(e, selector)` (composedPath) untuk klik-di-luar-panel, jam berakhir langganan otomatis/manual di Admin, `KV.fdt`/`KV.tierLeft` untuk tampilan waktu.

v1.9.2: jalankan `docs/supabase_v1.9.2.sql` (tabel `gallery_items`, bucket publik `gallery`, fungsi `kv_gal_admin`). Skeleton loading kini memakai layout asli halaman (`js/layout.js`, `html.kv-ld`). Dropdown sidebar kembali otomatis ke bawaan. Bug login: `signOut` kini `scope: "local"` (sebelumnya global, mencabut sesi semua perangkat) + tab lain ikut sinkron. Gallery: mode Admin (CRUD, upload banyak, metadata otomatis, aksi massal), gambar digambar lewat canvas dan tanpa unduhan.

v1.9.3: jalankan `docs/supabase_v1.9.3.sql` setelah v1.9.2 (kolom `gallery_items.like_count`, tabel `gallery_likes`, fungsi `gal_toggle_like`). Gallery: Mode Admin dipindah ke Admin Dashboard > Gallery (`js/gal-admin.js`, kode bersama `js/gal-core.js`), grid poster murni, lightbox kapsul baru, Suka dan urutan Terpopuler, ikon hapus baru `assets/icons/trash.png`. Langganan Permanen (tanpa SQL; `tier_until` 2999-12-31). Changelog dan PRD v1.9.1 dan v1.9.2 dilengkapi.

v1.9.4: tanpa SQL baru. Panel bertabrakan saling menutup, label kartu menu BUKA, latar lightbox blur, tier Legend hologram, tombol suka kristal, ikon `close.png` dan `like.png`, perbaikan toggle privasi (`KV.updateProfile`).

v1.9.5: tanpa SQL baru. Remove BG aktif (`remove-bg.html`, `js/removebg.js`, CSP `vercel.json` menambah staticimgly.com), tekstur tier Legend kristal acak dan Premium emas berkarat (`assets/tex-*.png`), panah lightbox pakai ikon arrow.

v1.9.9: halaman tier ada di `tierlist.html` (/pricing dialihkan). Tool, sub-menu, dan nama menu Tools diatur di Admin > Tools Menu (disimpan di `site_content` kunci `cards`, field `_tools`). Jalankan `docs/supabase_v1.9.9.sql` (hadiah login jadi koin). Di UI "draw/token" disebut Koin, kolom database tetap `*_draws`. Pratinjau link: tag `og:` di tiap HTML, gambar `assets/og-kazuverse.jpg`. CSP tanpa `unsafe-inline` untuk skrip: skrip halaman ada di `js/pages/`, jangan tulis `<script>` inline atau atribut `on...=`. Shortcut di `js/shortcuts.js`.

v1.9.8: tanpa SQL baru. Loader tanpa panel, kapsul kartu dan dropdown Admin > Konten didesain ulang. `assets/loader/run.webp`, `sleep.webp`, `peek.webp` tidak dipakai lagi (boleh dihapus).

v1.9.7: jalankan `docs/supabase_v1.9.7.sql` (tabel `site_content`). Maskot loading (`js/loader.js`, `assets/loader/`), kapsul kegunaan, Admin > Konten untuk kartu menu dan changelog (`js/content.js`, `js/content-admin.js`, `js/changelog.js`).

v1.9.6: Remove BG gratis untuk semua tanpa batas (tanpa SQL). Mesin Transformers.js (MODNet, BiRefNet lite); model diunduh dari Hugging Face dan di-cache browser, tidak disimpan di repo.
