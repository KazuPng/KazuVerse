// v1.2: ikon menu (tiga garis), tombol Donate us di sidebar + menu, pulihkan Store beranda. Shell semua halaman: sidebar (tampil/ikon/sembunyi), topbar + menu titik tiga, bottombar mobile, footer, tema, akun.
(function () {
  const VERSION = "v1.3", EMAIL = "juliandoniel777@gmail.com";
  ["art", "sfx", "clock", "tokens"].forEach((n) => { const s = document.createElement("script"); s.src = "js/" + n + ".js"; document.head.appendChild(s); });
  const nav = [
    ["index.html", "home", "Home", "Beranda"], ["gallery.html", "gallery", "Gallery", "Etalase karya desain"],
    ["games.html", "games", "Games", "Game kartu koleksi"], ["tools.html", "tools", "Tools", "Mini-tools desain"],
    ["store.html", "cart", "Store", "Keranjang barang dari Kazu"], ["portal.html", "portal", "Portal", "Situs Kazu lainnya dan donasi"],
    ["community.html", "compass", "Community", "Kanal komunitas"], ["about.html", "about", "About", "Tentang KazuVerse"], ["settings.html", "settings", "Settings", "Profil dan preferensi"],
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
  const cur = nav.find((x) => x[0] === page) || EXTRA[page] || (page === "login.html" ? ["", "user", "Akun", "Masuk atau daftar"] : page === "admin.html" ? ["", "admin", "Admin", "Khusus admin"] : nav[0]);
  const social = [
    ["tiktok", "TikTok", "@kazualther", "https://www.tiktok.com/@kazualther", "var(--pink)"],
    ["discord", "Discord", "Gabung server", "https://discord.gg/WdCn2dzGGP", "var(--violet)"],
    ["instagram", "Instagram", "@kazu.png_", "https://www.instagram.com/kazu.png_", "var(--accent)"],
    ["youtube", "YouTube", "@KazuAlther", "https://www.youtube.com/@KazuAlther", "var(--blue)"],
    ["x", "X / Twitter", "@KazuAltr", "https://x.com/KazuAltr", "var(--lime)"],
  ];
  window.KV_SOCIAL = social;
  const $ = (s, r = document) => r.querySelector(s);
  let me = { user: null, profile: null };

  function avatarHtml(p, big) {
    const u = p && p.avatar_url;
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
        nav.map(([h, i, l]) => `<a class="nav-link${navPage === h ? " active" : ""}" href="${cu(h)}" title="${l}">${ico(i)}<span>${l}</span></a>`).join("") +
        `<a class="nav-link hidden" id="nav-admin" href="admin" title="Admin">${ico("admin")}<span>Admin</span></a><a class="nav-link nav-don" href="portal#donate" title="Donate us">${ico("heart")}<span>Donate us</span></a></nav>`;
      main.insertAdjacentHTML("afterbegin",
        `<div class="tb-wrap"><header class="topbar"><div class="tb-l"><span class="tb-ico">${ico(cur[1])}</span><div class="tb-t"><b>${cur[2]}</b><small>${cur[3]}</small></div></div>` +
        `<div class="tb-r"><button class="ibtn lime" id="tk-btn" aria-label="Draw dan login harian" aria-expanded="false" title="Draw"><span class="ico i-token"></span><b class="tk-n" id="tk-n" hidden>0</b></button><button class="ibtn mint" id="clk-btn" aria-label="Tampilkan jam" aria-pressed="false" title="Jam"><span class="ico i-clock"></span></button><a class="ibtn blue" id="tb-acc" href="login" aria-label="Akun">${ico("user")}</a>` +
        `<button class="ibtn" id="tb-menu" aria-label="Menu" aria-expanded="false" aria-haspopup="true"><span class="ico i-menu"></span></button>` +
        `<div class="menu" id="menu" hidden></div></div></header><div class="clock" id="clock" hidden></div><div class="tkpanel" id="tk-panel" hidden></div></div>`);
      main.insertAdjacentHTML("beforeend", footer());
      main.parentNode.insertBefore(app, main);
      app.appendChild(main);
      document.body.insertAdjacentHTML("beforeend",
        `<nav class="bottombar" aria-label="Menu">` +
        nav.map(([h, i, l]) => `<a class="${navPage === h ? "active" : ""}" href="${cu(h)}">${ico(i)}${l}</a>`).join("") + `</nav>`);
      KVLayout.centerBottom();
      KVLayout.mounted = true; window.KVClock && KVClock.init(); window.KVDraw && KVDraw.init();
      $("#to-top").onclick = () => window.scrollTo({ top: 0, behavior: root.getAttribute("data-motion") === "reduced" ? "auto" : "smooth" });
      $("#tb-menu").onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (!e.target.closest("#menu")) toggle(false); });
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
        acc.innerHTML = p && p.avatar_url ? `<img src="${p.avatar_url}" alt="">` : `<b>${init}</b>`;
      }
      // Admin hanya untuk akun pemilik (role admin + email cocok). Pengecekan asli ada di RLS.
      if (KV.isOwner(me.user, p)) {
        $("#nav-admin").classList.remove("hidden");
        const bb = $(".bottombar");
        if (bb && !bb.querySelector("[data-admin]")) { bb.insertAdjacentHTML("beforeend", `<a data-admin class="${page === "admin.html" ? "active" : ""}" href="admin">${ico("admin")}Admin</a>`); KVLayout.centerBottom(); }
      }
      renderMenu();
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
      (u ? `<div class="mi-user">${avatarHtml(p)}<div><b>${(p && p.nickname) || u.email.split("@")[0]}</b><small>${u.email}</small></div></div>` : "") +
      `<a class="mi mi-don" href="portal#donate">${ico("heart")}<span>Donate us<small>Dukung KazuVerse</small></span></a>` +
      `<h4>Tampilan menu</h4>` + sideBtn("full", "Sidebar penuh") + sideBtn("rail", "Sidebar ikon") + sideBtn("hidden", "Sembunyikan sidebar") +
      `<h4>Navigasi</h4><div class="mi-grid">` + nav.map(([h, i, l]) => `<a class="mi${navPage === h ? " on" : ""}" href="${cu(h)}">${ico(i)}${l}</a>`).join("") +
      (window.KV && KV.isOwner(u, p) ? `<a class="mi${page === "admin.html" ? " on" : ""}" href="admin">${ico("admin")}Admin</a>` : "") + `</div>` +
      (page === "index.html" && (ls.getItem("kv-news") === "hidden" || ls.getItem("kv-store") === "hidden") ? `<h4>Beranda</h4>` + (ls.getItem("kv-news") === "hidden" ? `<button class="mi" data-news>Tampilkan Kabar</button>` : "") + (ls.getItem("kv-store") === "hidden" ? `<button class="mi" data-store>Tampilkan Store</button>` : "") : "") +
      `<h4>Akun</h4>` + (u
        ? `<a class="mi" href="settings">${ico("user")}Profil</a><button class="mi" data-out>${ico("out")}Keluar</button>`
        : `<a class="mi" href="login">${ico("user")}Masuk / Daftar</a>`);
    m.querySelectorAll("[data-side]").forEach((b) => (b.onclick = () => {
      set("kv-side", b.dataset.side); root.setAttribute("data-side", b.dataset.side); renderMenu();
    }));
    const nb = m.querySelector("[data-news]"); if (nb) nb.onclick = () => { set("kv-news", "open"); location.reload(); };
    const sb2 = m.querySelector("[data-store]"); if (sb2) sb2.onclick = () => { set("kv-store", "open"); location.reload(); };
    const o = m.querySelector("[data-out]"); if (o) o.onclick = () => KV.signOut();
  }

  function footer() {
    const L = (h, t) => `<li><a href="${cu(h)}">${t}</a></li>`;
    return `<footer class="site-footer">` +
      (SHOW_CTA ? `<div class="ft-cta"><div><h3>Punya proyek atau ide kolaborasi?</h3><p>Kirim pesan, setiap masukan dibaca.</p></div>` +
      `<a class="btn ghost" href="mailto:${EMAIL}">Hubungi kami ${ico("arrow", "arr")}</a></div>` : "") +
      `<div class="ft-body"><div><div class="ft-brand">${tile}KazuVerse</div><p>Wadah karya desain, mini-tools, dan game kartu koleksi oleh Kazu.Png_.</p></div>` +
      `<div><h4>Jelajahi</h4><ul>${L("gallery", "Gallery")}${L("games", "Games")}${L("tools", "Tools")}${L("store", "Store")}${L("portal", "Portal")}</ul></div>` +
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
