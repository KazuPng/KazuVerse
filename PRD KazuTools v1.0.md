# PRD KazuTools v1.0

Pemilik: Kazu.Png\_ (Graphic Designer) · Status: Draft 1 · Tanggal: 27 November 2026

## 1. Ringkasan

KazuTools adalah website funpage milik Kazu.Png\_: etalase karya desain, kumpulan mini-tools, dan game koleksi kartu (gaya TCG Pokemon) yang terhubung dengan proyek Instagram. Pengunjung bisa membuat akun, membuka pack kartu dengan animasi spin/draw, mengisi book koleksi pribadi ala Pokedex, dan memakai tools desain dengan kuota harian. Gaya visual: Playful Neubrutalism, terang dan ceria.

## 2. Tujuan dan Non-Tujuan

**Tujuan**

- Menampilkan identitas dan karya Kazu.Png\_ dengan gaya yang fun dan mudah diingat.
- Memberi alasan pengunjung kembali lewat game kartu koleksi dan tools gratis.
- Memberi admin (Kazu) kontrol penuh atas kartu, user, VIP, dan versi/changelog tanpa coding ulang.
- Berjalan murni di stack gratis/murah: GitHub, Vercel, Supabase.

**Non-Tujuan (v1.0)**

- Tidak ada pembayaran online otomatis. VIP dikonfirmasi manual oleh admin.
- Tidak ada trading/marketplace kartu antar user (masuk daftar ide v1.x).
- Tidak ada uang sungguhan di dalam game; kartu hanya koleksi.

## 3. Peran Pengguna

| Peran | Akses |
| --- | --- |
| Guest (belum login) | Lihat Home, About, Changelog, galeri. Bisa coba demo pack (tidak tersimpan). |
| Free | Akun gratis. Book pribadi, draw pack harian, tools dengan batas 3x per hari per tool. |
| VIP | Semua fitur Free dengan batas tools lebih tinggi dan bonus draw. Didapat setelah beli Kazu Pack dan disetujui admin. |
| Admin | Hanya akun juliandoniel777@gmail.com yang didaftarkan sebagai admin di Supabase. Akses penuh: lihat/ubah semua user, kartu, pack, VIP, changelog, pengaturan situs. |

Penting: status admin disimpan di database (kolom role di tabel profil), dicek di sisi server lewat Row Level Security. Pengecekan email di frontend saja tidak aman.

## 4. Tech Stack dan Infrastruktur

- Frontend: Next.js (App Router) + TypeScript + Tailwind CSS. Alasan: cocok dengan Vercel, routing menu mudah, bisa tumbuh.
- Animasi: Framer Motion (UI dan spin kartu), CSS 3D transform untuk flip/inspect kartu, opsional Lottie/canvas untuk efek partikel.
- Backend: Supabase (Auth, Postgres, Storage, Row Level Security, Edge Functions bila perlu).
- Hosting: Vercel, project kazutools.vercel.app, terhubung ke repo GitHub (auto-deploy setiap push ke main, preview deploy untuk branch lain).
- Domain custom: opsional, bisa ditambah nanti di Vercel.

**Environment variables (di Vercel dan file lokal .env.local)**

- NEXT\_PUBLIC\_SUPABASE\_URL = URL project Supabase.
- NEXT\_PUBLIC\_SUPABASE\_ANON\_KEY = publishable key Supabase (aman dipakai di browser selama RLS aktif).
- Service role / secret key tidak boleh ada di frontend atau repo. Jika dibutuhkan, simpan hanya di Vercel (server-side) atau Edge Function.

## 5. Panduan Desain (Playful Neubrutalism)

- Warna terang: latar krem/putih, aksen kuning, pink, biru, hijau mint. Satu warna aksen utama per halaman.
- Border tebal hitam (3-4px), sudut sedikit membulat, bayangan keras offset (tanpa blur), misal 4px 4px 0 hitam.
- Tombol memantul saat hover/tekan (geser ke bawah-kanan, bayangan mengecil).
- Tipografi: judul tebal dan playful (misal Lilita One atau Bungee), isi mudah dibaca (misal Poppins/DM Sans).
- Stiker, ikon blocky, dan maskot kecil Kazu untuk empty state dan loading.
- Mobile-first. Navigasi: sidebar di desktop, bottom bar di mobile.
- Tema: Default (neubrutalism terang), Light (lebih tenang), Dark. Semua memakai design token agar konsisten.
- Hormati prefers-reduced-motion dan sediakan toggle suara/animasi.

