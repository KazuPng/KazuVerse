# PRD KazuVerse

Pemilik: Kazu.Png\_ (Graphic Designer) · Status: Draft 3 · Dibuat: 27 November 2026 · Diperbarui: 8 Desember 2026 · Versi situs saat ini: v1.9.6

## 1. Ringkasan

KazuVerse adalah website funpage milik Kazu.Png\_: etalase karya desain, kumpulan mini-tools, dan game koleksi kartu (gaya TCG Pokemon) yang terhubung dengan proyek Instagram. Pengunjung bisa membuat akun, membuka pack kartu dengan animasi spin/draw, mengisi book koleksi pribadi ala Pokedex, dan memakai tools desain dengan kuota harian. Gaya visual: Neubrutalism yang dipadukan toony 2.5D, dengan latar grid, noise, dan splash cat.

## 2. Tujuan dan Non-Tujuan

**Tujuan**

- Menampilkan identitas dan karya Kazu.Png\_ dengan gaya yang fun dan mudah diingat.
- Memberi alasan pengunjung kembali lewat game kartu koleksi dan tools gratis.
- Memberi admin (Kazu) kontrol penuh atas kartu, user, VIP, dan versi/changelog tanpa coding ulang.
- Berjalan murni di stack gratis/murah: GitHub, Vercel, Supabase.

**Non-Tujuan (rilis awal, versi menyusul)**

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
- Hosting: Vercel, project kazu-verse (kazu-verse.vercel.app), terhubung ke repo. Framework Preset: Other, tanpa build command. Auto-deploy setiap push ke main.
- GitHub Pages dimatikan agar tidak bentrok dengan Vercel.
- Upgrade ke framework (misal Next.js) hanya jika web sudah besar dan dikerjakan dari laptop.
- Domain custom: opsional, bisa ditambah nanti di Vercel.

**Kunci Supabase.** Project URL dan publishable key ditaruh di js/supabase.js. Aman dipakai di browser selama RLS aktif di semua tabel. Secret/service\_role key dilarang ada di repo (repo publik) atau di file frontend mana pun.

**Struktur folder**

```text
KazuVerse/
├─ index.html        Home (hero, info sesi, menu, kabar)
├─ login.html        masuk / daftar
├─ gallery.html      (placeholder)
├─ games.html        draw + book (placeholder)
├─ tools.html        (placeholder)
├─ community.html    kanal sosial
├─ store.html        Store: barang jualan dari admin (v1.1)
├─ portal.html       Portal: situs lain + Donate us (v1.1)
├─ about.html        + changelog + roadmap
├─ settings.html     profil, tampilan, akun
├─ admin.html        (placeholder)
├─ css/
│  └─ style.css      neubrutalism + toony + tema
├─ js/
│  ├─ supabase.js    koneksi Supabase
│  ├─ auth.js        login, profil, avatar, password, ekspor
│  ├─ layout.js      sidebar, topbar, menu titik tiga, footer, tema
│  ├─ art.js         latar splash cat
│  ├─ sfx.js         efek suara UI
│  ├─ clock.js       jam kertas retro
│  ├─ draw.js        (kosong)
│  ├─ book.js        (kosong)
│  ├─ tools.js       (kosong)
│  └─ store.js       daftar barang Store (v1.1)
├─ assets/           logo, favicon, icons/, sfx/, hero video, noise
├─ docs/             PRD, SQL Supabase (v0.4 sampai v1.1)
└─ README.md
```

**Cara kerja dari tablet Android**

- Edit kode: github.dev (tekan titik di halaman repo), Add file → Upload files, atau app Spck Editor / Acode.
- Preview: push ke main, Vercel deploy otomatis, buka kazu-verse.vercel.app.
- Supabase dan Vercel diatur lewat dashboard web (Chrome, Desktop site).
- Navbar dipakai di banyak halaman: dimuat lewat satu file JS agar tidak copy-paste.

## 5. Panduan Desain (Neubrutalism x Toony 2.5D)

- Dasar: border tebal hitam (2,5-3px), sudut membulat, bayangan keras offset tanpa blur, tombol "ditekan" (turun saat diklik). Nuansa toony 2.5D lewat highlight atas dan tepi bawah tebal pada tombol, kartu, dan ikon.
- Warna: latar krem, aksen kuning, pink, biru, mint, lime, ungu. Satu warna aksen per kartu/bagian.
- Latar: grid tipis, tekstur noise ringan, dan splash cat statis. Tanpa blur/glass dan tanpa animasi latar agar ringan.
- Gacha (v1.1): ruang gacha dan panel Draw Pack memakai foil pelangi pastel cerah dengan pola sarang lebah dan kilap glossy (mengacu video referensi). Tanpa efek kaca/kapsul bening di pack.
- Tipografi: Bricolage Grotesque (judul), DM Sans (isi), Space Mono (label).
- Ikon: Flaticon (diberikan pemilik) dipakai sebagai mask sehingga warnanya ikut tema. Tanpa emoji.
- Hero: video live wallpaper dengan teks di atas gradient gelap. Versi mobile memakai video lebih kecil, berhenti saat tidak terlihat atau mode hemat data.
- Navigasi: sidebar desktop dengan tiga mode (penuh, ikon, sembunyi) yang diatur dari menu titik tiga. Topbar menempel saat scroll. Mobile: bottom bar 5 item yang menempel, item lain lewat menu titik tiga. Footer halaman berada di dasar halaman.
- Jam kertas retro (flip clock) menggantung di bawah topbar, bisa dinyalakan/dimatikan, mengikuti waktu perangkat.
- Efek suara UI (pop, tap, bubble) dengan pengaturan hidup/mati dan volume.
- Tema: Default, Light, Dark, memakai design token, tersimpan di perangkat dan akun.
- Aksesibilitas: hormati prefers-reduced-motion, toggle animasi dan suara, area sentuh diperluas pada tombol kecil.
- Mobile-first: font dasar 14px di layar kecil, kartu 2 kolom.

