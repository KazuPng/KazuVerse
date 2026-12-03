// v1.9.1: loader global bergaya skeleton (blok abu-abu berkilau seperti situs profesional): kerangka halaman saat dibuka, gambar, dan KV.skel(jenis, jumlah) untuk daftar. Bar pelangi di atas dihapus. Hormati pengaturan gerak berkurang (html[data-motion="reduced"]).
(function () {
  if (window.__kvLoader) return; window.__kvLoader = 1;
  window.KV = window.KV || {};
  // KV.inside(e, selector): klik terjadi di dalam elemen yang cocok? Memakai composedPath() (dihitung saat klik) sehingga tetap benar
  // walau elemen yang diklik sudah dibuang dari DOM oleh render ulang panel (penyebab panel menutup sendiri saat ganti tab).
  KV.inside = (e, sel) => { const path = e.composedPath ? e.composedPath() : []; return path.some((n) => n && n.matches && n.matches(sel)) || (!path.length && !!(e.target && e.target.closest && e.target.closest(sel))); };
  // gambar: shimmer abu-abu sampai termuat
  const arm = (img) => { if (img.complete || img.dataset.sk) return; img.dataset.sk = 1; img.classList.add("sk-img"); const off = () => img.classList.remove("sk-img"); img.addEventListener("load", off, { once: true }); img.addEventListener("error", off, { once: true }); };
  const scan = (r) => (r.querySelectorAll ? r.querySelectorAll("img") : []).forEach(arm);
  // placeholder daftar: row (avatar + teks), card (kartu), line (teks), feed (avatar + judul + isi)
  const L = (w) => `<i class="sk sk-l w${w}"></i>`;
  const BLK = { row: '<div class="sk-urow"><i class="sk sk-av"></i><span class="sk-t">' + L(40) + L(80) + '</span><i class="sk sk-pill"></i></div>', card: '<div class="sk-card">' + L(40) + '<i class="sk sk-big"></i>' + L(80) + "</div>", line: L(100), feed: '<div class="sk-card"><div class="sk-hd"><i class="sk sk-av lg"></i><span class="sk-t">' + L(40) + L(60) + "</span></div>" + L(100) + L(80) + "</div>" };
  KV.skel = (kind, c) => '<div class="sk-wrap" aria-busy="true" aria-label="Memuat">' + (BLK[kind || "row"] || BLK.row).repeat(Math.max(1, c || 3)) + "</div>";
  // skeleton satu halaman penuh (profil kiri, kartu tengah, daftar kanan) saat halaman baru dibuka, sampai akun selesai dimuat
  const page = () => '<div class="pgsk-in"><aside class="pgsk-side"><div class="sk-card nopad"><i class="sk sk-cover"></i><i class="sk sk-av xl pg-av"></i><div class="sk-ctr">' + L(60) + L(40) + "</div></div></aside>" +
    '<div class="pgsk-main"><div class="sk-card"><div class="sk-hd"><i class="sk sk-sq"></i><span class="sk-t">' + L(40) + L(60) + '</span><i class="sk sk-ci"></i><i class="sk sk-ci"></i><i class="sk sk-ci"></i></div></div>' +
    '<div class="sk-card nopad"><i class="sk sk-hero"></i></div>' + BLK.feed + BLK.feed + "</div>" +
    '<aside class="pgsk-right">' + ["", "", "", ""].map(() => '<div class="sk-hd"><i class="sk sk-sq"></i><span class="sk-t">' + L(40) + L(80) + "</span></div>").join("") + "</aside></div>";
  const boot = () => {
    scan(document); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((x) => { if (x.nodeType !== 1) return; x.tagName === "IMG" ? arm(x) : scan(x); }))).observe(document.body, { childList: true, subtree: true });
    const o = document.createElement("div"); o.className = "pgsk"; o.setAttribute("aria-hidden", "true"); o.innerHTML = page(); document.body.appendChild(o);
    let gone = 0; const off = () => { if (gone) return; gone = 1; o.classList.add("out"); setTimeout(() => o.remove(), 320); };
    document.addEventListener("kv-auth", () => requestAnimationFrame(off), { once: true }); setTimeout(off, 2600);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
// v1.9: tombol Online User melayang kanan bawah, loader global. v1.8: badge versi, panel Online ringkas. // v1.7: Admin Dashboard (ikon triquetra), pelacak pemakaian halaman. v1.6: menu Search All (cari menu + pengguna), ID Card, status Online (lampu hijau + daftar), ikon bantuan, escape data pengguna. v1.5: menu Information dan Pricing, Store beranda dipindah ke Settings, sidebar bisa digulir. v1.4: notifikasi (lonceng), submenu dropdown sidebar, tag tier. v1.2: ikon menu (tiga garis), tombol Donate us di sidebar + menu, pulihkan Store beranda. Shell semua halaman: sidebar (tampil/ikon/sembunyi), topbar + menu titik tiga, bottombar mobile, footer, tema, akun.
(function () {
  const VERSION = "v1.9.1", EMAIL = "kazuverse.support@gmail.com";
  ["art", "sfx", "clock", "tokens", "notif", "idcard", "online"].forEach((n) => { if (document.querySelector('script[src="js/' + n + '.js"]')) return; const s = document.createElement("script"); s.src = "js/" + n + ".js"; document.head.appendChild(s); });
  const nav = [
    ["index.html", "home", "Home", "Beranda"], ["search.html", "search", "Search All", "Cari menu, tools, dan pengguna"], ["gallery.html", "gallery", "Gallery", "Etalase karya desain"],
    ["games.html", "games", "Games", "Game kartu koleksi"], ["tools.html", "tools", "Tools", "Mini-tools desain"],
    ["store.html", "cart", "Store", "Keranjang barang dari Kazu"], ["pricing.html", "dollar", "Pricing", "Paket tier dan harga"], ["portal.html", "portal", "Portal", "Situs Kazu lainnya dan donasi"],
    ["community.html", "compass", "Community", "Kanal komunitas"], ["information.html", "book", "Information", "Informasi tentang KazuVerse"], ["about.html", "about", "About", "Tentang KazuVerse"], ["settings.html", "settings", "Settings", "Profil dan preferensi"],
  ];
  // URL bersih: / (beranda; /home dialihkan ke /), /games, /about, dst. tanpa .html. Di dalam kode, halaman tetap dikenal lewat nama berkas.
  const rawPage = (location.pathname.split("/").pop() || "home").replace(/\.html$/, "");
  const page = (rawPage === "home" || rawPage === "index" ? "index" : rawPage) + ".html";
  const cu = (h) => h.replace(/^index\.html/, "/").replace(/\.html/, "");
  const navPage = page === "book.html" ? "games.html" : page; // Book ikut menyorot Games
  const SHOW_CTA = ["index.html", "gallery.html", "games.html", "tools.html", "store.html", "portal.html", "community.html", "about.html", "book.html"].includes(page);
  const root = document.documentElement, ls = localStorage;
  const set = (k, v) => { ls.setItem(k, v); };
  root.setAttribute("data-theme", ls.getItem("kv-theme") || "default");
  root.setAttribute("data-motion", ls.getItem("kv-motion") || "full");
  root.setAttribute("data-side", ls.getItem("kv-side") || "full");

  const ico = (n, c = "") => `<span class="ico i-${n} ${c}"></span>`;
  const tile = `<span class="logo-tile"><img src="assets/logo.png" alt=""></span>`;
  const EXTRA = { "book.html": ["", "book", "Book", "Album koleksi kartumu"], "terms.html": ["", "about", "Syarat Layanan", "Aturan penggunaan"], "privacy.html": ["", "about", "Kebijakan Privasi", "Data dan privasimu"] };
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
    "tools.html": [["Remove BG", "tools"], ["Pose Prompt", "tools"]],
    "portal.html": [["Situs Kazu lainnya", "portal"], ["Donate us", "portal#donate"]],
    "community.html": social.map(([, n, , u]) => [n, u, 1]),
    "information.html": [["Tentang situs", "information#tentang"], ["Fitur", "information#fitur"], ["Tier Info", "information#tier"], ["Cara main", "information#main"], ["Store dan pesanan", "information#store"], ["FAQ", "information#faq"], ["Bantuan", "information#bantuan"]],
    "pricing.html": [["Member", "pricing#member"], ["Premium", "pricing#premium"], ["Legend", "pricing#legend"]],
    "about.html": [["Nilai kami", "about#nilai"], ["Pembuat", "about#pembuat"], ["Roadmap", "about#roadmap"], ["Changelog", "about#changelog"], ["Kontak", "about#kontak"], ["Syarat Layanan", "terms"], ["Kebijakan Privasi", "privacy"]],
    "settings.html": [["Profil", "settings#profil"], ["Tampilan", "settings#tampilan"], ["Akun", "settings#akun"]],
  };
  window.KV_NAV = nav; window.KV_SUB = SUB;
  const subOpen = () => { try { return new Set(JSON.parse(ls.getItem("kv-sub") || "[]")); } catch (e) { return new Set(); } };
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
          const open = navPage === h || subOpen().has(h);
          return `<div class="nav-grp${open ? " open" : ""}" data-g="${h}"><div class="nav-row">${link}<button type="button" class="nav-car" aria-expanded="${open}" aria-label="Submenu ${l}">${ico("arrow", "r90")}</button></div><div class="nav-sub"><div>${subHtml(SUB[h])}</div></div></div>`;
        }).join("") +
        `<a class="nav-link hidden" id="nav-admin" href="admin" title="Admin">${ico("admin")}<span>Admin</span></a><a class="nav-link nav-don" href="portal#donate" title="Donate us">${ico("heart")}<span>Donate us</span></a></nav>`;
      main.insertAdjacentHTML("afterbegin",
        `<div class="tb-wrap"><header class="topbar"><div class="tb-l"><span class="tb-ico">${ico(cur[1])}</span><div class="tb-t"><b>${cur[2]}</b><small>${cur[3]}</small></div></div>` +
        `<div class="tb-r"><button class="ibtn lime" id="tk-btn" aria-label="Draw dan login harian" aria-expanded="false" title="Draw"><span class="ico i-token"></span><b class="tk-n" id="tk-n" hidden>0</b></button><button class="ibtn mint" id="clk-btn" aria-label="Tampilkan jam" aria-pressed="false" title="Jam"><span class="ico i-clock"></span></button><button class="ibtn violet" id="nt-btn" aria-label="Notifikasi" aria-expanded="false" title="Notifikasi"${ls.getItem("kv-notif") === "off" ? " hidden" : ""}><span class="ico i-bell"></span><b class="tk-n" id="nt-n" hidden>0</b></button><a class="ibtn blue" id="tb-acc" href="login" aria-label="Akun">${ico("user")}</a>` +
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
    sb.addEventListener("click", (e) => {
      const c = e.target.closest(".nav-car"); if (!c) return;
      const g = c.closest(".nav-grp"), open = g.classList.toggle("open"), s = subOpen();
      c.setAttribute("aria-expanded", open); open ? s.add(g.dataset.g) : s.delete(g.dataset.g); set("kv-sub", JSON.stringify([...s]));
    });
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