## 6. Struktur Menu dan Fitur

### 6.1 Home

- Hero perkenalan Kazu.Png\_ dan pintasan ke Games, Tools, Gallery.
- Kartu sorotan: pack terbaru, kartu rarity tertinggi yang baru ditambahkan, update versi terakhir.
- Pengumuman dari admin (banner).
- Progres singkat koleksi user yang login.

### 6.2 Gallery (Showcase Kazu.Png\_)

- Grid karya desain dengan kategori/tag, tampilan detail, dan tautan ke Instagram.
- Dikelola admin (upload ke Supabase Storage). Ini inti tujuan awal situs sebagai portofolio.

### 6.3 Games

**A. Draw / Spin Pack**

- Beberapa jenis pack, tiap pack punya trik/mekanik berbeda, contoh: Swipe Pack (geser untuk merobek), Spin Wheel (putar roda), Tap Rush (ketuk cepat mengisi bar), Shake/Hold (tahan untuk charge). Daftar final dipilih di fase desain.
- Animasi mengacu pada dua video referensi yang diberikan (pokemon\_spin\_ref.mp4 dan spin-draw\_ref.mp4). Breakdown detail (urutan frame, durasi, easing, suara, efek rarity) dibuat di fase desain gameplay sebelum implementasi.
- Hasil draw: 1 sampai N kartu per pack, reveal satu per satu, efek khusus untuk rarity tinggi (glow, foil, confetti).
- Peluang drop ditentukan di server (bukan di browser) agar tidak bisa dicurangi. Tabel peluang bisa diatur admin.
- Kartu duplikat: jumlah bertambah (xN) dan bisa dikonversi menjadi mata uang game (opsi, lihat Pertanyaan Terbuka).

**B. Book (Binder ala Pokedex)**

- Buku per akun, halaman bisa di-next/prev dengan animasi balik halaman. Grid kartu per halaman (misal 3x3 desktop, 2x3 mobile).
- Menampilkan total kartu dimiliki dibanding total kartu yang ada (misal 42 / 120) dan progres per set/seri.
- Kartu yang belum dimiliki tampil sebagai siluet gelap dengan nomor slot. Kartu yang dimiliki tampil penuh.
- Klik kartu terbuka membuka Inspect: tampilan besar, bisa diputar/dimiringkan (tilt 3D mengikuti kursor/sentuhan), efek foil holo, info nama, rarity, seri, nomor, tanggal didapat, jumlah dimiliki, deskripsi.
- Urutkan dan filter: nomor, rarity, nama, terbaru didapat, seri, hanya dimiliki, hanya belum dimiliki. Pencarian nama.
- Privasi: book hanya bisa dilihat pemiliknya (RLS). Admin bisa melihat semua. Opsi di Settings untuk membagikan book lewat tautan publik (default mati).

### 6.4 Tools

- Remove BG: hapus latar gambar. Opsi implementasi: di browser (model WebAssembly, gratis, tanpa biaya server) atau API pihak ketiga (berbayar). Rekomendasi awal: di browser.
- Pose Prompt Generator: menghasilkan prompt pose untuk referensi gambar. Rekomendasi awal: berbasis template/kombinasi opsi (gratis, cepat); AI bisa ditambah nanti bila siap menanggung biaya.
- Tool lain bisa ditambah admin lewat daftar tools di database (nama, ikon, status, level akses).
- Kuota: Free 3x per hari per tool. VIP batas lebih tinggi (angka final ditentukan admin, misal 30x). Reset harian pukul 00:00 WIB (Asia/Jakarta). Indikator sisa kuota tampil di setiap tool.
- Kuota dicek dan dicatat di server (tabel penggunaan tools), bukan di browser.

### 6.5 Akun VIP dan Kazu Pack