## 6. Struktur Menu dan Fitur

### 6.1 Home

*Status v0.5: sebagian. Ada hero video, info sesi (negara, device, browser, status, akun, baterai), menu kategori, dan Kabar (bisa diperkecil/disembunyikan). Belum: pengumuman dari admin (Kabar masih statis), kartu sorotan pack/kartu, progres koleksi.*

- Hero perkenalan Kazu.Png\_ dan pintasan ke Games, Tools, Gallery.
- Kartu sorotan: pack terbaru, kartu rarity tertinggi yang baru ditambahkan, update versi terakhir.
- Pengumuman dari admin (banner).
- Progres singkat koleksi user yang login.

### 6.2 Gallery (Showcase Kazu.Png\_)

*Status v1.9.3: selesai.*

- Halaman `gallery.html`: grid poster murni tanpa teks. Klik poster membuka lightbox dengan kapsul info (judul, tombol suka, album dan tag berwarna, palet warna yang bisa disalin, ukuran gambar).
- Pencarian (judul, album, tag, deskripsi), filter album, urutan: Pilihan Kazu, Terpopuler, Terbaru, Terlama, A-Z.
- Suka: wajib login, satu akun satu suka per karya, lewat fungsi `gal_toggle_like` (tabel `gallery_likes`, hitungan `gallery_items.like_count`).
- Perlindungan gambar: digambar lewat `<canvas>` (tanpa `<img>`), klik kanan/seret/tekan-lama diblokir, watermark di lightbox, hanya versi tampilan (maks 1800px) dan thumbnail 640px yang disimpan. Batas jujur: tangkapan layar dan DevTools tidak bisa dicegah sepenuhnya.
- Dikelola admin di Admin Dashboard > Gallery (lihat 6.8). Kode bersama di `js/gal-core.js`.

### 6.3 Games

*Status v0.5: belum. Kartu Draw Pack dan Book hanya placeholder.*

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

*Status v0.5: belum. Kartu Remove BG dan Pose Prompt hanya placeholder.*

- Remove BG: hapus latar gambar. Opsi implementasi: di browser (model WebAssembly, gratis, tanpa biaya server) atau API pihak ketiga (berbayar). Keputusan: gratis di browser.
- Pose Prompt Generator: menghasilkan prompt pose untuk referensi gambar. Rekomendasi awal: berbasis template/kombinasi opsi (gratis, cepat); AI bisa ditambah nanti bila siap menanggung biaya.
- Tool lain bisa ditambah admin lewat daftar tools di database (nama, ikon, status, level akses).
- Kuota: Free 3x per hari per tool. VIP batas lebih tinggi 10x per hari per tool (keputusan pemilik). Reset harian pukul 00:00 WIB (Asia/Jakarta). Indikator sisa kuota tampil di setiap tool.
- Kuota dicek dan dicatat di server (tabel penggunaan tools), bukan di browser.

### 6.5 Akun VIP dan Kazu Pack

*Status v0.5: belum. Kolom tier dan vip\_until sudah ada di tabel profiles, alur pengajuan belum.*

- User membeli Kazu Pack lewat jalur yang ditentukan admin (misal DM Instagram).
- Di web, user menekan Ajukan VIP, mengisi catatan/bukti, status menjadi Pending.
- Admin melihat antrean, memilih Setujui atau Tolak, bisa menentukan masa aktif (permanen atau sampai tanggal tertentu).
- Badge VIP tampil di profil. Admin bisa mencabut VIP kapan saja.

### 6.6 About

*Status v0.5: sebagian. About, roadmap, dan changelog (pemilih versi) sudah ada, tetapi isinya masih ditulis di about.html, belum dari database/panel admin. Versi tampil di footer dan Home. Belum: FAQ dan tautan Instagram di About.*

- Tentang Kazu: cerita singkat, skill, tautan Instagram dan kontak.
- Tentang Website: tujuan KazuTools, cara kerja, FAQ, kredit.
- Submenu Changelog / Update Info: daftar versi (v1.0, v1.1, ...) dengan tanggal, ringkasan, dan daftar perubahan (Baru, Diperbaiki, Diubah). Versi dan isinya ditulis admin lewat panel admin. Versi terbaru ditampilkan di footer dan Home.

### 6.7 Settings

*Status v0.5: sebagian. Selesai: foto profil, nickname, pronoun, bio, email baca saja, logout, tema (tersimpan di akun), animasi, sidebar, efek suara dan volume, ganti password, ekspor data. Hapus akun lewat email permintaan. Belum: bahasa, privacy, notifikasi, hapus akun otomatis.*

- Profile: foto profil (upload ke Storage), nickname, bio, pronoun, email (baca saja), logout.
- Theme: Default, Light, Dark. Disimpan di akun dan di perangkat.
- Account: ganti password, hapus akun, ekspor data.
- Preferensi: efek suara, animasi (penuh/dikurangi), bahasa (Indonesia/English).
- Privacy: visibilitas profil dan book.
- Notifikasi: pengumuman dan update versi.

### 6.8 Admin Panel (hanya admin)

*Status v0.6: sebagian. Selesai: tab Kartu (tambah/edit/hapus/nonaktifkan, unggah gambar terkompres, upload banyak sekaligus, filter set/rarity, pencarian), Set, dan Pack (mekanik, kartu per pack, peluang drop 100%), serta audit log. Belum: User, VIP, Gallery, Changelog, Pengumuman, Statistik, Reset kuota.*

