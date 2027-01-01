// search.js v1.6: Search All. Dua sumber: (1) indeks menu/tools/panduan di browser, (2) pengguna lewat RPC kv_search_users (butuh login).
// Keamanan: kueri dibatasi 30 karakter dan tidak pernah disambung ke SQL (parameter terikat di server, wildcard di-escape, hasil maks 12,
// dibatasi laju). Semua teks hasil di-escape lewat KV.esc; ?q= hanya diisikan ke value input, tidak pernah ke innerHTML.
(function () {
  const $ = (i) => document.getElementById(i), esc = (t) => KV.esc(t);
  // [judul, deskripsi, tautan, ikon, kata kunci, warna]
  const IDX = [
    ["Home", "Beranda KazuVerse", "/", "home", "beranda utama", "pink"],
    ["Gallery", "Etalase karya desain Kazu", "gallery", "gallery", "galeri karya desain etalase gambar", "pink"],
    ["Games", "Game kartu koleksi", "games", "games", "game permainan kartu", "accent"],
    ["Draw Pack", "Buka pack, kumpulkan kartu", "games#draw", "cards", "draw gacha pack buka kartu koin token", "accent"],
    ["Book", "Binder koleksi kartumu", "book", "book", "binder koleksi album kartu", "violet"],
    ["Tools", "Mini-tools desain", "tools", "tools", "alat tool", "blue"],
    ["Remove BG", "Hapus background gambar, gratis di browser", "remove-bg", "tools", "remove background hapus latar bg", "blue"],
    ["Pose Prompt", "Generator prompt pose (segera)", "tools", "tools", "pose prompt generator ai", "mint"],
    ["Store", "Keranjang barang dari Kazu", "store", "cart", "toko belanja barang keranjang checkout diskon kode", "mint"],
    ["Tierlist", "Paket tier dan harga", "tierlist", "dollar", "harga paket langganan bayar", "accent"],
    ["Member", "Paket Member (gratis)", "tierlist#member", "dollar", "member gratis free", "accent"],
    ["Premium", "Paket Premium 25K per bulan", "tierlist#premium", "dollar", "premium langganan 25k", "accent"],
    ["Legend", "Paket Legend 40K per bulan", "tierlist#legend", "dollar", "legend langganan 40k", "accent"],
    ["Portal", "Situs Kazu lainnya dan donasi", "portal", "portal", "situs lain link", "violet"],
    ["Donate us", "Dukung KazuVerse", "portal#donate", "heart", "donasi dukung donate saweria", "pink"],
    ["Community", "Kanal komunitas", "community", "compass", "komunitas sosial media", "lime"],
    ["Discord", "Gabung server Discord", "https://discord.gg/WdCn2dzGGP", "discord", "discord server komunitas", "violet", 1],
    ["TikTok", "@kazualther", "https://www.tiktok.com/@kazualther", "tiktok", "tiktok video", "pink", 1],
    ["Instagram", "@kazu.png_", "https://www.instagram.com/kazu.png_", "instagram", "instagram ig", "accent", 1],
    ["YouTube", "@KazuAlther", "https://www.youtube.com/@KazuAlther", "youtube", "youtube video", "blue", 1],
    ["X / Twitter", "@KazuAltr", "https://x.com/KazuAltr", "x", "twitter x", "lime", 1],
    ["Information", "Informasi tentang KazuVerse", "information", "book", "informasi panduan info", "pink"],
    ["Tentang situs", "Apa itu KazuVerse", "information#tentang", "about", "tentang situs website", "pink"],
    ["Fitur", "Fitur utama KazuVerse", "information#fitur", "cards", "fitur fungsi", "accent"],
    ["Tier Info", "Penjelasan Member, Premium, Legend", "information#tier", "user", "tier tingkat akun benefit", "violet"],
    ["Cara main", "Cara bermain dan klaim koin", "information#main", "games", "cara main login harian koin gratis", "blue"],
    ["Store dan pesanan", "Cara memesan barang", "information#store", "cart", "pesanan order beli checkout", "mint"],
    ["FAQ", "Pertanyaan umum", "information#faq", "help", "faq tanya jawab pertanyaan", "lime"],
    ["Bantuan", "Butuh bantuan? Hubungi kami", "information#bantuan", "help", "bantuan help support masalah email", "pink"],
    ["About", "Tentang KazuVerse", "about", "about", "tentang kazu", "pink"],
    ["Roadmap", "Rencana pengembangan", "about#roadmap", "compass", "roadmap rencana", "blue"],
    ["Changelog", "Riwayat versi dan update", "about#changelog", "book", "changelog update versi riwayat", "lime"],
    ["Kontak", "Kolaborasi, komisi, masukan", "about#kontak", "help", "kontak email kolaborasi komisi", "mint"],
    ["Syarat Layanan", "Aturan penggunaan", "terms", "about", "syarat terms aturan legal", "violet"],
    ["Kebijakan Privasi", "Data dan privasimu", "privacy", "about", "privasi privacy data legal", "violet"],
    ["Settings", "Profil dan preferensi", "settings", "settings", "pengaturan profil tema akun password", "mint"],
    ["Profil", "Foto, nickname, bio, privasi", "settings#profil", "user", "profil foto nickname bio pronoun privasi online binder", "mint"],
    ["Tampilan", "Tema, animasi, sidebar, suara", "settings#tampilan", "settings", "tema dark light animasi sidebar suara notifikasi", "mint"],
    ["Masuk / Daftar", "Login atau buat akun", "login", "user", "login masuk daftar akun google", "blue"],
  ];
  const norm = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const hl = (text, q) => { // sorot kata cocok; teks di-escape per potongan
    const nt = norm(text), nq = norm(q), i = q && nt.length === text.length && nq.length === q.length ? nt.indexOf(nq) : -1;
    return i < 0 ? esc(text) : esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
  };
  const score = (e, q) => {
    const t = norm(e[0]), d = norm(e[1]), k = norm(e[4]); let s = 0;
    if (t === q) s += 100; else if (t.startsWith(q)) s += 70; else if (t.includes(q)) s += 50;
    if (k.split(" ").some((w) => w.startsWith(q))) s += 30; else if (k.includes(q)) s += 15;
    if (d.includes(q)) s += 10; return s;
  };
  const menuHits = (q) => { const n = norm(q).trim(); if (!n) return []; return IDX.map((e) => [score(e, n), e]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 12).map((x) => x[1]); };

  let filter = "all", seq = 0, user = null, timer = 0, lastUsers = null, lastQ = "";
  const q = $("q"), out = $("out");
  const menuRow = (e, query) => `<a class="sr-i" style="--c:var(--${e[5]})" href="${esc(e[2])}"${e[6] ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="sr-ic"><span class="ico i-${esc(e[3])}"></span></span><span class="sr-t"><b>${hl(e[0], query)}</b><small>${hl(e[1], query)}</small></span><span class="ico i-arrow arr" aria-hidden="true"></span></a>`;
  const userRow = (u, query) => {
    const au = KV.safeUrl(u.avatar_url);
    return `<button type="button" class="sr-i sr-u" data-u="${esc(u.id)}"><span class="av-wrap"><span class="avatar" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}</span><i class="lamp sm${u.online ? "" : " off"}" aria-hidden="true"></i></span>` +
      `<span class="sr-t"><b>${hl(u.nickname, query)}</b><small>${esc(u.code)} · ${u.online ? "Online" : "Offline"}</small></span>${KV.tierTag({ tier: u.tier })}<span class="btn sm">ID Card</span></button>`;
  };
  const group = (title, n, html) => `<div class="sec-h"><h2>${title}</h2><span class="cap">${n} hasil</span></div><div class="sr-list">${html}</div>`;

  function render() {
    const query = q.value.trim(), short = query.length < 2;
    $("q-x").hidden = !query;
    if (short) {
      const pop = ["Draw Pack", "Book", "Tierlist", "Tier Info", "Bantuan", "Settings"].map((n) => IDX.find((e) => e[0] === n));
      out.innerHTML = `<div class="sec-h"><h2>Pintasan</h2><span class="cap">Ketik untuk mencari</span></div><div class="sr-list">${pop.map((e) => menuRow(e, "")).join("")}</div>`;
      return;
    }
    let html = "";
    if (filter !== "user") { const m = menuHits(query); if (m.length) html += group("Menu &amp; panduan", m.length, m.map((e) => menuRow(e, query)).join("")); else if (filter === "menu") html += `<div class="card empty">Tidak ada menu yang cocok dengan “${esc(query)}”.</div>`; }
    if (filter !== "menu") {
      if (!user) html += `<div class="sec-h"><h2>Pengguna</h2></div><div class="card sr-lock"><b>Masuk untuk mencari pengguna lain.</b><p class="muted">Pencarian pengguna dan ID Card hanya untuk akun yang sudah login.</p><a class="btn lime" href="login">Masuk / Daftar <span class="ico i-arrow arr"></span></a></div>`;
      else if (lastUsers === "busy") html += `<div class="sec-h"><h2>Pengguna</h2><span class="cap">Mencari...</span></div>`;
      else if (typeof lastUsers === "string") html += `<div class="sec-h"><h2>Pengguna</h2></div><div class="card empty">${esc(lastUsers)}</div>`;
      else if (lastUsers && lastUsers.length) html += group("Pengguna", lastUsers.length, lastUsers.map((u) => userRow(u, query)).join(""));
      else if (lastUsers) html += `<div class="sec-h"><h2>Pengguna</h2></div><div class="card empty">Tidak ada pengguna dengan nama atau ID “${esc(query)}”.</div>`;
    }
    out.innerHTML = html || `<div class="card empty">Tidak ada hasil untuk “${esc(query)}”.</div>`;
  }

  async function searchUsers() {
    const query = q.value.trim(); lastQ = query;
    if (!user || filter === "menu" || query.length < 2) { lastUsers = null; render(); return; }
    const my = ++seq; lastUsers = "busy"; render();
    try { const r = await KV.rpc("kv_search_users", { p_q: query }); if (my !== seq) return; lastUsers = Array.isArray(r) ? r : []; }
    catch (e) { if (my !== seq) return; lastUsers = e.message; }
    render();
  }
  function onInput() {
    clearTimeout(timer); const v = q.value.trim();
    try { history.replaceState(null, "", v ? "?q=" + encodeURIComponent(v) : location.pathname); } catch (e) {}
    lastUsers = null; render(); timer = setTimeout(searchUsers, 280);
  }
  q.addEventListener("input", onInput);
  $("q-x").onclick = () => { q.value = ""; onInput(); q.focus(); };
  $("tabs").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; filter = b.dataset.f; $("tabs").querySelectorAll("button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); }); searchUsers(); };
  out.addEventListener("click", (e) => { const b = e.target.closest("[data-u]"); if (b && window.KVCard) KVCard.open(b.dataset.u); });
  document.addEventListener("keydown", (e) => { if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || "")) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); q.focus(); } });

  // daftar online di bawah hasil; menunggu modul online.js siap
  let ol = false;
  function mountOnline() { if (ol || !window.KVOnline) return; ol = true; KVOnline.listInto($("online"), 5); }
  const wait = setInterval(() => { if (window.KVOnline) { clearInterval(wait); mountOnline(); } }, 120); setTimeout(() => clearInterval(wait), 8000);

  document.addEventListener("kv-auth", (e) => { user = e.detail && e.detail.user; if (user && q.value.trim().length >= 2) searchUsers(); else render(); });
  if (window.KVLayout && KVLayout.me) user = KVLayout.me.user;
  const init = new URLSearchParams(location.search).get("q");
  if (init) q.value = init.slice(0, 30);
  render(); if (q.value.trim().length >= 2) searchUsers();
  q.focus({ preventScroll: true });
})();