- User membeli Kazu Pack lewat jalur yang ditentukan admin (misal DM Instagram).
- Di web, user menekan Ajukan VIP, mengisi catatan/bukti, status menjadi Pending.
- Admin melihat antrean, memilih Setujui atau Tolak, bisa menentukan masa aktif (permanen atau sampai tanggal tertentu).
- Badge VIP tampil di profil. Admin bisa mencabut VIP kapan saja.

### 6.6 About

- Tentang Kazu: cerita singkat, skill, tautan Instagram dan kontak.
- Tentang Website: tujuan KazuTools, cara kerja, FAQ, kredit.
- Submenu Changelog / Update Info: daftar versi (v1.0, v1.1, ...) dengan tanggal, ringkasan, dan daftar perubahan (Baru, Diperbaiki, Diubah). Versi dan isinya ditulis admin lewat panel admin. Versi terbaru ditampilkan di footer dan Home.

### 6.7 Settings

- Profile: foto profil (upload ke Storage), nickname, bio, pronoun, email (baca saja), logout.
- Theme: Default, Light, Dark. Disimpan di akun dan di perangkat.
- Account: ganti password, hapus akun, ekspor data.
- Preferensi: efek suara, animasi (penuh/dikurangi), bahasa (Indonesia/English).
- Privacy: visibilitas profil dan book.
- Notifikasi: pengumuman dan update versi.

### 6.8 Admin Panel (hanya admin)

- Kartu: tambah/edit/hapus/nonaktifkan kartu (gambar, nama, rarity, seri, nomor, deskripsi, status aktif).
- Pack: atur jenis pack, isi, peluang drop, harga/syarat, jadwal event.
- User: cari user, lihat/ubah profil, role, status VIP, reset kuota, banned/suspend, beri kartu atau tiket draw manual, lihat book mereka.
- Antrean VIP: setujui/tolak.
- Gallery: kelola karya.
- Changelog dan pengumuman: tulis versi baru dan banner.
- Statistik dasar: jumlah user, draw per hari, tools paling dipakai.
- Audit log: catatan aksi admin.

## 7. Sistem Kartu

- Rarity (usulan, bisa diubah): Common, Uncommon, Rare, Epic, Legendary, Secret. Setiap rarity punya warna, frame, dan efek reveal sendiri.
- Seri/Set: kartu dikelompokkan, progres dihitung per set.
- Variasi: kartu bisa punya varian foil/alternate art (opsional v1.x).
- Sumber kesempatan draw: draw harian gratis, tiket dari event/admin, bonus VIP.
- Pity system (opsional): setelah N draw tanpa rarity tinggi, peluang naik.

## 8. Model Data (Supabase / Postgres)

| Tabel | Isi utama |
| --- | --- |
| profiles | id (= auth user), nickname, bio, pronoun, avatar\_url, role (user/admin), tier (free/vip), vip\_until, theme, created\_at |
| cards | id, number, name, rarity, set\_id, image\_url, description, is\_active |
| sets | id, name, cover\_url, is\_active |
| packs | id, name, mechanic, cost\_type, drop\_table (jsonb), is\_active |
| user\_cards | user\_id, card\_id, quantity, first\_obtained\_at |
| draw\_history | id, user\_id, pack\_id, result (jsonb), created\_at |
| tools | id, slug, name, is\_active, free\_limit, vip\_limit |
| tool\_usage | user\_id, tool\_id, used\_at (dihitung per hari WIB) |
| vip\_requests | id, user\_id, note, status, reviewed\_by, created\_at |
| changelog | id, version, title, released\_at, items (jsonb) |
| announcements | id, text, active\_from, active\_to |
| gallery\_items | id, title, image\_url, tags, link, sort\_order |
| audit\_log | id, admin\_id, action, target, created\_at |

**Aturan keamanan (RLS)**

- profiles: user baca/ubah miliknya sendiri; admin akses semua. Role dan tier tidak boleh diubah user sendiri.
- user\_cards, draw\_history, tool\_usage: user hanya baca miliknya; penulisan hanya lewat fungsi server (RPC/Edge Function), bukan insert langsung dari browser.
- cards, sets, packs, tools, changelog, gallery\_items: semua orang baca yang aktif; hanya admin yang menulis.
- Storage: bucket avatar (user menulis miliknya), bucket kartu/galeri (hanya admin menulis, publik membaca).

