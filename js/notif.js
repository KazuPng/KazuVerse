// notif.js v1.4 — Notifikasi di topbar (lonceng di samping profil). Bisa dimatikan di Settings (kv-notif = off).
// Isi: kabar update KazuVerse + pengingat hadiah login harian. Status baca disimpan di perangkat (localStorage).
(function () {
  const ls = localStorage, $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Kabar tetap. Tambah entri baru di paling atas tiap rilis.
  const FEED = [
    { id: "upd-1.6", ic: "search", c: "var(--lime)", t: "KazuVerse v1.6", b: "Search All, ID Card pengguna, dan status Online dengan lampu hijau.", d: "2 Des 2026", h: "search" },
    { id: "upd-1.5", ic: "dollar", c: "var(--pink)", t: "KazuVerse v1.5", b: "Menu Information dan Pricing: paket tier Premium dan Legend kini tersedia.", d: "1 Des 2026", h: "pricing" },
    { id: "upd-1.4", ic: "about", c: "var(--lime)", t: "KazuVerse v1.4", b: "Notifikasi, submenu dropdown di sidebar, dan tag tier akun.", d: "1 Des 2026", h: "about#changelog" },
    { id: "upd-1.3", ic: "cart", c: "var(--accent)", t: "KazuVerse v1.3", b: "Kode diskon di Keranjang Store.", d: "1 Des 2026", h: "about#changelog" },
  ];
  let btn, panel, badge, dyn = [], ready = false;
  const on = () => ls.getItem("kv-notif") !== "off";
  const readSet = () => { try { return new Set(JSON.parse(ls.getItem("kv-notif-read") || "[]")); } catch (e) { return new Set(); } };
  const saveRead = (s) => { try { ls.setItem("kv-notif-read", JSON.stringify([...s].slice(-60))); } catch (e) {} };
  const items = () => dyn.concat(FEED);
  const unread = () => { const r = readSet(); return items().filter((x) => !r.has(x.id)).length; };

  function paintBtn() {
    if (!btn) return;
    btn.hidden = !on();
    if (!on()) { if (panel) panel.hidden = true; return; }
    const n = unread();
    badge.hidden = !n; badge.textContent = n > 9 ? "9+" : n;
    btn.classList.toggle("has", n > 0);
    btn.setAttribute("aria-label", n ? `Notifikasi, ${n} belum dibaca` : "Notifikasi");
  }
  function paintPanel() {
    if (!panel || panel.hidden) return;
    const r = readSet(), list = items(), n = list.filter((x) => !r.has(x.id)).length;
    panel.innerHTML =
      `<div class="tk-box"><div class="tk-row"><div><h3>Notifikasi</h3><small class="muted">${n ? n + " belum dibaca" : "Semua sudah dibaca"}</small></div>` +
      `<button class="btn sm" id="nt-all"${n ? "" : " disabled"}>Tandai dibaca</button></div>` +
      `<div class="nt-list">` + (list.length ? list.map((x) =>
        `<${x.act ? "button type=\"button\"" : "a href=\"" + esc(x.h) + "\""} class="nt-i${r.has(x.id) ? "" : " unread"}" data-id="${esc(x.id)}"${x.act ? ` data-act="${x.act}"` : ""} style="--c:${x.c}">` +
        `<span class="nt-ic"><span class="ico i-${x.ic}"></span></span><span><b>${esc(x.t)}</b><small>${esc(x.b)}</small><em>${esc(x.d)}</em></span></${x.act ? "button" : "a"}>`).join("") : `<div class="nt-empty">Belum ada notifikasi.</div>`) +
      `</div><small class="muted"><a href="settings#tampilan">Atur notifikasi di Settings</a></small></div>`;
    $("#nt-all", panel).onclick = () => { const s = readSet(); items().forEach((x) => s.add(x.id)); saveRead(s); paintBtn(); paintPanel(); };
    panel.querySelectorAll(".nt-i").forEach((el) => (el.onclick = () => {
      const s = readSet(); s.add(el.dataset.id); saveRead(s); paintBtn();
      if (el.dataset.act === "tk") { toggle(false); const t = $("#tk-btn"); t && t.click(); } else paintPanel();
    }));
  }
  function toggle(force) {
    if (!panel) return;
    const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (open) { const tk = $("#tk-panel"); if (tk && !tk.hidden) { const b = $("#tk-btn"); b && b.click(); } const cb = $("#clk-btn"); if (cb && cb.getAttribute("aria-pressed") === "true") cb.click(); paintPanel(); }
  }
  function fromDraw(st) {
    dyn = [];
    if (st && st.can_claim) dyn.push({ id: "claim-" + st.next_day + "-" + new Date().toDateString(), ic: "token", c: "var(--pink)", t: "Hadiah login harian siap", b: "Klaim hari " + st.next_day + " sekarang agar rentetan tidak putus.", d: "Hari ini", act: "tk" });
    paintBtn(); paintPanel();
  }
  const KVNotif = (window.KVNotif = {
    init() {
      btn = $("#nt-btn"); panel = $("#nt-panel"); badge = $("#nt-n"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (e.isTrusted && !e.target.closest("#nt-panel,#nt-btn")) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("kv-draw", (e) => fromDraw(e.detail));
      document.addEventListener("kv-auth", (e) => { if (!(e.detail && e.detail.user)) fromDraw(null); });
      addEventListener("storage", (e) => { if (e.key === "kv-notif" || e.key === "kv-notif-read") { paintBtn(); paintPanel(); } });
      if (window.KVDraw && KVDraw.state) fromDraw(KVDraw.state);
      paintBtn();
    },
    // dipanggil Settings setelah saklar notifikasi diubah
    apply() { paintBtn(); if (on() && panel) paintPanel(); },
  });
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVNotif.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
