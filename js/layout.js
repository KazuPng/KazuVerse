// Navbar (sidebar desktop + bottom bar mobile), footer, tema. Satu file untuk semua halaman.
(function () {
  const VERSION = "v0.1";
  const items = [
    ["index.html", "🏠", "Home"], ["gallery.html", "🖼️", "Gallery"],
    ["games.html", "🎴", "Games"], ["tools.html", "🛠️", "Tools"],
    ["about.html", "ℹ️", "About"], ["settings.html", "⚙️", "Settings"],
  ];
  const page = location.pathname.split("/").pop() || "index.html";

  // tema
  const theme = localStorage.getItem("kv-theme") || "default";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-motion", localStorage.getItem("kv-motion") || "full");

  const link = (h, i, l, cls) =>
    `<a class="${cls}${page === h ? " active" : ""}" href="${h}"><span>${i}</span>${l}</a>`;

  window.KVLayout = {
    mount() {
      const main = document.querySelector("main");
      const app = document.createElement("div");
      app.className = "app";
      app.innerHTML =
        `<nav class="sidebar"><a class="logo" href="index.html">KazuVerse</a>` +
        items.map(([h, i, l]) => link(h, i, l, "nav-link")).join("") +
        `<a id="nav-admin" class="nav-link hidden" href="admin.html"><span>👑</span>Admin</a>` +
        `<a class="nav-link" style="margin-top:auto" id="nav-auth" href="login.html"><span>🔑</span>Login</a></nav>`;
      main.classList.add("main");
      main.insertAdjacentHTML("beforeend",
        `<footer class="footer">KazuVerse ${VERSION} · by Kazu.Png_</footer>`);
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
      if (user && a) { a.innerHTML = "<span>🚪</span>Logout"; a.href = "#"; a.onclick = (e) => { e.preventDefault(); KV.signOut(); }; }
      const p = user && await KV.getProfile();
      if (p && p.role === "admin") document.getElementById("nav-admin").classList.remove("hidden");
    },
  };
  document.addEventListener("DOMContentLoaded", () => { KVLayout.mount(); KVLayout.refreshAuth(); });
})();
