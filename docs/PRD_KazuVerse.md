# PRD KazuVerse v1.0

Pemilik: Kazu.Png\_ (Graphic Designer) · Status: Draft 1 · Tanggal: 27 November 2026

## 1. Ringkasan

KazuVerse adalah website funpage milik Kazu.Png\_: etalase karya desain, kumpulan mini-tools, dan game koleksi kartu (gaya TCG Pokemon) yang terhubung dengan proyek Instagram. Pengunjung bisa membuat akun, membuka pack kartu dengan animasi spin/draw, mengisi book koleksi pribadi ala Pokedex, dan memakai tools desain dengan kuota harian. Gaya visual: Playful Neubrutalism, terang dan ceria.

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

- Frontend: HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa build. Satu file HTML per menu. Alasan: seluruh pengembangan bisa dilakukan dari tablet Android tanpa install apa pun.
- Library lewat CDN (tag script): supabase-js untuk koneksi backend; animasi dengan CSS 3D transform dan GSAP; confetti/partikel dengan canvas-confetti (opsional).
- Backend: Supabase (Auth, Postgres, Storage, Row Level Security, Edge Functions/RPC bila perlu).
- Repo: github.com/KazuPng/KazuVerse (publik), branch main.
- Hosting: Vercel, project kazutools (kazutools.vercel.app), terhubung ke repo. Framework Preset: Other, tanpa build command. Auto-deploy setiap push ke main.
- GitHub Pages dimatikan agar tidak bentrok dengan Vercel.
- Upgrade ke framework (misal Next.js) hanya jika web sudah besar dan dikerjakan dari laptop.
- Domain custom: opsional, bisa ditambah nanti di Vercel.

**Kunci Supabase.** Project URL dan publishable key ditaruh di js/supabase.js. Aman dipakai di browser selama RLS aktif di semua tabel. Secret/service\_role key dilarang ada di repo (repo publik) atau di file frontend mana pun.

**Struktur folder**

```text
KazuVerse/
├─ index.html        Home
├─ login.html
├─ gallery.html
├─ games.html        draw + book
├─ tools.html
├─ about.html        + changelog
├─ settings.html     profile + theme
├─ admin.html
├─ css/
│  └─ style.css      neubrutalism + tema
├─ js/
│  ├─ supabase.js    koneksi Supabase
│  ├─ auth.js        login, logout, role
│  ├─ draw.js
│  ├─ book.js
│  └─ tools.js
├─ assets/           gambar, suara, font
├─ docs/             PRD
└─ README.md
```

**Cara kerja dari tablet Android**

- Edit kode: github.dev (tekan titik di halaman repo), Add file → Upload files, atau app Spck Editor / Acode.
- Preview: push ke main, Vercel deploy otomatis, buka kazutools.vercel.app.
- Supabase dan Vercel diatur lewat dashboard web (Chrome, Desktop site).
- Navbar dipakai di banyak halaman: dimuat lewat satu file JS agar tidak copy-paste.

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
| v0.1 Fondasi | Struktur folder HTML/CSS/JS, deploy Vercel, koneksi Supabase, style neubrutalism, layout + navigasi |
| v0.2 Akun | Auth, profil, Settings (Profile, Theme), role admin |
| v0.3 Kartu | Admin panel kartu/set, database kartu, upload gambar |
| v0.4 Draw | Pack pertama + animasi reveal, logika drop di server, draw harian |
| v0.5 Book | Binder per akun, siluet, inspect 3D, sort/filter |
| v0.6 Tools | Remove BG, Pose Prompt Generator, kuota Free/VIP, alur VIP |
| v0.7 Konten | Home, Gallery, About, Changelog |
| v1.0 Rilis | Polesan, uji, SEO, mobile QA, pengumuman di Instagram |

## 12. Checklist Setup Awal

1. GitHub (KazuVerse): buat struktur folder bagian 4. index.html lama jadi Home, PRD pindah ke docs/. Matikan GitHub Pages (Settings → Pages).
2. Vercel (project kazutools): Settings → Git, connect KazuPng/KazuVerse branch main. Framework Preset Other, build command dan output directory dikosongkan. Tidak perlu environment variable. Deploy.
3. Supabase: Authentication → URL Configuration, Site URL https://kazutools.vercel.app, Redirect URLs tambah https://kazutools.vercel.app/\*\* dan http://localhost:3000/\*\*. Aktifkan provider Email.
4. Supabase: buat tabel profiles (bagian 8), RLS ON, bucket Storage avatars dan cards.
5. Daftar akun juliandoniel777@gmail.com lewat web, lalu ubah role menjadi admin lewat SQL editor Supabase.
6. Isi js/supabase.js dengan Project URL dan publishable key, push, tes login di kazutools.vercel.app.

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
