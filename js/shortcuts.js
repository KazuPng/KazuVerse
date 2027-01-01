// shortcuts.js v1.9.9: pintasan keyboard. Tekan ? untuk daftarnya.
(function () {
  window.KV = window.KV || {};
  if (KV.shortcutsHTML) return;
  const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
  const off = () => { try { return localStorage.getItem("kv-kbd") === "0"; } catch (e) { return false; } };
  const $ = (s) => document.querySelector(s);
  const click = (s) => { const b = $(s); if (b && !b.disabled && b.getClientRects().length) b.click(); };
  const go = (u) => (location.href = u);
  const GO = [["h", "/", "Home"], ["f", "search", "Search All"], ["g", "gallery", "Gallery"], ["m", "games", "Games"], ["d", "games#draw", "Draw Pack"], ["b", "book", "Book"], ["t", "tools", "Tools"], ["r", "remove-bg", "Remove BG"], ["s", "store", "Store"], ["p", "tierlist", "Tierlist"], ["o", "portal", "Portal"], ["c", "community", "Community"], ["i", "information", "Information"], ["a", "about", "About"], ["l", "about#changelog", "Changelog"], ["e", "settings", "Settings"], ["x", "admin", "Admin (khusus pemilik)"]];
  const UI = [["u", "Online User dan teman", () => click("#on-btn")], ["n", "Notifikasi", () => click("#nt-btn")], ["k", "Koin dan login harian", () => click("#tk-btn")], ["j", "Jam", () => click("#clk-btn")], ["m", "Menu", () => click("#tb-menu")], ["t", "Kembali ke atas", () => scrollTo({ top: 0, behavior: "smooth" })]];
  const RB = [["o", "Pilih / ganti gambar", () => { const w = $("#rb-work"); if (w && !w.classList.contains("hidden")) click("#rb-new"); const f = $("#rb-file"); if (f) f.click(); }],
    ["v", "Geser", () => click('[data-t="pan"]')], ["e", "Kuas hapus", () => click('[data-t="erase"]')], ["r", "Kuas pulihkan", () => click('[data-t="restore"]')], ["a", "Auto hapus", () => click('[data-t="auto-del"]')], ["s", "Auto pulihkan", () => click('[data-t="auto-add"]')],
    ["c", "Bandingkan / hasil", () => { const b = $('#rb-view [data-v]:not(.on)'); if (b) click('#rb-view [data-v="' + b.dataset.v + '"]'); }]];
  const kbd = (keys) => keys.map((k) => "<kbd>" + k + "</kbd>").join(" ");
  const table = (title, rows) => `<div><h3>${title}</h3><dl>${rows.map(([keys, label]) => `<div><dt>${label}</dt><dd>${kbd(keys)}</dd></div>`).join("")}</dl></div>`;
  KV.shortcutsHTML = () => `<div class="kbd-grid">${table("Umum", [[["?"], "Daftar shortcut"], [["/"], "Cari"], [["Ctrl", "K"], "Cari (juga di Mac: ⌘ K)"], [["Esc"], "Tutup panel atau jendela"]])}${table("Buka halaman (tekan G lalu huruf)", GO.map(([k, , l]) => [["G", k.toUpperCase()], l]))}${table("Panel dan tombol", UI.map(([k, l]) => [[k.toUpperCase()], l]))}${table("Remove BG", RB.map(([k, l]) => [[k.toUpperCase()], l]).concat([[["Z"], "Mode zoom"], [["+"], "Perbesar"], [["-"], "Perkecil"], [["0"], "Pas layar"], [["Ctrl", "Z"], "Undo"], [["Ctrl", "Y"], "Redo"], [["Ctrl", "S"], "Unduh hasil"]]))}</div><label class="kbd-sw"><input type="checkbox" data-kbd-toggle${off() ? "" : " checked"}> Aktifkan shortcut satu tombol</label>`;
  document.addEventListener("change", (e) => { if (e.target.matches("[data-kbd-toggle]")) try { localStorage.setItem("kv-kbd", e.target.checked ? "1" : "0"); } catch (x) {} });
  const help = () => {
    let d = $("#kbd-dlg");
    if (d) return d.close();
    d = document.createElement("dialog"); d.id = "kbd-dlg"; d.setAttribute("aria-label", "Shortcut keyboard");
    d.innerHTML = `<div class="kbd-head"><h2>Shortcut keyboard</h2><button type="button" class="ibtn" aria-label="Tutup"><span class="xx"></span></button></div>` + KV.shortcutsHTML();
    d.onclick = (e) => { if (e.target === d || e.target.closest(".kbd-head button")) d.close(); };
    d.onclose = () => d.remove();
    document.body.appendChild(d); d.showModal();
  };
  const search = () => { const q = $("#q, main input[type=search]"); if (page === "search" && q) q.focus(); else go("search"); };
  let gAt = 0;
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || e.isComposing) return;
    const k = e.key.toLowerCase(), t = e.target, typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      if (k === "k") { e.preventDefault(); search(); }
      else if (k === "s" && page === "remove-bg" && $("#rb-work:not(.hidden)")) { e.preventDefault(); click("#rb-hd"); }
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "?") { e.preventDefault(); return help(); }
    // jangan ganggu jendela/overlay yang sedang terbuka
    if (off() || $("#kbd-dlg[open]") || document.documentElement.classList.contains("gm-lock") || document.body.style.overflow === "hidden") return;
    if (e.key === "/") { e.preventDefault(); return search(); }
    if (Date.now() - gAt < 1200) {
      gAt = 0; const to = GO.find((x) => x[0] === k);
      if (to) { e.preventDefault(); if (k !== "x" || document.querySelector('a[href="admin"]')) go(to[1]); }
      return;
    }
    if (k === "g") { gAt = Date.now(); return; }
    const hit = (page === "remove-bg" && RB.find((x) => x[0] === k)) || UI.find((x) => x[0] === k);
    if (hit) { e.preventDefault(); hit[hit.length - 1](); }
  });
  addEventListener("load", () => { if (page === "games" && location.hash === "#draw") { const w = $("#draw-wrap"); if (w && w.hidden) $("#open-draw").click(); } });
})();