- Kartu: tambah/edit/hapus/nonaktifkan kartu (gambar, nama, rarity, seri, nomor, deskripsi, status aktif).
- Pack: atur jenis pack, isi, peluang drop, harga/syarat, jadwal event.
- User: cari user, lihat/ubah profil, role, status VIP, reset kuota, banned/suspend, beri kartu atau tiket draw manual, lihat book mereka.
- Antrean VIP: setujui/tolak.
- Gallery (v1.9.3): grup Gallery di Admin Dashboard (`js/gal-admin.js`): statistik, dropzone, upload banyak dengan form lengkap per karya dan metadata otomatis, edit, ganti gambar, publish/draft, unggulan, urutan, hapus, aksi massal, filter status/album.
- Changelog dan pengumuman: tulis versi baru dan banner.
- Statistik dasar: jumlah user, draw per hari, tools paling dipakai.
- Audit log: catatan aksi admin.
- Store (v1.1): tambah/edit/hapus/nonaktifkan barang jualan (nama, kategori, harga, stok, gambar, tautan beli, urutan).

### 6.9 Community dan Jam (tambahan di luar PRD awal)

- Community: halaman sendiri berisi TikTok, Discord, Instagram, YouTube, dan X. Status v0.5: selesai.
- Jam kertas retro di bawah topbar. Status v0.5: selesai.

### 6.10 Portal (v1.1)

*Status v1.1: selesai.*

- Halaman berisi tombol ke situs Kazu lainnya: Kazu Portfolio (kazualther7.github.io/Kazu-Portfolio), Hollow Night Camp (hollow-night-camp.kazualtr.workers.dev/home), dan Kazu Profiles (linktr.ee/kazu.png\_). Semua dibuka di tab baru.
- Panel Donate us dengan dua tombol: Sociabuzz (sociabuzz.com/kazualther/tribe) dan Saweria (saweria.co/KazuAlther).
- Daftar tautan ditulis di portal.html (array SITES dan DONATE); tidak butuh database. Bisa dipindah ke panel admin bila daftar sering berubah.

### 6.11 Store / Keranjang (v1.1)

*Status v1.1: selesai.*

- Menu Store menampilkan barang yang ditawarkan Kazu: gambar, nama, kategori, deskripsi, harga (Rupiah), sisa stok, dan tombol Beli. Dapat dilihat siapa saja, termasuk tamu. Filter kategori otomatis dari isi barang.
- Admin mengisi barang lewat panel admin, tab Store: nama, kategori, harga (kosong = Tanya harga), stok (kosong = tak terbatas, 0 = Habis), tautan beli (opsional, hanya http/https), deskripsi, gambar, urutan, dan saklar Tampil di Store.
- Tombol Beli membuka tautan beli dari admin. Bila kosong, tombol menjadi Tanya admin dan membuka DM Instagram. Stok 0 menampilkan Habis dan menonaktifkan tombol.
- Tetap sesuai Non-Tujuan: tidak ada pembayaran otomatis di situs; transaksi dikonfirmasi langsung dengan admin.
- Data di tabel store_items (RLS: semua orang baca yang aktif, hanya admin menulis). Gambar disimpan di bucket cards.

### 6.12 Search All dan ID Card (v1.6)

*Status v1.6: selesai. Halaman `search.html`, `js/search.js`, `js/idcard.js`. SQL: `docs/supabase_v1.6.sql`.*

- Menu Search All (ikon kaca pembesar) di sidebar, bottom bar, dan menu titik tiga. Tekan `/` untuk langsung mengetik.
- Dua sumber hasil: (1) indeks menu, tools, panduan, dan tautan komunitas di browser (tanpa server, toleran huruf besar dan aksen); (2) pengguna lewat fungsi `kv_search_users` (nickname mengandung kata kunci, atau kode ID `KV-XXXXXXXX`). Pencarian pengguna hanya untuk akun yang login. Email tidak pernah dicari atau ditampilkan.
- Filter hasil: Semua, Menu, Pengguna. Kueri 2 sampai 30 karakter, jeda ketik 280 ms, hasil pengguna maksimal 12. `?q=` di URL mengisi kolom pencarian.
- ID Card (modal): nickname, foto, tier, pronoun, status online (lampu hijau atau waktu terakhir online), bio, nomor ID, tanggal bergabung, statistik koleksi (jumlah, persen, per rarity, per set), dan Binder hanya baca (6 kartu per halaman, ketuk kartu untuk memperbesar). Dapat dibuka dari hasil pencarian, daftar online, dan tombol Lihat ID Card-ku di Settings.
- Privasi (Settings > Profil > Privasi): Tampilkan status online, Binder bisa dilihat orang lain. Bila binder disembunyikan, ID Card hanya menampilkan identitas dasar. Pemilik dan admin selalu bisa melihat binder miliknya.
- Nomor ID = `KV-` + 8 karakter hex dari hash id akun (tidak dapat dipakai membalik id).

### 6.13 Status Online (v1.6)

*Status v1.6: selesai. `js/online.js`; tabel `presence`.*

- Tombol di topbar: lampu hijau berdenyut + jumlah pengguna online (abu-abu bila 0). Tamu melihat angkanya; daftar nama hanya untuk akun login.
- Panel daftar: 5 pengguna per halaman, tombol sebelumnya dan berikutnya, label jumlah yang menyembunyikan status. Daftar yang sama tampil di bawah hasil Search All.
- Cara kerja: browser mengirim detak `kv_heartbeat` tiap 45 detik hanya saat tab terlihat dan akun login; server menyimpan `last_seen` (penulisan paling cepat sekali per 20 detik). Online = detak terakhir kurang dari 90 detik. Pengguna yang menyembunyikan status tetap terhitung di angka tetapi tidak muncul namanya.
- Dibatasi seperlunya: tidak memakai Realtime/websocket, hanya polling ringan, sehingga hemat kuota Supabase gratis.

## 7. Sistem Kartu

