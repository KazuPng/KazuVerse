// v1.9.2: skeleton memakai LAYOUT ASLI halaman yang dibuka (bukan kerangka tiruan). Saat memuat, setiap teks di isi halaman dibungkus <span class="skw"> yang digambar sebagai batang abu-abu berkilau, gambar/ikon/tombol/input jadi kapsul abu-abu lewat CSS (html.kv-ld). Karena DOM, ukuran, dan grid-nya asli, hasilnya sama persis di mobile dan desktop. Selesai saat akun termuat dan jaringan tenang (maks 8 detik), lalu bungkusan dilepas. Sidebar, topbar, footer tidak diubah.
(function () {
  if (window.__kvLoader) return; window.__kvLoader = 1;
  window.KV = window.KV || {};
  const R = document.documentElement; R.classList.add("kv-ld");
  // KV.inside(e, selector): klik terjadi di dalam elemen yang cocok? Memakai composedPath() (dihitung saat klik) sehingga tetap benar
  // walau elemen yang diklik sudah dibuang dari DOM oleh render ulang panel (penyebab panel menutup sendiri saat ganti tab).
  KV.inside = (e, sel) => { const path = e.composedPath ? e.composedPath() : []; return path.some((n) => n && n.matches && n.matches(sel)) || (!path.length && !!(e.target && e.target.closest && e.target.closest(sel))); };
  // gambar: shimmer abu-abu sampai termuat
  const arm = (img) => { if (img.complete || img.dataset.sk) return; img.dataset.sk = 1; img.classList.add("sk-img"); const off = () => img.classList.remove("sk-img"); img.addEventListener("load", off, { once: true }); img.addEventListener("error", off, { once: true }); };
  const scan = (r) => (r.querySelectorAll ? r.querySelectorAll("img") : []).forEach(arm);
  // placeholder daftar yang dimuat belakangan: row (avatar + teks), card (kartu), line (teks), feed (avatar + judul + isi)
  const L = (w) => `<i class="sk sk-l w${w}"></i>`;
  const BLK = { row: '<div class="sk-urow"><i class="sk sk-av"></i><span class="sk-t">' + L(40) + L(80) + '</span><i class="sk sk-pill"></i></div>', card: '<div class="sk-card">' + L(40) + '<i class="sk sk-big"></i>' + L(80) + "</div>", line: L(100), feed: '<div class="sk-card"><div class="sk-hd"><i class="sk sk-av lg"></i><span class="sk-t">' + L(40) + L(60) + "</span></div>" + L(100) + L(80) + "</div>" };
  KV.skel = (kind, c) => '<div class="sk-wrap" aria-busy="true" aria-label="Memuat">' + (BLK[kind || "row"] || BLK.row).repeat(Math.max(1, c || 3)) + "</div>";

  // hitung permintaan jaringan halaman (permintaan rutin shell tidak dihitung)
  let pend = 0, last = Date.now();
  const SHELL = /\/rpc\/(kv_heartbeat|kv_track|kv_online_count|kv_online_list|kv_my_notices|kv_notice_seen|kv_tier_sync|kv_inbox_list|kv_inbox_read|kv_friend_list)|\/rest\/v1\/presence/;
  const of = window.fetch;
  if (of) window.fetch = function (u) {
    const url = typeof u === "string" ? u : (u && u.url) || "";
    const p = of.apply(this, arguments); if (SHELL.test(url)) return p;
    pend++; const done = () => { pend = Math.max(0, pend - 1); last = Date.now(); }; p.then(done, done); return p;
  };

  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|OPTION|NOSCRIPT|CANVAS|TITLE|SELECT)$/;
  const OUT = ".tb-wrap,.site-footer,.skw,.sk,svg,select,textarea,[data-nosk]";
  const wrap = (n) => {
    if (!n.nodeValue || !n.nodeValue.trim()) return; const p = n.parentElement;
    if (!p || SKIP.test(p.tagName) || p.closest(OUT)) return;
    const sp = document.createElement("span"); sp.className = "skw"; n.replaceWith(sp); sp.appendChild(n);
  };
  const walk = (root) => {
    if (root.nodeType === 3) return wrap(root);
    if (root.nodeType !== 1 || (root.closest && root.closest(OUT))) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = []; let n; while ((n = tw.nextNode())) list.push(n);
    list.forEach(wrap);
  };
  let fin = 0, mo = null, hideLoader = null;
  const finish = () => {
    if (fin) return; fin = 1; mo && mo.disconnect(); hideLoader && hideLoader();
    R.classList.remove("kv-ld"); R.classList.add("kv-ld-end");
    document.querySelectorAll("main .skw").forEach((s) => s.replaceWith(...s.childNodes));
    setTimeout(() => R.classList.remove("kv-ld-end"), 450);
  };
  KV.loadDone = finish;
  const boot = () => {
    scan(document); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((x) => { if (x.nodeType !== 1) return; x.tagName === "IMG" ? arm(x) : scan(x); }))).observe(document.body, { childList: true, subtree: true });
    const main = document.querySelector("main"); if (!main) return finish();
    walk(main);
    if (KV.pageLoader) hideLoader = KV.pageLoader();
    mo = new MutationObserver((ms) => { if (fin) return; ms.forEach((m) => m.addedNodes.forEach((x) => walk(x))); });
    mo.observe(main, { childList: true, subtree: true });
    let authed = !window.sb; const t0 = Date.now();
    document.addEventListener("kv-auth", () => { authed = true; last = Date.now(); }, { once: true });
    const tick = () => { if (fin) return; const now = Date.now(); if ((authed && pend === 0 && now - last > 350) || now - t0 > 8000) return finish(); setTimeout(tick, 100); };
    tick();
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
// v1.9: tombol Online User melayang kanan bawah, loader global. v1.8: badge versi, panel Online ringkas. // v1.7: Admin Dashboard (ikon triquetra), pelacak pemakaian halaman. v1.6: menu Search All (cari menu + pengguna), ID Card, status Online (lampu hijau + daftar), ikon bantuan, escape data pengguna. v1.5: menu Information dan Pricing, Store beranda dipindah ke Settings, sidebar bisa digulir. v1.4: notifikasi (lonceng), submenu dropdown sidebar, tag tier. v1.2: ikon menu (tiga garis), tombol Donate us di sidebar + menu, pulihkan Store beranda. Shell semua halaman: sidebar (tampil/ikon/sembunyi), topbar + menu titik tiga, bottombar mobile, footer, tema, akun.
(function () {
  const VERSION = "v1.9.9", EMAIL = "kazuverse.support@gmail.com";
  ["favsort", "colorpicker", "cardstyle", "content", "art", "sfx", "clock", "tokens", "notif", "idcard", "online"].forEach((n) => { if (document.querySelector('script[src="js/' + n + '.js"]')) return; const s = document.createElement("script"); s.src = "js/" + n + ".js"; document.head.appendChild(s); });
  const nav = [
    ["index.html", "home", "Home", "Beranda"], ["search.html", "search", "Search All", "Cari menu, tools, dan pengguna"], ["gallery.html", "gallery", "Gallery", "Etalase karya desain"],
    ["games.html", "games", "Games", "Game kartu koleksi"], ["tools.html", "tools", "Tools", "Mini-tools desain"],
    ["store.html", "cart", "Store", "Keranjang barang dari Kazu"], ["tierlist.html", "dollar", "Tierlist", "Paket tier dan harga"], ["portal.html", "portal", "Portal", "Situs Kazu lainnya dan donasi"],
    ["community.html", "compass", "Community", "Kanal komunitas"], ["information.html", "book", "Information", "Informasi tentang KazuVerse"], ["about.html", "about", "About", "Tentang KazuVerse"], ["settings.html", "settings", "Settings", "Profil dan preferensi"],
  ];
  // URL bersih: / (beranda; /home dialihkan ke /), /games, /about, dst. tanpa .html. Di dalam kode, halaman tetap dikenal lewat nama berkas.
  const rawPage = (location.pathname.split("/").pop() || "home").replace(/\.html$/, "");
  const page = (rawPage === "home" || rawPage === "index" ? "index" : rawPage) + ".html";
  const cu = (h) => h.replace(/^index\.html/, "/").replace(/\.html/, "");
  const navPage = page === "book.html" ? "games.html" : page === "remove-bg.html" ? "tools.html" : page; // Book ikut menyorot Games, Remove BG ikut menyorot Tools
  const SHOW_CTA = ["index.html", "gallery.html", "games.html", "tools.html", "store.html", "portal.html", "community.html", "about.html", "book.html"].includes(page);
  const root = document.documentElement, ls = localStorage;
  const set = (k, v) => { ls.setItem(k, v); };
  root.setAttribute("data-theme", ls.getItem("kv-theme") || "default");
  root.setAttribute("data-motion", ls.getItem("kv-motion") || "full");
  root.setAttribute("data-side", ls.getItem("kv-side") || "full");

  const ico = (n, c = "") => `<span class="ico i-${n} ${c}"></span>`;
  const tile = `<span class="logo-tile"><img src="assets/logo.png" alt=""></span>`;
  const EXTRA = { "remove-bg.html": ["", "tools", "Remove BG", "Hapus background gambar"], "book.html": ["", "book", "Book", "Album koleksi kartumu"], "terms.html": ["", "about", "Syarat Layanan", "Aturan penggunaan"], "privacy.html": ["", "about", "Kebijakan Privasi", "Data dan privasimu"] };
  const cur = nav.find((x) => x[0] === page) || EXTRA[page] || (page === "login.html" ? ["", "user", "Akun", "Masuk atau daftar"] : page === "admin.html" ? ["", "admin", "Admin Dashboard", "Kelola KazuVerse"] : nav[0]);
  const social = [
    ["tiktok", "TikTok", "@kazualther", "https://www.tiktok.com/@kazualther", "var(--pink)"],
    ["discord", "Discord", "Gabung server", "https://discord.gg/WdCn2dzGGP", "var(--violet)"],
    ["instagram", "Instagram", "@kazu.png_", "https://www.instagram.com/kazu.png_", "var(--accent)"],
    ["youtube", "YouTube", "@KazuAlther", "https://www.youtube.com/@KazuAlther", "var(--blue)"],
    ["x", "X / Twitter", "@KazuAltr", "https://x.com/KazuAltr", "var(--lime)"],
  ];
  window.KV_SOCIAL = social;
  // v1.4: submenu dropdown. [label, href, eksternal?]
  const SUB = {
    "games.html": [["Draw Pack", "games#draw"], ["Book", "book"]],
    "tools.html": ["IMAGE", "VIDEO", "SOUND", "FILES", "PROMPT"].map((c) => [c, "tools#" + c.toLowerCase()]),
    "portal.html": [["Situs Kazu lainnya", "portal"], ["Donate us", "portal#donate"]],
    "community.html": social.map(([, n, , u]) => [n, u, 1]),
    "information.html": [["Tentang situs", "information#tentang"], ["Fitur", "information#fitur"], ["Tier Info", "information#tier"], ["Cara main", "information#main"], ["Store dan pesanan", "information#store"], ["FAQ", "information#faq"], ["Bantuan", "information#bantuan"]],
    "tierlist.html": [["Member", "tierlist#member"], ["Premium", "tierlist#premium"], ["Legend", "tierlist#legend"]],
    "about.html": [["Nilai kami", "about#nilai"], ["Pembuat", "about#pembuat"], ["Roadmap", "about#roadmap"], ["Changelog", "about#changelog"], ["Kontak", "about#kontak"], ["Syarat Layanan", "terms"], ["Kebijakan Privasi", "privacy"]],
    "settings.html": [["Profil", "settings#profil"], ["Tampilan", "settings#tampilan"], ["Akun", "settings#akun"]],
  };
  window.KV_NAV = nav; window.KV_SUB = SUB;
  try { ls.removeItem("kv-sub"); } catch (e) {} // v1.9.2: dropdown tidak lagi diingat; bawaan = hanya grup halaman aktif yang terbuka
  const subHtml = (links) => links.map(([l, h, x]) => `<a href="${h}"${x ? ' target="_blank" rel="noopener"' : ""} data-h="${x ? "" : h}">${l}${x ? ico("arrow", "ext") : ""}</a>`).join("");
  const $ = (s, r = document) => r.querySelector(s);
  let me = { user: null, profile: null };

  function avatarHtml(p, big) {
    const u = p && KV.safeUrl(p.avatar_url);
    return `<span class="avatar" ${u ? `style="background-image:url('${u}')"` : ""}>${u ? "" : ico("user")}</span>`;
  }

  window.KVLayout = {
    VERSION, EMAIL,
    mount() {
      const main = $("main");
      main.classList.add("main");
      const app = document.createElement("div");
      app.className = "app";
      app.innerHTML =
        `<nav class="sidebar" aria-label="Menu utama"><a class="brand" href="/">${tile}<span>KazuVerse</span></a>` +
        nav.map(([h, i, l]) => {
          const link = `<a class="nav-link${navPage === h ? " active" : ""}" href="${cu(h)}" title="${l}">${ico(i)}<span>${l}</span></a>`;
          if (!SUB[h]) return link;
          const open = navPage === h;
          return `<div class="nav-grp${open ? " open" : ""}" data-g="${h}"><div class="nav-row">${link}<button type="button" class="nav-car" aria-expanded="${open}" aria-label="Submenu ${l}">${ico("arrow", "r90")}</button></div><div class="nav-sub"><div>${subHtml(SUB[h])}</div></div></div>`;
        }).join("") +
        `<a class="nav-link hidden" id="nav-admin" href="admin" title="Admin">${ico("admin")}<span>Admin</span></a><a class="nav-link nav-don" href="portal#donate" title="Donate us">${ico("heart")}<span>Donate us</span></a></nav>`;
      main.insertAdjacentHTML("afterbegin",
        `<div class="tb-wrap"><header class="topbar"><div class="tb-l"><span class="tb-ico">${ico(cur[1])}</span><div class="tb-t"><b>${cur[2]}</b><small>${cur[3]}</small></div></div>` +
        `<div class="tb-r"><button class="ibtn lime" id="tk-btn" aria-label="Koin dan login harian" aria-expanded="false" title="Draw"><span class="ico i-token"></span><b class="tk-n" id="tk-n" hidden>0</b></button><button class="ibtn mint" id="clk-btn" aria-label="Tampilkan jam" aria-pressed="false" title="Jam"><span class="ico i-clock"></span></button><button class="ibtn violet" id="nt-btn" aria-label="Notifikasi" aria-expanded="false" title="Notifikasi"${ls.getItem("kv-notif") === "off" ? " hidden" : ""}><span class="ico i-bell"></span><b class="tk-n" id="nt-n" hidden>0</b></button><a class="ibtn blue" id="tb-acc" href="login" aria-label="Akun">${ico("user")}</a>` +
        `<button class="ibtn" id="tb-menu" aria-label="Menu" aria-expanded="false" aria-haspopup="true"><span class="ico i-menu"></span></button>` +
        `<div class="menu" id="menu" hidden></div></div></header><div class="clock" id="clock" hidden></div><div class="tkpanel" id="tk-panel" hidden></div><div class="tkpanel ntpanel" id="nt-panel" hidden></div></div>`);
      document.body.insertAdjacentHTML("beforeend", `<button class="ibtn mint onfab" id="on-btn" type="button" aria-label="Online User" aria-expanded="false" aria-controls="on-panel" title="Online User"><span class="ico i-friend"></span><span class="on-pill"><i class="lamp" aria-hidden="true"></i><b class="on-n" id="on-n">-</b></span><b class="tk-n" id="on-req" hidden>0</b></button><div class="tkpanel onpanel" id="on-panel" role="dialog" aria-label="Online User" hidden></div>`);
      main.insertAdjacentHTML("beforeend", footer());
      main.parentNode.insertBefore(app, main);
      app.appendChild(main);
      document.body.insertAdjacentHTML("beforeend",
        `<nav class="bottombar" aria-label="Menu">` +
        nav.map(([h, i, l]) => `<a class="${navPage === h ? "active" : ""}" href="${cu(h)}">${ico(i)}${l}</a>`).join("") + `</nav>`);
      KVLayout.centerBottom();
      KVLayout.mounted = true; window.KVClock && KVClock.init(); window.KVDraw && KVDraw.init(); window.KVNotif && KVNotif.init(); window.KVOnline && KVOnline.init(); initSub();
      $("#to-top").onclick = () => window.scrollTo({ top: 0, behavior: root.getAttribute("data-motion") === "reduced" ? "auto" : "smooth" });
      $("#tb-menu").onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (!KV.inside(e, "#menu")) toggle(false); });
      // v1.9.4: panel yang posisinya bertabrakan tidak boleh terbuka bersamaan. Klik tombol panel baru -> panel lama yang menimpa area yang sama ditutup (yang tidak bertabrakan dibiarkan).
      const PAN = [["#menu", "#tb-menu"], ["#tk-panel", "#tk-btn"], ["#nt-panel", "#nt-btn"], ["#on-panel", "#on-btn"]];
      document.addEventListener("click", (e) => {
        if (!e.isTrusted) return; const hit = PAN.find(([, b]) => KV.inside(e, b)); if (!hit) return;
        setTimeout(() => {
          const np = $(hit[0]); if (!np || np.hidden) return; const r = np.getBoundingClientRect();
          PAN.forEach(([p, b]) => { if (p === hit[0]) return; const el = $(p); if (!el || el.hidden) return; const q = el.getBoundingClientRect(); if (q.left < r.right - 2 && q.right > r.left + 2 && q.top < r.bottom - 2 && q.bottom > r.top + 2) { const bt = $(b); bt && bt.click(); } });
        }, 40);
      }, true);
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
    },
    // Geser kapsul bawah (mobile) agar menu aktif terlihat di tengah. Tanpa scrollIntoView supaya halaman tidak ikut bergeser.
    centerBottom() {
      const bar = $(".bottombar"), a = bar && bar.querySelector("a.active");
      if (a) bar.scrollLeft = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2;
    },
    async refreshAuth() {
      if (!window.KV || !window.sb) return renderMenu();
      try {
        const user = await KV.getUser();
        me = { user, profile: user ? await KV.ensureProfile() : null };
      } catch (e) { me = { user: null, profile: null }; }
      KVLayout.me = me;
      const p = me.profile;
      if (p && p.theme && p.theme !== ls.getItem("kv-theme")) { set("kv-theme", p.theme); root.setAttribute("data-theme", p.theme); }
      const acc = $("#tb-acc");
      if (me.user) {
        acc.href = "settings"; acc.classList.add("acc"); acc.setAttribute("aria-label", "Profil");
        const init = ((p && p.nickname) || me.user.email || "?").trim().charAt(0).toUpperCase();
        const au = p && KV.safeUrl(p.avatar_url);
        acc.innerHTML = au ? `<img src="${au}" alt="">` : `<b>${KV.esc(init)}</b>`;
      }
      // Admin hanya untuk akun pemilik (role admin + email cocok). Pengecekan asli ada di RLS.
      if (KV.isOwner(me.user, p)) {
        $("#nav-admin").classList.remove("hidden");
        const bb = $(".bottombar");
        if (bb && !bb.querySelector("[data-admin]")) { bb.insertAdjacentHTML("beforeend", `<a data-admin class="${page === "admin.html" ? "active" : ""}" href="admin">${ico("admin")}Admin</a>`); KVLayout.centerBottom(); }
      }
      renderMenu();
      if (me.user && page !== "admin.html" && page !== "login.html" && !KVLayout.tracked) { KVLayout.tracked = 1; KV.track("page." + page.replace(/\.html$/, "")); }
      document.dispatchEvent(new CustomEvent("kv-auth", { detail: me }));
    },
  };

  function toggle(force) {
    const m = $("#menu"), open = force === undefined ? m.hidden : force;
    if (open) renderMenu();
    m.hidden = !open; $("#tb-menu").setAttribute("aria-expanded", open);
    if (open) { // mobile: menu fixed di bawah topbar, berhenti di atas bar bawah, bisa digeser; desktop: tinggi mengikuti layar
      const r = $("#tb-menu").getBoundingClientRect();
      m.style.setProperty("--mtop", Math.round(r.bottom + 10) + "px");
      if (innerWidth > 768) { const vh = (window.visualViewport ? visualViewport.height : innerHeight), top = m.getBoundingClientRect().top; m.style.maxHeight = Math.max(200, vh - Math.max(top, 0) - 16) + "px"; } else m.style.maxHeight = "";
      m.scrollTop = 0;
    }
  }
  function renderMenu() {
    const m = $("#menu"), side = root.getAttribute("data-side"), p = me.profile, u = me.user;
    const sideBtn = (v, l) => `<button class="mi${side === v ? " on" : ""}" data-side="${v}">${l}</button>`;
    m.innerHTML =
      (u ? `<div class="mi-user">${avatarHtml(p)}<div><b>${KV.esc((p && p.nickname) || u.email.split("@")[0])}${window.KV ? KV.tierTag(p) : ""}</b><small>${KV.esc(u.email)}</small></div></div>` : "") +
      `<a class="mi mi-don" href="portal#donate">${ico("heart")}<span>Donate us<small>Dukung KazuVerse</small></span></a>` +
      `<h4>Tampilan menu</h4>` + sideBtn("full", "Sidebar penuh") + sideBtn("rail", "Sidebar ikon") + sideBtn("hidden", "Sembunyikan sidebar") +
      `<h4>Navigasi</h4><div class="mi-grid">` + nav.map(([h, i, l]) => `<a class="mi${navPage === h ? " on" : ""}" href="${cu(h)}">${ico(i)}${l}</a>`).join("") +
      (window.KV && KV.isOwner(u, p) ? `<a class="mi${page === "admin.html" ? " on" : ""}" href="admin">${ico("admin")}Admin</a>` : "") + `</div>` +
      (page === "index.html" && ls.getItem("kv-news") === "hidden" ? `<h4>Beranda</h4>` + (ls.getItem("kv-news") === "hidden" ? `<button class="mi" data-news>Tampilkan Kabar</button>` : "") : "") +
      `<h4>Akun</h4>` + (u
        ? `<a class="mi" href="settings">${ico("user")}Profil</a><button class="mi" data-out>${ico("out")}Keluar</button>`
        : `<a class="mi" href="login">${ico("user")}Masuk / Daftar</a>`);
    m.querySelectorAll("[data-side]").forEach((b) => (b.onclick = () => {
      set("kv-side", b.dataset.side); root.setAttribute("data-side", b.dataset.side); renderMenu();
    }));
    const nb = m.querySelector("[data-news]"); if (nb) nb.onclick = () => { set("kv-news", "open"); location.reload(); };
    const o = m.querySelector("[data-out]"); if (o) o.onclick = () => KV.signOut();
  }

  // v1.4: submenu sidebar. Caret membuka/menutup; mode ikon memakai flyout saat hover.
  function initSub() {
    const sb = $(".sidebar"); if (!sb) return;
    const base = page.replace(/\.html$/, "");
    const mark = () => {
      const here = base + location.hash, subs = SUB[navPage] || [];
      sb.querySelectorAll(".nav-sub a[data-h]").forEach((a) => {
        const h = a.dataset.h; if (!h) return;
        const exact = h === here, plain = !h.includes("#") && h === base && !subs.some((x) => x[1].startsWith(h + "#") && x[1] === here);
        a.classList.toggle("on", exact || (plain && !location.hash));
      });
    };
    mark(); addEventListener("hashchange", mark);
    // v1.9.2: dropdown yang dibuka manual otomatis menutup mulus (kembali ke bawaan: hanya grup halaman aktif) saat:
    // menu dipilih, klik di luar sidebar, dropdown lain dibuka, Esc, atau kursor meninggalkan sidebar sebentar.
    const shut = (g) => { g.classList.remove("open"); const c = g.querySelector(".nav-car"); c && c.setAttribute("aria-expanded", "false"); };
    const settle = (keep) => sb.querySelectorAll(".nav-grp.open").forEach((g) => { if (g.dataset.g !== navPage && g !== keep) shut(g); });
    let idle = 0;
    sb.addEventListener("click", (e) => {
      const c = e.target.closest(".nav-car");
      if (!c) { if (e.target.closest("a")) settle(); return; }
      const g = c.closest(".nav-grp"), open = g.classList.toggle("open");
      c.setAttribute("aria-expanded", open); if (open) settle(g);
    });
    document.addEventListener("click", (e) => { if (!KV.inside(e, ".sidebar")) settle(); });
    document.addEventListener("keydown", (e) => e.key === "Escape" && settle());
    sb.addEventListener("mouseleave", () => { clearTimeout(idle); idle = setTimeout(() => settle(), 1200); });
    sb.addEventListener("mouseenter", () => clearTimeout(idle));
    let fly = null, ft = 0;
    const hide = () => { clearTimeout(ft); ft = setTimeout(() => { fly && fly.remove(); fly = null; }, 140); };
    const keep = () => clearTimeout(ft);
    sb.querySelectorAll(".nav-grp").forEach((g) => {
      g.addEventListener("mouseenter", () => {
        if (root.getAttribute("data-side") !== "rail") return; keep(); fly && fly.remove();
        const h = g.dataset.g, r = g.getBoundingClientRect(), t = nav.find((x) => x[0] === h)[2];
        fly = document.createElement("div"); fly.className = "nav-fly"; fly.innerHTML = `<h5>${t}</h5>` + subHtml(SUB[h]);
        fly.style.left = Math.round(r.right + 8) + "px"; fly.style.top = Math.round(r.top) + "px";
        document.body.appendChild(fly);
        const b = fly.getBoundingClientRect(); if (b.bottom > innerHeight - 8) fly.style.top = Math.max(8, Math.round(innerHeight - 8 - b.height)) + "px";
        fly.onmouseenter = keep; fly.onmouseleave = hide;
      });
      g.addEventListener("mouseleave", hide);
    });
  }

  function footer() {
    const L = (h, t) => `<li><a href="${cu(h)}">${t}</a></li>`;
    return `<footer class="site-footer">` +
      (SHOW_CTA ? `<div class="ft-cta"><div><h3>Punya proyek atau ide kolaborasi?</h3><p>Kirim pesan, setiap masukan dibaca.</p></div>` +
      `<a class="btn ghost" href="mailto:${EMAIL}">Hubungi kami ${ico("arrow", "arr")}</a></div>` : "") +
      `<div class="ft-body"><div><div class="ft-brand">${tile}KazuVerse</div><p>Wadah karya desain, mini-tools, dan game kartu koleksi oleh Kazu.Png_.</p></div>` +
      `<div><h4>Jelajahi</h4><ul>${L("search", "Search All")}${L("gallery", "Gallery")}${L("games", "Games")}${L("tools", "Tools")}${L("store", "Store")}${L("portal", "Portal")}</ul></div>` +
      `<div><h4>Perusahaan</h4><ul>${L("about", "Tentang")}${L("about#changelog", "Changelog")}${L("about#roadmap", "Roadmap")}${L("terms", "Syarat Layanan")}${L("privacy", "Kebijakan Privasi")}</ul></div>` +
      `<div><h4>Community</h4><ul>` + social.map(([i, n, , u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join("") + `</ul></div>` +
      `<div><h4>Kontak</h4><ul><li><a href="mailto:${EMAIL}">${EMAIL}</a></li>${L("login", "Masuk / Daftar")}${L("settings", "Pengaturan akun")}</ul></div></div>` +
      `<div class="ft-bar"><span>&copy; ${new Date().getFullYear()} Kazu.Png_. Seluruh karya dilindungi hak cipta.</span>` +
      `<a href="about#changelog">KazuVerse ${VERSION}</a>` +
      `<button type="button" id="to-top">Ke atas ${ico("arrow", "r270")}</button></div></footer>`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    KVLayout.mount();
    document.querySelectorAll("[data-ver]").forEach((e) => (e.textContent = VERSION));
    renderMenu();
    KVLayout.refreshAuth();
  });
})();