## 9. Saran Tambahan (agar lebih enak dipakai)

**Prioritas tinggi (disarankan masuk v1.0)**

- Login Google selain email/password, plus reset password.
- Onboarding singkat untuk user baru (pilih nickname, dapat pack perkenalan gratis).
- Daily reward / draw harian dengan streak.
- Share kartu: tombol bagikan gambar kartu ke Instagram Story/WA.
- Halaman 404 dan loading bergaya maskot, notifikasi toast yang konsisten.
- Mode maintenance yang bisa dinyalakan admin.

**Prioritas menengah (v1.x)**

- Achievements/badge (misal Kolektor 50 kartu, Pull Legendary pertama).
- Leaderboard kolektor (opt-in).
- Wishlist kartu dan tautan book publik.
- PWA agar bisa dipasang di layar utama HP.
- Event musiman dan pack terbatas.
- Halaman Feedback / Report bug, dan komentar pada karya galeri.
- Trading antar user (butuh aturan anti-curang).

**Teknis**

- Rate limiting pada draw dan tools, validasi server untuk semua aksi.
- Optimasi gambar (WebP, lazy load), SEO dan Open Graph preview untuk tiap halaman.
- Backup database berkala, monitoring error (misal Sentry tier gratis), analitik ringan (Vercel Analytics).
- Halaman Terms dan Privacy sederhana.

## 10. Kebutuhan Non-Fungsional

- Performa: halaman utama muat kurang dari 3 detik di jaringan 4G; animasi 60fps di HP menengah.
- Keamanan: RLS aktif di semua tabel, tidak ada secret key di frontend, probabilitas drop dihitung di server.
- Aksesibilitas: kontras tinggi, fokus keyboard, alt text, opsi kurangi animasi.
- Kompatibilitas: Chrome, Safari (iOS), Firefox, Edge versi terbaru; responsif 360px ke atas.
- Bahasa: Indonesia (utama), English (opsional).

## 11. Roadmap Versi

| Versi | Isi |
| --- | --- |
| v0.1 Fondasi | Setup repo, Next.js, deploy Vercel, koneksi Supabase, design system neubrutalism, layout + navigasi |
| v0.2 Akun | Auth, profil, Settings (Profile, Theme), role admin |
| v0.3 Kartu | Admin panel kartu/set, database kartu, upload gambar |
| v0.4 Draw | Pack pertama + animasi reveal, logika drop di server, draw harian |
| v0.5 Book | Binder per akun, siluet, inspect 3D, sort/filter |
| v0.6 Tools | Remove BG, Pose Prompt Generator, kuota Free/VIP, alur VIP |
| v0.7 Konten | Home, Gallery, About, Changelog |
| v1.0 Rilis | Polesan, uji, SEO, mobile QA, pengumuman di Instagram |

## 12. Checklist Setup Awal

1. GitHub: buat struktur proyek Next.js di repo kosong, push ke main.
2. Vercel: Import repo di project kazutools, framework preset Next.js, isi environment variables (bagian 4), deploy.
3. Supabase: aktifkan Auth (Email, Google), buat tabel sesuai bagian 8, aktifkan RLS, buat bucket Storage.
4. Daftarkan akun juliandoniel777@gmail.com, lalu ubah role-nya menjadi admin lewat SQL editor Supabase.
5. Atur Site URL dan Redirect URL di Supabase Auth ke https://kazutools.vercel.app.

## 13. Pertanyaan Terbuka

1. Mata uang/tiket draw: draw gratis berapa kali per hari, apakah ada koin dari duplikat?
2. Batas harian VIP untuk tools: berapa kali?
3. Berapa jenis pack dan trik di v1.0, dan seperti apa breakdown animasi dari video referensi?
4. Daftar rarity final dan jumlah kartu awal (misal 30-50 kartu untuk peluncuran)?
5. Remove BG: di browser (gratis) atau API berbayar? Pose Prompt: template atau AI?
6. Apakah kartu dibuat dari karya Kazu sendiri (ilustrasi asli) sehingga tidak ada isu hak cipta?
7. Login Google dibutuhkan di v1.0?
8. Bahasa: hanya Indonesia atau dua bahasa?
9. Pakai domain custom?