- Rarity final: Common {C}, Uncommon {U}, Rare {R}, Super Rare {SR}, Ultra Rare {UR}, Legendary {LGND}, Mythical {MYTH}. Setiap rarity punya warna di panel admin; frame dan efek reveal dikerjakan di v0.7. Drop table awal (persen, bisa diubah per pack): C 50, U 25, R 12, SR 7, UR 3.5, LGND 2, MYTH 0.5.
- Kartu duplikat tetap menjadi kartunya sendiri dan bertumpuk (jumlah x2, x3, dst). Di Book ditampilkan sebagai "3x Card".
- Seri/Set: kartu dikelompokkan, progres dihitung per set.
- Variasi: kartu bisa punya varian foil/alternate art (opsional v1.x).
- Sumber kesempatan draw: 2 draw gratis per hari (isi ulang tiap 12 jam), hadiah daily login 7 hari, tiket dari event/admin, bonus VIP.
- Daily login 7 hari: hari 1 sampai 6 mendapat 1 draw, hari ke-7 mendapat 2 draw, lalu siklus mengulang. Tampilan berupa papan kalender bergaya toony dengan stempel per hari dan hari ke-7 sebagai hadiah besar. Aturan streak putus (misal reset ke hari 1 jika absen sehari) perlu dikonfirmasi.
- Pity system (opsional): setelah N draw tanpa rarity tinggi, peluang naik.

## 8. Model Data (Supabase / Postgres)

| Tabel | Isi utama |
| --- | --- |
| profiles | id (= auth user), nickname, bio, pronoun, avatar\_url, role (user/admin), tier (free/vip), vip\_until, theme, show\_online, show\_binder (v1.6), created\_at |
| cards | id, number, name, rarity (C/U/R/SR/UR/LGND/MYTH), set\_id, image\_url, description, is\_active |
| user\_draw\_state (baru) | user\_id, free\_draws, last\_refill\_at, login\_streak, last\_login\_claim |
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
| presence (v1.6) | user\_id, last\_seen. Tertutup dari browser, hanya lewat fungsi `kv_heartbeat`, `kv_online_count`, `kv_online_list` |
| kv\_rate (v1.6) | user\_id, k, at. Pembatas laju internal untuk fungsi pencarian, ID Card, binder |
| store\_items (v1.1) | id, name, description, category, price, stock, image\_url, buy\_url, sort\_order, is\_active, created\_at |

*Status v0.6: tabel profiles, sets, cards, packs, audit\_log dan bucket avatars + cards sudah dibuat (RLS: semua orang membaca data aktif, hanya admin menulis). Lihat docs/supabase\_v0.4.sql sampai v0.6.sql. Sisanya (user\_cards, draw\_history, user\_draw\_state, tools, tool\_usage, vip\_requests, changelog, announcements, gallery\_items) belum. Catatan lama: baru tabel profiles (RLS, trigger pelindung role/tier, trigger profil otomatis) dan bucket avatars yang dibuat, lewat docs/supabase\_v0.4.sql dan docs/supabase\_v0.5.sql. Tabel lain belum.*

**Aturan keamanan (RLS)**

- profiles: user baca/ubah miliknya sendiri; admin akses semua. Role dan tier tidak boleh diubah user sendiri.
- user\_cards, draw\_history, tool\_usage: user hanya baca miliknya; penulisan hanya lewat fungsi server (RPC/Edge Function), bukan insert langsung dari browser.
- cards, sets, packs, tools, changelog, gallery\_items, store\_items: semua orang baca yang aktif; hanya admin yang menulis.
- Profil orang lain (v1.6): browser tidak membaca tabel profiles milik orang lain. Semua lewat fungsi security definer (`kv_search_users`, `kv_profile_card`, `kv_user_binder`, `kv_online_list`) yang hanya mengembalikan kolom publik, wajib login, dan dibatasi laju (`kv_rl`). `presence` dan `kv_rate` memakai RLS tanpa policy dan hak akses dicabut.
- Storage: bucket avatar (user menulis miliknya), bucket kartu/galeri (hanya admin menulis, publik membaca).

## 9. Saran Tambahan (agar lebih enak dipakai)

**Prioritas tinggi (disarankan masuk rilis awal, versi menyusul)**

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

| Versi | Isi | Status |
| --- | --- | --- |
| v0.1 Fondasi | Struktur HTML/CSS/JS, deploy Vercel, koneksi Supabase, style, layout dan navigasi | Selesai |
| v0.2 Tampilan | Hero video, ikon Flaticon, logo/favicon, font baru, SFX, About dan footer | Selesai |
| v0.3 Akun dan redesain | Login/daftar, profil dan Settings, menu titik tiga, info sesi, gaya toony, changelog pemilih versi | Selesai |
| v0.4 Perbaikan dan Community | Perbaikan profil dan SQL, Kabar tirai, header bagian dengan kapsul, ikon Draw Pack dan Book | Selesai |
| v0.5 Jam dan Community | Jam kertas retro, halaman Community, foto profil di topbar, perbaikan izin database | Selesai |
| v0.6 Kartu dan Admin | Panel admin (kartu, set, pack), upload gambar, RLS tabel baru, login Google | Selesai |
| v0.7 Draw | Pack pertama, animasi reveal, logika drop di server, 2 draw gratis/hari, daily login 7 hari, kartu duplikat bertumpuk, auto crop + baca gambar kartu, mekanik Campuran, admin khusus pemilik | Selesai. Jalankan docs/supabase_v0.7.sql |
| v0.8 Book | Binder per akun, siluet, inspect 3D, sort/filter | Selesai |
| v0.9 Gacha Baru | Pack melingkar 3D, sobekan glow, kartu keluar, Draw max, token admin | Selesai |
| v1.0 Draw Pack dan Binder | Draw Pack lebih ringan dan mulus, gloss bergerak, panel dan kapsul, kartu isi penuh (cover), binder 6 kartu per halaman, inspect dari binder, desain belakang kartu per set | Selesai. Jalankan docs/supabase_v1.0.sql |
| v1.1 Gacha Pelangi, Portal dan Store | Foil pelangi cerah + sarang lebah di gacha, satu pack penuh di panel depan, tanpa efek kaca, Book compact di HP, menu Portal (situs lain + Donate us), menu Store dengan barang dari panel admin | Selesai. Jalankan docs/supabase_v1.1.sql |
| v1.2 sampai v1.5 | Donate us dan menu tiga garis, diskon Store, kode diskon, tier akun (Member, Premium, Legend), notifikasi, submenu sidebar, menu Information dan Pricing | Selesai. SQL v1.2 sampai v1.4 |
| v1.6 Search All, ID Card dan Online | Menu Search All (menu + pengguna), ID Card dengan binder, status Online lampu hijau + daftar per halaman, privasi, penguatan keamanan, ikon bantuan, tab beranda berikon | Selesai (saat ini). Jalankan docs/supabase_v1.6.sql |
| v? Tools dan VIP | Remove BG, Pose Prompt, kuota Free/VIP, alur VIP | Belum (nomor versi menyusul) |
| v? Rilis | Gallery, changelog/pengumuman dari admin, SEO, mobile QA, pengumuman di Instagram | Belum (nomor versi menyusul) |

