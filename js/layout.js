// Navbar (sidebar desktop + bottom bar mobile), topbar, footer, tema. Satu file untuk semua halaman.
(function () {
  const VERSION = "v0.1";
  const items = [
    ["index.html", "home", "Home"], ["gallery.html", "gallery", "Gallery"],
    ["games.html", "games", "Games"], ["tools.html", "tools", "Tools"],
    ["about.html", "about", "About"], ["settings.html", "settings", "Settings"],
  ];
  const page = location.pathname.split("/").pop() || "index.html";

  // tema
  const theme = localStorage.getItem("kv-theme") || "default";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-motion", localStorage.getItem("kv-motion") || "full");

  const ico = (n) => `<span class="ico i-${n}"></span>`;
  const link = (h, i, l, cls) =>
    `<a class="${cls}${page === h ? " active" : ""}" href="${h}">${ico(i)}${l}</a>`;
  const tile = `<span class="logo-tile"><img src="assets/logo.png" alt=""></span>`;
  const themeName = { default: "Playful", light: "Light", dark: "Dark" }[theme] || "Playful";

  window.KVLayout = {
    mount() {
      const main = document.querySelector("main");
      const app = document.createElement("div");
      app.className = "app";
      app.innerHTML =
        `<nav class="sidebar"><a class="logo" href="index.html">${tile}KazuVerse</a>` +
        items.map(([h, i, l]) => link(h, i, l, "nav-link")).join("") +
        `<a id="nav-admin" class="nav-link hidden" href="admin.html">${ico("user")}Admin</a>` +
        `<a class="nav-link" style="margin-top:auto" id="nav-auth" href="login.html">${ico("user")}Login</a></nav>`;
      main.classList.add("main");
      const cur = items.find((x) => x[0] === page) || items[0];
      main.insertAdjacentHTML("afterbegin",
        `<header class="topbar"><div class="tb-l"><span class="tb-ico">${ico(cur[1])}</span>` +
        `<div class="tb-t"><b>${cur[2]}</b><small>KazuVerse · Kazu.Png_</small></div></div>` +
        `<span class="chip"><i></i>Mode ${themeName}</span>` +
        `<a class="iconbtn" href="settings.html" aria-label="Settings">${ico("settings")}</a></header>`);
      main.insertAdjacentHTML("beforeend",
        `<footer class="footer">${tile}<span>KazuVerse ${VERSION} · by Kazu.Png_</span></footer>`);
      main.parentNode.insertBefore(app, main);
      app.appendChild(main);
      document.body.insertAdjacentHTML("beforeend",
        `<nav class="bottombar">` +
        [items[0], items[2], items[3], items[1], items[5]].map(([h, i, l]) => link(h, i, l, "")).join("") +
        `</nav>`);
    },
    async refreshAuth() {
      if (!window.KV || !window.sb) return;
      const user = await KV.getUser();
      const a = document.getElementById("nav-auth");
      if (user && a) { a.innerHTML = `${ico("out")}Logout`; a.href = "#"; a.onclick = (e) => { e.preventDefault(); KV.signOut(); }; }
      const p = user && await KV.getProfile();
      if (p && p.role === "admin") document.getElementById("nav-admin").classList.remove("hidden");
    },
  };
  document.addEventListener("DOMContentLoaded", () => { KVLayout.mount(); KVLayout.refreshAuth(); });
})();
