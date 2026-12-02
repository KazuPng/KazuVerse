// notif.js v1.7 (notifikasi langganan server + popup) / v1.4 — Notifikasi di topbar (lonceng di samping profil). Bisa dimatikan di Settings (kv-notif = off).
// Isi: kabar update KazuVerse + pengingat hadiah login harian. Status baca disimpan di perangkat (localStorage).
(function () {
  const ls = localStorage, $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Kabar tetap. Tambah entri baru di paling atas tiap rilis.
  const FEED = [
    { id: "upd-1.8", ic: "triquetra", c: "var(--lime)", t: "KazuVerse v1.8", b: "Admin Dashboard lebih lengkap, online live realtime, skeleton loading, dan perbaikan tampilan.", d: "2 Des 2026", h: "about#changelog" },
    { id: "upd-1.7", ic: "triquetra", c: "var(--violet)", t: "KazuVerse v1.7", b: "Admin Dashboard, tier berjangka, dan notifikasi langganan.", d: "2 Des 2026", h: "about#changelog" },
    { id: "upd-1.6", ic: "search", c: "var(--lime)", t: "KazuVerse v1.6", b: "Search All, ID Card pengguna, dan status Online dengan lampu hijau.", d: "2 Des 2026", h: "search" },
    { id: "upd-1.5", ic: "dollar", c: "var(--pink)", t: "KazuVerse v1.5", b: "Menu Information dan Pricing: paket tier Premium dan Legend kini tersedia.", d: "1 Des 2026", h: "pricing" },
    { id: "upd-1.4", ic: "about", c: "var(--lime)", t: "KazuVerse v1.4", b: "Notifikasi, submenu dropdown di sidebar, dan tag tier akun.", d: "1 Des 2026", h: "about#changelog" },
    { id: "upd-1.3", ic: "cart", c: "var(--accent)", t: "KazuVerse v1.3", b: "Kode diskon di Keranjang Store.", d: "1 Des 2026", h: "about#changelog" },
  ];
  let btn, panel, badge, dyn = [], srv = [], ready = false, syncAt = 0;
  const on = () => ls.getItem("kv-notif") !== "off";
  const readSet = () => { try { return new Set(JSON.parse(ls.getItem("kv-notif-read") || "[]")); } catch (e) { return new Set(); } };
  const saveRead = (s) => { try { ls.setItem("kv-notif-read", JSON.stringify([...s].slice(-60))); } catch (e) {} };
  const items = () => dyn.concat(srv, FEED);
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
        `<span class="nt-ic"><span class="ico i-${x.ic}"></span></span><span><b>${esc(x.t)}</b><small>${esc(x.b)}</small><em>${esc(x.d)}</em>${x.cta ? `<span class="nt-cta">${esc(x.cta)}</span>` : ""}</span></${x.act ? "button" : "a"}>`).join("") : `<div class="nt-empty">Belum ada notifikasi.</div>`) +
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
  // ---- v1.7: notifikasi langganan dari server (mulai, berakhir, dicabut) + popup sekali tampil ----
  const TN = { premium: "Premium", legend: "Legend", member: "Member" };
  const fdate = (v) => new Date(v).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const sdate = (v) => new Date(v).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  function mk(n) {
    const T = TN[n.tier] || "Member";
    if (n.kind === "tier_start") return { id: "ntc-" + n.id, sid: n.id, ic: "rank", c: "var(--lime)", t: "Selamat, kamu resmi jadi " + T + "!", b: "Langgananmu sudah aktif. Semua benefit tier " + T + " bisa dipakai sekarang. Terima kasih sudah mendukung KazuVerse!", d: sdate(n.created_at), h: "settings", pb: "Mantap, lanjut!", pi: "rank", pk: "Langganan aktif", chips: [["tier", n.tier], ["Sampai " + fdate(n.ends_at)]], party: 1 };
    if (n.kind === "tier_revoked") return { id: "ntc-" + n.id, sid: n.id, ic: "rank", c: "var(--pink)", t: "Tier kembali ke Member", b: "Admin mengembalikan tier akunmu ke Member. Mau berlangganan lagi dan buka semua benefit-nya?", d: sdate(n.created_at), h: "pricing", cta: "Berlangganan lagi", pb: "Lihat paket", ph: "pricing", pk: "Info akun", chips: [["tier", "member"]] };
    return { id: "ntc-" + n.id, sid: n.id, ic: "rank", c: "var(--pink)", t: "Langganan " + T + " berakhir", b: "Masa langgananmu habis pada " + fdate(n.ends_at) + " dan akunmu kembali ke Member. Perpanjang untuk membuka lagi semua benefit-nya.", d: sdate(n.created_at), h: "pricing", cta: "Berlangganan lagi", pb: "Perpanjang sekarang", ph: "pricing", pk: "Masa berakhir", chips: [["tier", "member"], ["Berakhir " + sdate(n.ends_at)]] };
  }
  const DECO = [["st", "--s:1.3rem;left:9%;top:16%;--k:#fff;--d:2.6s"], ["st", "--s:.9rem;left:22%;top:62%;--k:var(--yellow,#ffd93d);--d:3.1s;--w:.4s"], ["ci", "--s:.7rem;left:14%;top:38%;--k:var(--pink);--d:2.8s;--w:.2s"], ["sq", "--s:.7rem;left:30%;top:12%;--k:var(--blue);--d:3.4s;--w:.7s"],
    ["st", "--s:1.2rem;right:10%;top:20%;--k:#fff;--d:2.9s;--w:.3s"], ["ci", "--s:.8rem;right:22%;top:66%;--k:var(--yellow,#ffd93d);--d:2.7s"], ["sq", "--s:.75rem;right:14%;top:42%;--k:var(--violet);--d:3.2s;--w:.5s"], ["st", "--s:.8rem;right:31%;top:12%;--k:var(--mint);--d:3s;--w:.9s"]];
  function popup(list) {
    const n = list.shift(); if (!n) return;
    const o = document.createElement("div"); o.className = "nt-pop"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    const chips = (n.chips || []).map((c) => c[0] === "tier" ? `<span>${KV.tierTag({ tier: c[1] }, "lg")}</span>` : `<span class="chip">${esc(c[0])}</span>`).join("");
    o.innerHTML = `<div class="box" style="--c:${n.c}"><div class="pb">${DECO.map((d) => `<i class="dc ${d[0]}" style="${d[1]}"></i>`).join("")}<span class="pi"><span class="ico i-${n.pi || "rank"}"></span></span></div>` +
      `<span class="pk">${esc(n.pk || "Info")}</span><h3>${esc(n.t)}</h3><p>${esc(n.b)}</p>${chips ? `<div class="pchips">${chips}</div>` : ""}` +
      `<div class="row"><button class="btn lime" data-go>${esc(n.pb)}</button>${n.ph ? `<button class="btn ghost" data-x>Nanti saja</button>` : ""}</div></div>`;
    const done = (go) => { o.remove(); if (go && n.ph) location.href = n.ph; else popup(list); };
    o.querySelector("[data-go]").onclick = () => done(true);
    const x = o.querySelector("[data-x]"); if (x) x.onclick = () => done(false);
    o.addEventListener("click", (e) => { if (e.target === o) done(false); });
    document.body.appendChild(o); o.querySelector("[data-go]").focus();
    if (n.party && window.KVConfetti) try { KVConfetti(); } catch (e) {}
  }
  async function syncServer(me) {
    if (Date.now() - syncAt < 30000) return; syncAt = Date.now();
    try {
      await sb.rpc("kv_tier_sync");
      const { data, error } = await sb.rpc("kv_my_notices"); if (error || !Array.isArray(data)) return;
      srv = data.map(mk);
      const p = me && me.profile, u = p && p.role !== "admin" && p.tier_until && KV.tierOf(p) !== "member" ? new Date(p.tier_until) : null;
      if (u && u - Date.now() < 3 * 864e5) srv.unshift({ id: "soon-" + u.toISOString().slice(0, 10), ic: "rank", c: "var(--accent)", t: "Langgananmu segera berakhir", b: "Tier " + TN[KV.tierOf(p)] + " berakhir " + fdate(u) + ". Perpanjang agar tidak turun ke Member.", d: "Segera", h: "pricing", cta: "Perpanjang" });
      paintBtn(); paintPanel();
      const fresh = data.filter((n) => !n.seen);
      if (fresh.length) { popup(fresh.map(mk).reverse()); try { await sb.rpc("kv_notice_seen", { p_ids: fresh.map((n) => n.id) }); } catch (e) {} }
    } catch (e) {}
  }
  const KVNotif = (window.KVNotif = {
    init() {
      btn = $("#nt-btn"); panel = $("#nt-panel"); badge = $("#nt-n"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (e.isTrusted && !e.target.closest("#nt-panel,#nt-btn")) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("kv-draw", (e) => fromDraw(e.detail));
      document.addEventListener("kv-auth", (e) => { if (!(e.detail && e.detail.user)) { srv = []; fromDraw(null); } else syncServer(e.detail); });
      document.addEventListener("visibilitychange", () => { if (!document.hidden && window.KVLayout && KVLayout.me && KVLayout.me.user) syncServer(KVLayout.me); });
      addEventListener("storage", (e) => { if (e.key === "kv-notif" || e.key === "kv-notif-read") { paintBtn(); paintPanel(); } });
      if (window.KVDraw && KVDraw.state) fromDraw(KVDraw.state);
      if (window.KVLayout && KVLayout.me && KVLayout.me.user) syncServer(KVLayout.me);
      paintBtn();
    },
    // dipanggil Settings setelah saklar notifikasi diubah
    apply() { paintBtn(); if (on() && panel) paintPanel(); },
  });
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVNotif.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