*Catatan: penomoran direvisi dari Draft 1 mengikuti urutan rilis sebenarnya.*

## 12. Checklist Setup Awal

1. GitHub (KazuVerse): buat struktur folder bagian 4. index.html lama jadi Home, PRD pindah ke docs/. Matikan GitHub Pages (Settings → Pages).
2. Vercel (project kazu-verse): Settings → Git, connect KazuPng/KazuVerse branch main. Framework Preset Other, build command dan output directory dikosongkan. Tidak perlu environment variable. Deploy.
3. Supabase: Authentication → URL Configuration, Site URL https://kazu-verse.vercel.app, Redirect URLs tambah https://kazu-verse.vercel.app/\*\* dan http://localhost:3000/\*\*. Aktifkan provider Email.
4. Supabase: buat tabel profiles (bagian 8), RLS ON, bucket Storage avatars dan cards.
5. Daftar akun juliandoniel777@gmail.com lewat web, lalu ubah role menjadi admin lewat SQL editor Supabase.
6. Isi js/supabase.js dengan Project URL dan publishable key, push, tes login di kazu-verse.vercel.app.

*Status v0.5: langkah 1 sampai 6 sudah berjalan (deploy Vercel, Supabase terhubung, akun admin aktif). Tabel profiles dan bucket avatars dibuat lewat docs/supabase\_v0.4.sql dan docs/supabase\_v0.5.sql. Bucket kartu/galeri belum.*

## 13. Keputusan Pemilik (dijawab 29 November 2026)

1. Draw: 2 draw gratis per hari, isi ulang tiap 12 jam. Daily login 7 hari: hari 1 sampai 6 mendapat 1 draw, hari ke-7 mendapat 2 draw. Tidak ada koin dari duplikat; duplikat bertumpuk sebagai kartu yang sama (x2, x3, dst, tampil di Book).
2. Batas harian tools VIP: 10x per hari per tool (Free tetap 3x).
3. Rarity: Common {C}, Uncommon {U}, Rare {R}, Super Rare {SR}, Ultra Rare {UR}, Legendary {LGND}, Mythical {MYTH}. Jumlah dan jenis mekanik pack (swipe, spin, tap, hold) diatur dari panel admin; breakdown animasi dari video referensi dikerjakan di v0.7.
4. Jumlah kartu awal: pemilik mengunggah sendiri lewat panel admin.
5. Remove BG: gratis, berjalan di browser. Pose Prompt: memakai AI gratis (penyedia dan batas pemakaian ditentukan saat Tools dikerjakan, kunci API disimpan di server, bukan di browser).
6. Semua kartu adalah desain asli pemilik, tidak ada isu hak cipta.
7. Login Google: dipakai, ditambahkan di v0.6 (perlu konfigurasi provider Google di Supabase).
8. Bahasa: Indonesia dulu.
9. Domain: memakai domain bawaan Vercel (kazu-verse.vercel.app).

*Perlu dikonfirmasi: (a) "12 jam riset" ditafsirkan sebagai isi ulang tiap 12 jam sehingga total 2 draw per hari, (b) aturan streak daily login jika absen.*

## 14. Status Implementasi dan Sisa Pekerjaan (per v0.6)

**Sudah selesai**

- Fondasi: struktur, deploy Vercel, koneksi Supabase, layout, navigasi, tema Default/Light/Dark.
- Akun: daftar, masuk (email dan Google), lupa password (kirim email), profil lengkap dengan foto, ganti password, ekspor data, role admin di database.
- Admin v0.6: kartu, set, pack, unggah gambar, upload banyak, audit log, tabel baru dengan RLS.
- Tampilan: hero video, info sesi, ikon Flaticon, SFX, jam kertas retro, halaman Community, footer, About, changelog.

**Belum selesai (urut prioritas)**

1. Konfirmasi dua catatan di bagian 13 (isi ulang 12 jam, aturan streak).
2. Tabel data sisa: user\_cards, user\_draw\_state, draw\_history, tools, tool\_usage, vip\_requests, changelog, announcements, gallery\_items, beserta RLS dan bucket galeri.
3. Admin sisa: user, VIP, gallery, changelog, pengumuman, statistik, tampilan audit log.
4. Games: Draw Pack (animasi dari video referensi, drop di server lewat RPC) dan Book (binder, inspect 3D, sort/filter, privasi).
5. Tools: Remove BG, Pose Prompt, kuota harian di server, alur VIP.
6. Gallery: unggah dan tampil karya, tag, tautan Instagram.
7. Home dinamis: pengumuman admin, kartu sorotan, progres koleksi. Changelog dari database.
8. Akun lanjutan: halaman set password setelah tautan reset, hapus akun otomatis (butuh Edge Function), onboarding, privacy, bahasa, notifikasi.
9. Fitur saran prioritas tinggi: daily reward dan streak, share kartu, halaman 404 dan loading bergaya maskot, mode maintenance.
10. Teknis dan rilis: rate limiting, SEO dan Open Graph, optimasi gambar, backup, monitoring, halaman Terms dan Privacy, mobile QA, PWA (opsional).
11. Rapikan: file js/draw.js, book.js, tools.js masih kosong, FAQ dan tautan Instagram di About.

## 15. Catatan v0.7

- SQL: docs/supabase_v0.7.sql (is_admin hanya email pemilik, mekanik mix, tabel user_draw_state/user_cards/draw_history, RPC get_draw_state, claim_daily_login, open_pack).
- Asumsi yang dipakai (konfirmasi bila perlu): isi ulang 1 draw tiap 12 jam maksimal 2; streak login putus bila absen sehari penuh (kembali hari 1, hari WIB); 1 buka pack = 1 draw berapa pun jumlah kartunya.
- Auto baca gambar kartu memakai OCR di browser (Tesseract.js via CDN): nama dari kiri atas, nomor "001/005", rarity, dan teks kanan atas menjadi deskripsi "Card Type: ...". Hasil selalu bisa diedit sebelum simpan.

## 16. Catatan v0.8

- SQL: docs/supabase_v0.8.sql (kolom packs.wrapper_url). Jalankan setelah supabase_v0.7.sql.
- Tombol token di topbar (js/tokens.js) menjadi satu-satunya sumber tampilan sisa draw dan login harian (RPC get_draw_state).
- Book/Binder per akun (book.html), siluet kartu yang belum dimiliki, inspect 3D, sort dan filter.
- Buka pack: carousel 3D, bungkus pack dengan desain unggahan admin, mekanik Swipe, Spin Reel, Tap Rush, Hold Charge, Campuran.
- URL bersih lewat vercel.json: tanpa .html, beranda di /home. Header keamanan (CSP, X-Frame-Options, dll) diatur di berkas yang sama. Tambahkan https://DOMAIN/home ke Supabase Authentication > URL Configuration > Redirect URLs.

## 17. Catatan v0.9

- Gacha: pilih pack, Draw 1x atau Draw max (maks 10 pack), pack bounce, ruang glossy metalik, ring pack 3D (putar + inspect), sobek lewat garis glow, bungkus jatuh, kartu keluar (ketuk / geser atas = berikutnya, geser kiri-kanan = lihat belakang). Latar berganti warna per rarity.
- Kartu ditampilkan pas 1050x1610 tanpa bingkai. Mekanik per pack (swipe/spin/tap/hold) tidak lagi dipakai; semua pack memakai alur yang sama.
- Admin: draw tak terbatas dan tambah token. SQL: docs/supabase_v0.9.sql (open_packs, admin_grant_draws).
- Beranda di / (rewrite /home ke index.html menyebabkan 404 di Vercel dengan cleanUrls).

## 18. Catatan v1.0

- Gambar kartu dan desain belakang tampil isi penuh (CSS cover), tidak gepeng. Upload baru (prepareCardImage) dipotong di tengah ke rasio 1050x1610, tanpa ruang kosong.
- Draw Pack: dibuat ringan (tanpa blend dan animasi latar penuh layar, glow lewat lapisan opacity), gloss pack dan kartu bergerak mengikuti putaran, animasi masuk ring mengembang, bug bentuk hitam di tengah ring diperbaiki (class .ring bentrok dengan ring token, kini .gring), tampilan awal berpanel, teks dan info dalam kapsul, kartu tepat di tengah.
- Binder: maksimal 6 kartu per halaman. Inspect tetap di atas binder (kartu dicabut dari kantong dan kembali saat ditutup).
- Set: kolom sets.back_url untuk desain belakang kartu, diatur di admin (Edit set). SQL: docs/supabase_v1.0.sql. Dipakai saat reveal Draw dan inspect Book. Tanpa desain = belakang logam bawaan.
- Nomor versi Tools dan VIP serta Rilis di roadmap ditunda (v?).

## 19. Catatan v1.1

- Gacha: ruang gacha dan panel Draw Pack berganti dari gelap ke foil pelangi pastel cerah dengan pola sarang lebah (SVG data-URI, tanpa gambar tambahan) dan kilap glossy bergerak, mengacu video referensi. Lapisan latar digerakkan lewat transform agar tetap ringan; animasi mati saat mode animasi dikurangi.
- Efek kaca dihapus: kapsul bening di carousel pilih pack dan lapisan kaca di pack melingkar. Tampilan depan kini satu pack besar penuh di panel (lebar maksimal 19rem, 66% lebar layar di HP) dengan pack tetangga mengintip di sisi.
- Book: binder dibatasi lebar 680px dan di HP memakai 3 kolom x 2 baris (6 kartu per halaman) dengan tag, binder, filter, dan kartu statistik diperkecil sehingga tidak memanjang.
- Navigasi: menu Store (ikon keranjang) dan Portal (ikon portal) ditambahkan di sidebar, bottom bar, menu titik tiga, footer, dan kartu menu Beranda. Ikon baru: assets/icons/cart.png, portal.png, heart.png.
- Portal: portal.html (statis). Store: store.html + js/store.js + tab Store di admin; SQL docs/supabase_v1.1.sql membuat tabel store_items beserta RLS (memakai fungsi public.is_admin() dari v0.7).
- Asumsi (konfirmasi bila perlu): harga dalam Rupiah bilangan bulat; tidak ada keranjang checkout multi-barang, hanya daftar barang dengan tombol Beli per barang; kategori Store bebas diketik admin.

## 20. Catatan v1.6

- Fitur: Search All, ID Card, Online (bagian 6.12 dan 6.13). Ikon baru: `assets/icons/help.png` (Information > Bantuan, About > Kontak), `assets/icons/search.png` (Search All). Tab kategori beranda memakai ikon menu, painting, game-controller, tool.
- Keamanan (ringkasan, daftar lengkap di bawah):
  - SQL injection: input pencarian tidak pernah disambung ke string SQL. Fungsi memakai parameter terikat, karakter `%`, `_`, `\` di-escape untuk LIKE, panjang 2 sampai 30, hasil maksimal 12.
  - Enumerasi dan scraping: semua fungsi wajib login, dibatasi laju per akun (pencarian 30 per menit, ID Card dan binder 60 per menit), tabel tidak bisa dibaca langsung, tidak ada pencarian lewat email, id dikirim sebagai UUID tervalidasi.
  - XSS: setiap teks dari pengguna lain lewat `KV.esc`; URL foto dan gambar lewat `KV.safeUrl` (hanya https, host proyek, bucket avatars atau cards, karakter berbahaya di-encode); `layout.js` kini juga meng-escape nickname dan email milik sendiri. Di database, nickname, bio, pronoun dibatasi panjang dan tanpa `<` `>`, avatar_url harus cocok pola bucket avatars (constraint `NOT VALID`: baris lama tidak diperiksa, baris baru wajib lolos).
  - Kebocoran data: email, role, vip_until tidak pernah dikembalikan; tier dihitung di server; binder dan status online mengikuti pilihan privasi pemilik.
  - Online: tabel presence tertutup dari browser, penulisan dibatasi sekali per 20 detik, pengguna hanya bisa menulis detak untuk dirinya sendiri (`auth.uid()`).
  - Header: `/search` memakai `noindex` dan `no-store`. CSP tidak berubah (tidak ada sumber baru).
- Batasan yang diketahui: presence memakai polling 45 detik sehingga status offline baru terdeteksi dalam sampai 90 detik setelah tab ditutup. Nama pengguna belum unik; pembeda adalah nomor ID. Tidak ada fitur blokir atau laporan pengguna (rencana).
- Asumsi (konfirmasi bila perlu): pengguna yang login boleh mencari dan melihat ID Card semua pengguna dengan nickname terisi; pengguna tanpa nickname tidak muncul di pencarian. Admin selalu bisa melihat binder semua akun. Tamu hanya melihat jumlah online.
- Migrasi: jalankan `docs/supabase_v1.6.sql` sekali. Sebelum itu, fitur v1.6 menampilkan pesan "Jalankan docs/supabase_v1.6.sql di Supabase." dan bagian lain situs tetap normal.

## Update v1.7: Admin Dashboard
- `admin.html` + `js/admin.js`: grup menu Ringkasan, Pengguna & Tier, Game Kartu (Kartu, Set, Pack), Store (Barang, Kode Diskon), Log Aktivitas.
- Tier berjangka: `profiles.tier_until`, tabel `tier_grants` (riwayat), fungsi `admin_grant_tier`. Habis masa: `_kv_expire` mengembalikan ke Member dan membuat notifikasi (`kv_notices`: tier_start, tier_end, tier_revoked) dengan tawaran berlangganan lagi. Klien juga menganggap tier habis lewat `KV.tierOf`.
- Statistik: tabel `usage_events` diisi `KV.track(fitur)` (`kv_track`, dibatasi laju); dibaca admin lewat `admin_stats`, `admin_users`, `admin_user_detail`. Semua tabel baru tertutup dari browser (RLS tanpa policy), fungsi admin memeriksa `is_admin()`.
- SQL: `docs/supabase_v1.7.sql`.

## Update v1.8: Admin Pro, Online Live, Skeleton
- Admin: filter tier, urutan, cari; Cabut tier (balik ke Member + notifikasi); Perpanjang cepat; ekspor CSV pengguna dan log; Ringkasan auto-refresh 30 dtk + kartu online live; Log berfilter kategori dan rentang waktu.
- Online: Supabase Presence (live tanpa jeda), cadangan polling. Panel ringkas di HP.
- Popup langganan didesain ulang; Changelog v1.7 diperbaiki (kunci `Perbaikan`); kapsul tier Legend dibersihkan; skeleton loading.

## Update v1.9: Teman, Notifikasi Pro, Loading Global
- Online User: tombol melayang kanan bawah, tab Semua dan Teman Anda. Add Friend wajib login; permintaan, terima, tolak, batal, hapus. Status online teman hanya bila tidak disembunyikan.
- Notifikasi: hasil Draw (satu notifikasi per sesi), klaim login, teman, broadcast admin; tab Belum dibaca.
- Admin > Broadcast: jenis, judul, isi, tautan relatif, masa berlaku, popup; riwayat dan hapus.
- Loader global: bar progres fetch, shimmer gambar, KV.skel.
- SQL: `docs/supabase_v1.9.sql`.

## Update v1.9.1: Skeleton Pro, Perbaikan Panel, Jam Langganan
- Jam berakhir langganan: Otomatis (sama dengan jam aktivasi) atau Atur manual; tampil di pratinjau, daftar pengguna, notifikasi, panel Draw, Settings (`KV.fdt`, `KV.tierLeft`).
- Pengingat langganan hampir habis bertahap (3 hari, 1 hari, 1 jam) di Notifikasi.
- Skeleton loading netral berkilau (`KV.skel`, `.pgsk`); `KV.inside(e, selector)` memperbaiki panel yang menutup sendiri.
- Tanpa SQL baru.

## Update v1.9.2: Gallery, Skeleton Layout Asli, Perbaikan Login
- Gallery: tabel `gallery_items`, bucket publik `gallery`, fungsi `kv_gal_admin`; grid, cari, album, lightbox, gambar via canvas; Mode Admin (CRUD, upload banyak, metadata otomatis, aksi massal).
- Skeleton memakai layout asli halaman (`js/layout.js`, `html.kv-ld`). Dropdown sidebar kembali ke bawaan otomatis.
- Perbaikan login: `signOut` memakai `scope: "local"` (sebelumnya global, mencabut sesi semua perangkat); tab lain ikut sinkron.
- SQL: `docs/supabase_v1.9.2.sql`.

## Update v1.9.3: Gallery Pro, Suka, Langganan Permanen
- Langganan Permanen: pilihan Permanen di Admin > Pengguna & Tier > Atur akun. Disimpan sebagai `tier_until` = `2999-12-31T23:59:00Z` (`KV.PERM_ISO`, dikenali `KV.isPerm`), jadi tanpa SQL baru dan tanpa perubahan fungsi `admin_grant_tier`. Tampil sebagai "Permanen" di daftar, notifikasi, Settings, dan panel Draw. Perpanjang cepat disembunyikan; Cabut tier tetap ada untuk menghentikannya.
- Gallery: Mode Admin dipindah ke Admin Dashboard > Gallery (`js/gal-admin.js`). Grid publik poster murni; lightbox kapsul baru; tombol suka dan urutan Terpopuler.
- Form upload kini form lengkap per karya (judul, deskripsi, teks alternatif, album, tag, status, unggulan) dengan pratinjau dan progres. Dialog tambah/edit/hapus didesain ulang. Ikon hapus baru `assets/icons/trash.png` (kelas `.i-trash`, warna lewat CSS).
- Perbaikan: tumpang tindih UI Mode Admin lama, pita putih lightbox, tombol form edit terpotong.
- SQL: `docs/supabase_v1.9.3.sql` (kolom `gallery_items.like_count`, tabel `gallery_likes` dengan RLS baca-milik-sendiri, fungsi `gal_toggle_like`). Jalankan setelah v1.9.2.

## Update v1.9.4: Panel Anti-Tabrak, Legend Hologram, Tombol Suka Kristal
- `js/layout.js`: listener klik (fase capture) pada tombol panel (#tb-menu, #tk-btn, #nt-btn, #on-btn). Setelah panel baru terbuka, panel lain yang persegi-nya beririsan (getBoundingClientRect) ditutup; yang tidak beririsan dibiarkan.
- Kartu menu: label Segera/Main menjadi BUKA (`index.html`, `games.html`, `tools.html`).
- Lightbox Gallery: latar blur (`backdrop-filter`), tanpa gradien hitam-ungu.
- Tier Legend (`.tier.t-legend`, `.pr-card.top`): hologram dengan tekstur potongan berlian (dua repeating-linear-gradient), foil pelangi beranimasi, kilau bergerak (`::before`), kilap kristal berkedip (`::after`); animasi dimatikan pada mode gerak berkurang.
- Ikon baru `assets/icons/close.png` (`.i-close`, `.xx`) dan `like.png` (`.i-like`). Tombol suka `.gl-like`: kristal berfacet + foil berputar pada ikon dan angka.
- Perbaikan `KV.updateProfile`: UPDATE langsung (upsert hanya bila baris belum ada) sehingga toggle privasi online/binder tersimpan.
- Tanpa SQL baru.

## Update v1.9.5: Remove BG, Tekstur Tier Baru
- Tools > Remove BG aktif (`remove-bg.html`, `js/removebg.js`). Mesin: `@imgly/background-removal@1.5.5` (model ISNet, open source) dimuat dari jsDelivr dan `staticimgly.com`, berjalan di browser (WebAssembly). Pilihan kualitas: Cepat (isnet_quint8), Seimbang (isnet_fp16, bawaan), Terbaik (isnet). Model diunduh sekali lalu di-cache browser.
- Aturan akses: login (Member ke atas) tanpa batas dan Unduh HD (resolusi asli, maks 4096 px). Tamu: 3 proses per hari (penghitung di `localStorage` kv-rbg, jadi bisa dilewati pengguna yang paham; penegakan sisi server butuh RPC khusus) dan unduhan Standar maks 720 px.
- Fitur: drag and drop, pilih berkas, tempel Ctrl+V; latar transparan, warna preset, warna sendiri, blur latar asli; Haluskan tepi dan Geser tepi; Pangkas ke objek; pembanding asli vs hasil; ekspor PNG, WebP, JPG.
- `vercel.json` CSP: `staticimgly.com` ditambahkan ke `script-src` dan `connect-src`.
- Tier: Legend memakai ubin kristal acak (`assets/tex-crystal-a.png`, `tex-crystal-b.png`) yang bergeser tepat satu ubin per siklus, foil pelangi lewat `hue-rotate` (loop mulus), kilau menyapu. Premium memakai emas berkarat (`assets/tex-gold.png`, gradien logam `alternate`). `KV.tierTag` memberi tiap tag offset dan fase acak (`--ox`, `--oy`, `--dl`).
- Lightbox Gallery: panah memakai ikon arrow; jarak ke poster mengikuti lebar poster (`--iw`).
- Tanpa SQL baru.

## Update v1.9.6: Remove BG Gratis untuk Semua
- Aturan akses diubah: Remove BG gratis untuk semua pengunjung, tanpa batas harian, tanpa akun, Unduh HD (maks 4096 px) untuk semua. Penghitung kuota tamu (`kv-rbg`) dihapus.
- Mesin: Transformers.js (`@huggingface/transformers@3` dari jsDelivr). Mode Cepat = `Xenova/modnet` (Apache-2.0); Seimbang = `onnx-community/BiRefNet_lite` dtype q8; Presisi = BiRefNet lite fp16 (WebGPU dengan `shader-f16`) atau fp32. WebGPU dipakai otomatis bila tersedia, jatuh ke WebAssembly bila gagal. Model dan prosesor di-cache selama sesi.
- Model diunduh dari Hugging Face lalu di-cache browser (tidak ada berkas model di repo agar ukuran repo tetap kecil).
- Mesin ISNet (`@imgly/background-removal`) dihapus. CSP `vercel.json`: `esm.sh` dan `staticimgly.com` dicabut; `huggingface.co`, `*.huggingface.co`, `*.hf.co` tetap; `unsafe-eval` hanya untuk `/remove-bg`.
- Tanpa SQL baru.
