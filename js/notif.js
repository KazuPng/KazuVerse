// notif.js v1.9 — Notifikasi di topbar (lonceng). Sumber: (1) kabar tetap rilis, (2) pengingat hadiah login, (3) catatan lokal perangkat (hasil Draw, klaim login),
// (4) notifikasi langganan server (v1.7), (5) inbox server v1.9: broadcast admin, permintaan dan penerimaan teman (docs/supabase_v1.9.sql).
// Status baca disimpan di perangkat (localStorage) dan, untuk inbox server, juga dikirim ke server. Catatan lokal tidak pernah dikirim ke server.
// Keamanan: semua teks di-escape; tautan dari server hanya boleh relatif (tanpa skema/domain) dan lolos regex safeLink.
(function () {
  const ls = localStorage, $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeLink = (h) => (typeof h === "string" && /^[a-z0-9_./#?=&-]{1,120}$/i.test(h) && !/^\/\//.test(h) && !/^\./.test(h) ? h : "");
  // Kabar tetap. Tambah entri baru di paling atas tiap rilis.
  const FEED = [
    { id: "upd-1.9.9", ic: "about", c: "var(--lime)", t: "KazuVerse v1.9.9", b: "Shortcut keyboard dan keamanan yang lebih ketat.", d: "31 Des 2026", h: "about#changelog" },
    { id: "upd-1.9.8", ic: "about", c: "var(--lime)", t: "KazuVerse v1.9.8", b: "Loader dan kapsul kartu menu tampil lebih rapi.", d: "30 Des 2026", h: "about#changelog" },
    { id: "upd-1.9.7", ic: "about", c: "var(--lime)", t: "KazuVerse v1.9.7", b: "Maskot loading, kapsul kegunaan di kartu menu, dan konten yang lebih mudah diperbarui.", d: "29 Des 2026", h: "about#changelog" },
    { id: "upd-1.9", ic: "friend", c: "var(--mint)", t: "KazuVerse v1.9", b: "Online User dengan Teman, notifikasi hasil draw dan broadcast admin, serta loading global.", d: "3 Des 2026", h: "about#changelog" },
    { id: "upd-1.8", ic: "triquetra", c: "var(--lime)", t: "KazuVerse v1.8", b: "Admin Dashboard lebih lengkap, online live realtime, skeleton loading, dan perbaikan tampilan.", d: "2 Des 2026", h: "about#changelog" },
    { id: "upd-1.7", ic: "triquetra", c: "var(--violet)", t: "KazuVerse v1.7", b: "Admin Dashboard, tier berjangka, dan notifikasi langganan.", d: "2 Des 2026", h: "about#changelog" },
    { id: "upd-1.6", ic: "search", c: "var(--lime)", t: "KazuVerse v1.6", b: "Search All, ID Card pengguna, dan status Online dengan lampu hijau.", d: "2 Des 2026", h: "search" },
    { id: "upd-1.5", ic: "dollar", c: "var(--pink)", t: "KazuVerse v1.5", b: "Menu Information dan Pricing: paket tier Premium dan Legend kini tersedia.", d: "1 Des 2026", h: "tierlist" },
    { id: "upd-1.4", ic: "about", c: "var(--lime)", t: "KazuVerse v1.4", b: "Notifikasi, submenu dropdown di sidebar, dan tag tier akun.", d: "1 Des 2026", h: "about#changelog" },
    { id: "upd-1.3", ic: "cart", c: "var(--accent)", t: "KazuVerse v1.3", b: "Kode diskon di Keranjang Store.", d: "1 Des 2026", h: "about#changelog" },
  ];
  let soon = null, btn, panel, badge, dyn = [], srv = [], inb = [], loc = [], ready = false, syncAt = 0, tab = "all", inbAt = 0;
  const LOC = "kv-notif-local", ORD = ["MYTH", "LGND", "UR", "SR", "R", "U", "C"];
  const on = () => ls.getItem("kv-notif") !== "off";
  const readSet = () => { try { return new Set(JSON.parse(ls.getItem("kv-notif-read") || "[]")); } catch (e) { return new Set(); } };
  const saveRead = (s) => { try { ls.setItem("kv-notif-read", JSON.stringify([...s].slice(-250))); } catch (e) {} };
  const loadLoc = () => { try { return (JSON.parse(ls.getItem(LOC) || "[]") || []).filter((x) => x && typeof x.id === "string" && typeof x.t === "string").slice(0, 40); } catch (e) { return []; } };
  const saveLoc = () => { try { ls.setItem(LOC, JSON.stringify(loc.slice(0, 40))); } catch (e) {} };
  loc = loadLoc();
  const ago = (ts) => { const s = Math.max(0, (Date.now() - ts) / 1000); return s < 60 ? "Baru saja" : s < 3600 ? Math.floor(s / 60) + " mnt lalu" : s < 86400 ? Math.floor(s / 3600) + " jam lalu" : Math.floor(s / 86400) + " hari lalu"; };
  const items = () => dyn.concat(soon ? [soon] : [], loc.concat(srv, inb).sort((a, b) => (b.ts || 0) - (a.ts || 0)), FEED);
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
    const r = readSet(), all = items(), n = all.filter((x) => !r.has(x.id)).length, list = tab === "unread" ? all.filter((x) => !r.has(x.id)) : all;
    const hasLoc = loc.length > 0;
    const row = (x) => {
      const inner = `<span class="nt-ic"><span class="ico i-${esc(x.ic)}"></span></span><span><b>${esc(x.t)}</b>${x.b ? `<small>${esc(x.b)}</small>` : ""}${x.det && x.det.length ? `<span class="nt-det">${x.det.map((d) => `<span>${esc(d)}</span>`).join("")}</span>` : ""}<em>${esc(x.ts ? ago(x.ts) : x.d)}</em>${x.cta ? `<span class="nt-cta">${esc(x.cta)}</span>` : ""}</span>`;
      const at = `class="nt-i${r.has(x.id) ? "" : " unread"}" data-id="${esc(x.id)}"${x.act ? ` data-act="${esc(x.act)}"` : ""}${x.sid ? ` data-sid="${esc(x.sid)}"` : ""}${x.src ? ` data-src="${esc(x.src)}"` : ""} style="--c:${esc(x.c)}"`;
      return x.act || !x.h ? `<button type="button" ${at}>${inner}</button>` : `<a href="${esc(x.h)}" ${at}>${inner}</a>`;
    };
    panel.innerHTML =
      `<div class="tk-box"><div class="tk-row"><div><h3>Notifikasi</h3><small class="muted">${n ? n + " belum dibaca" : "Semua sudah dibaca"}</small></div>` +
      `<button class="btn sm" id="nt-all"${n ? "" : " disabled"}>Tandai dibaca</button></div>` +
      `<div class="nt-tabs" role="tablist"><button type="button" data-t="all" class="${tab === "all" ? "on" : ""}">Semua</button><button type="button" data-t="unread" class="${tab === "unread" ? "on" : ""}">Belum dibaca${n ? " (" + n + ")" : ""}</button>${hasLoc ? '<button type="button" id="nt-clr" style="margin-left:auto" title="Hapus catatan pack dan klaim di perangkat ini">Bersihkan</button>' : ""}</div>` +
      `<div class="nt-list">` + (list.length ? list.map(row).join("") : `<div class="nt-empty">${tab === "unread" ? "Tidak ada yang belum dibaca." : "Belum ada notifikasi."}</div>`) +
      `</div><small class="muted"><a href="settings#tampilan">Atur notifikasi di Settings</a></small></div>`;
    $("#nt-all", panel).onclick = () => { const s = readSet(), ids = []; items().forEach((x) => { s.add(x.id); if (x.src === "inb" && x.sid) ids.push(x.sid); }); saveRead(s); markServer(ids); paintBtn(); paintPanel(); };
    panel.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { tab = b.dataset.t; paintPanel(); }));
    const cl = $("#nt-clr", panel); if (cl) cl.onclick = () => { loc = []; saveLoc(); paintBtn(); paintPanel(); };
    panel.querySelectorAll(".nt-i").forEach((el) => (el.onclick = (e) => {
      const s = readSet(); s.add(el.dataset.id); saveRead(s); paintBtn();
      if (el.dataset.src === "inb" && el.dataset.sid) markServer([el.dataset.sid]);
      if (el.dataset.act === "tk") { toggle(false); const t = $("#tk-btn"); t && t.click(); }
      else if (el.dataset.act === "fr") { toggle(false); window.KVOnline && KVOnline.open("friends"); }
      else paintPanel();
    }));
  }
  function toggle(force) {
    if (!panel) return;
    const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (open) { const tk = $("#tk-panel"); if (tk && !tk.hidden) { const b = $("#tk-btn"); b && b.click(); } const cb = $("#clk-btn"); if (cb && cb.getAttribute("aria-pressed") === "true") cb.click(); paintPanel(); loadInbox(); }
  }
  function fromDraw(st) {
    dyn = [];
    if (st && st.can_claim) dyn.push({ id: "claim-" + st.next_day + "-" + new Date().toDateString(), ic: "token", c: "var(--pink)", t: "Hadiah login harian siap", b: "Klaim hari " + st.next_day + " sekarang agar rentetan tidak putus.", d: "Hari ini", act: "tk" });
    paintBtn(); paintPanel();
  }

  // ---- catatan lokal: hasil Draw, klaim login, dll. Banyak kartu dalam satu Draw = satu notifikasi ----
  function push(n) {
    if (!n || !n.t) return;
    const ts = Date.now(), id = "loc-" + ts.toString(36) + Math.random().toString(36).slice(2, 6);
    loc.unshift({ id, ic: /^[a-z0-9-]{1,20}$/.test(n.ic || "") ? n.ic : "bell", c: n.c || "var(--accent)", t: String(n.t).slice(0, 90), b: String(n.b || "").slice(0, 220), det: (n.det || []).slice(0, 10).map((x) => String(x).slice(0, 40)), h: safeLink(n.h), ts, src: "loc" });
    loc = loc.slice(0, 40); saveLoc(); paintBtn(); paintPanel();
  }
  function drawSummary(packName, lists) {
    const cards = (lists || []).flat().filter(Boolean); if (!cards.length) return;
    const cnt = {}; cards.forEach((c) => { cnt[c.rarity] = (cnt[c.rarity] || 0) + 1; });
    const best = ORD.find((r) => cnt[r]) || cards[0].rarity, bc = cards.find((c) => c.rarity === best) || cards[0];
    const packs = lists.length, hi = ORD.indexOf(best) <= 2;
    push({ ic: "cards", c: hi ? "var(--yellow, #ffd93d)" : "var(--pink)", t: `Hasil Buka Pack · ${packName || "Pack"}`, b: `${cards.length} kartu dari ${packs} pack masuk ke Binder. Terbaik: ${bc.name || "Kartu"} (${best}).`, det: ORD.filter((r) => cnt[r]).map((r) => `${r} ×${cnt[r]}`), h: "book" });
  }

  // ---- v1.7: notifikasi langganan dari server (mulai, berakhir, dicabut) + popup sekali tampil ----
  const TN = { premium: "Premium", legend: "Legend", member: "Member" };
  const fdate = (v) => KV.fdt(v);
  const sdate = (v) => new Date(v).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  function mk(n, nick) {
    const T = TN[n.tier] || "Member", ts = Date.parse(n.created_at) || Date.now(), nm = nick || "Sobat Kazu";
    const base = { id: "ntc-" + n.id, sid: n.id, ic: "rank", ts, d: sdate(n.created_at) };
    if (n.kind === "tier_start") return { ...base, c: "var(--lime)", t: "Langganan " + T + " aktif", b: (KV.isPerm(n.ends_at) ? "Aktif permanen." : "Aktif sampai " + fdate(n.ends_at) + ".") + " Semua benefit " + T + " sudah terbuka.", h: "settings", pb: "Lihat benefit", ph: "information", px: "Tutup", pk: "Langganan aktif", pt: "Selamat bergabung di " + T + ", " + nm + "!", pbody: (KV.isPerm(n.ends_at) ? "Langgananmu sudah aktif permanen." : "Langgananmu sudah aktif sampai " + fdate(n.ends_at) + ".") + " Semua benefit " + T + " kini terbuka. Terima kasih sudah mendukung KazuVerse!", chips: [["tier", n.tier], [KV.isPerm(n.ends_at) ? "Permanen" : "Sampai " + KV.fdt(n.ends_at, 1)]], party: 1 };
    if (n.kind === "tier_revoked") return { ...base, c: "var(--pink)", t: "Tier dikembalikan ke Member", b: "Admin mengembalikan tier akunmu ke Member.", h: "tierlist", cta: "Berlangganan lagi", pb: "Lihat paket", ph: "tierlist", px: "Nanti saja", pk: "Perubahan tier", pt: "Tier akunmu kembali ke Member", pbody: "Halo " + nm + ", admin telah mengembalikan tier akunmu ke Member. Koleksi dan datamu tetap aman. Kamu bisa berlangganan lagi kapan saja, atau hubungi admin bila ada yang keliru.", chips: [["tier", "member"]] };
    return { ...base, c: "var(--pink)", t: "Langganan " + T + " berakhir", b: "Habis pada " + fdate(n.ends_at) + ". Akunmu kembali ke Member.", h: "tierlist", cta: "Berlangganan lagi", pb: "Perpanjang sekarang", ph: "tierlist", px: "Nanti saja", pk: "Masa langganan berakhir", pt: "Langgananmu " + T + " telah berakhir", pbody: "Terima kasih sudah bersama KazuVerse, " + nm + ". Akunmu kembali ke Member sejak " + fdate(n.ends_at) + ". Perpanjang kapan saja untuk membuka lagi semua benefit " + T + ".", chips: [["tier", "member"], ["Berakhir " + KV.fdt(n.ends_at, 1)]] };
  }
  const DECO = [["st", "--s:1.3rem;left:9%;top:16%;--k:#fff;--d:2.6s"], ["st", "--s:.9rem;left:22%;top:66%;--k:#ffd93d;--d:3.1s;--w:.4s"], ["ci", "--s:.7rem;left:14%;top:42%;--k:var(--pink);--d:2.8s;--w:.2s"], ["sq", "--s:.7rem;left:30%;top:12%;--k:var(--blue);--d:3.4s;--w:.7s"],
    ["st", "--s:1.2rem;right:10%;top:20%;--k:#fff;--d:2.9s;--w:.3s"], ["ci", "--s:.8rem;right:22%;top:70%;--k:#ffd93d;--d:2.7s"], ["sq", "--s:.75rem;right:14%;top:46%;--k:var(--violet);--d:3.2s;--w:.5s"], ["st", "--s:.8rem;right:31%;top:12%;--k:var(--mint);--d:3s;--w:.9s"]];
  function popup(list, me) {
    const n = list.shift(); if (!n) return;
    const p = me && me.profile, au = window.KV && p ? KV.safeUrl(p.avatar_url) : "";
    const o = document.createElement("div"); o.className = "nt-pop"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    const chips = (n.chips || []).map((c) => c[0] === "tier" ? `<span>${KV.tierTag({ tier: c[1] }, "lg")}</span>` : `<span class="chip">${esc(c[0])}</span>`).join("");
    o.innerHTML = `<div class="box" style="--c:${esc(n.c)}"><div class="np-hero">${DECO.map((d) => `<i class="np-d ${d[0]}" style="${d[1]}"></i>`).join("")}` +
      `<span class="np-av" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}<span class="np-ic"><span class="ico i-${esc(n.pi || n.ic || "rank")}"></span></span></span></div>` +
      `<span class="np-tag">${esc(n.pk || "Info")}</span><h3>${esc(n.pt || n.t)}</h3><p>${esc(n.pbody || n.b)}</p>${chips ? `<div class="np-chips">${chips}</div>` : ""}` +
      `<div class="row"><button class="btn lime" data-go>${esc(n.pb || "Oke")}</button>${n.ph || n.px ? `<button class="btn ghost" data-x>${esc(n.px || "Tutup")}</button>` : ""}</div></div>`;
    const done = (go) => { o.remove(); if (go && n.ph) location.href = n.ph; else popup(list, me); };
    o.querySelector("[data-go]").onclick = () => done(!!n.ph);
    const x = o.querySelector("[data-x]"); if (x) x.onclick = () => done(false);
    o.addEventListener("click", (e) => { if (e.target === o) done(false); });
    document.body.appendChild(o); o.querySelector("[data-go]").focus();
  }
  // pengingat langganan hampir habis, berdasarkan jam berakhir sebenarnya: tahap 3 hari, 1 hari, 1 jam (id berubah per tahap sehingga muncul lagi sebagai belum dibaca)
  function calcSoon(me) {
    const p = me && me.profile; soon = null;
    if (!p || p.role === "admin" || !p.tier_until || KV.tierOf(p) === "member") return;
    const u = new Date(p.tier_until), ms = u - Date.now(); if (!(ms > 0) || ms > 3 * 864e5) return;
    const stage = ms <= 36e5 ? "1h" : ms <= 864e5 ? "1d" : "3d", id = "soon-" + u.toISOString() + "-" + stage;
    soon = { id, ic: "clock", c: stage === "3d" ? "var(--accent)" : "#ffb300", t: stage === "1h" ? "Langgananmu berakhir kurang dari 1 jam lagi" : "Langgananmu segera berakhir", b: TN[KV.tierOf(p)] + " · " + KV.leftText(p.tier_until) + ". Perpanjang agar tidak turun ke Member.", d: "Segera", ts: Date.now(), h: "tierlist", cta: "Perpanjang", src: "srv" };
    try { const seen = JSON.parse(ls.getItem("kv-soon-seen") || "[]"); if (!seen.includes(id)) { seen.push(id); ls.setItem("kv-soon-seen", JSON.stringify(seen.slice(-20))); KV.toast("Langgananmu berakhir " + KV.fdt(u, 1)); } } catch (e) {}
  }
  async function syncServer(me) {
    if (Date.now() - syncAt < 30000) return; syncAt = Date.now();
    const nick = me && me.profile && me.profile.nickname;
    try {
      await sb.rpc("kv_tier_sync");
      const { data, error } = await sb.rpc("kv_my_notices"); if (error || !Array.isArray(data)) return;
      srv = data.map((n) => ({ ...mk(n, nick), src: "srv" }));
      calcSoon(me);
      paintBtn(); paintPanel();
      const fresh = data.filter((n) => !n.seen);
      if (fresh.length) { popup(fresh.map((n) => mk(n, nick)).reverse(), me); try { await sb.rpc("kv_notice_seen", { p_ids: fresh.map((n) => n.id) }); } catch (e) {} }
    } catch (e) {}
  }

  // ---- v1.9: inbox server (broadcast admin, permintaan teman) ----
  const LV = { info: ["bell", "var(--blue)", "Pengumuman"], update: ["triquetra", "var(--lime)", "Update"], promo: ["dollar", "var(--pink)", "Promo"], warning: ["help", "#ffb300", "Penting"] };
  function mkInb(n) {
    const a = n.actor || {}, id = "inb-" + n.id, ts = Date.parse(n.created_at) || Date.now();
    if (n.kind === "friend_request") return { id, sid: n.id, src: "inb", ic: "friend", c: "var(--mint)", t: n.title, b: n.body, ts, act: "fr", cta: "Buka Teman Anda" };
    if (n.kind === "friend_accept") return { id, sid: n.id, src: "inb", ic: "friend", c: "var(--lime)", t: n.title, b: n.body, ts, act: "fr" };
    const l = LV[n.level] || LV.info, h = safeLink(n.link);
    return { id, sid: n.id, src: "inb", ic: l[0], c: l[1], t: n.title, b: n.body, ts, h, popup: !!n.popup, level: n.level, label: l[2], read: !!n.read };
  }
  let inbBusy = false;
  async function loadInbox(force) {
    if (inbBusy || !(window.KVLayout && KVLayout.me && KVLayout.me.user)) return;
    if (!force && Date.now() - inbAt < 15000) return; inbAt = Date.now(); inbBusy = true;
    try {
      const { data, error } = await sb.rpc("kv_inbox_list"); if (error || !Array.isArray(data)) return;
      const first = !inb.length, known = new Set(inb.map((x) => x.sid));
      inb = data.map(mkInb);
      // sinkronkan status baca dari server
      const s = readSet(); data.forEach((n) => { if (n.read) s.add("inb-" + n.id); }); saveRead(s);
      paintBtn(); paintPanel();
      // popup untuk broadcast penting yang belum dibaca; teman baru lewat toast
      const r = readSet(), pops = inb.filter((x) => x.popup && !r.has(x.id));
      if (pops.length) { const me = KVLayout.me; popup(pops.reverse().map((x) => ({ ...x, pk: x.label, pt: x.t, pbody: x.b, pb: x.h ? "Buka" : "Oke", ph: x.h || "", px: "Tutup" })), me); const ids = pops.map((x) => x.sid); markServer(ids); const s2 = readSet(); pops.forEach((x) => s2.add(x.id)); saveRead(s2); paintBtn(); }
      if (!first) data.filter((n) => !known.has(n.id) && !n.read && (n.kind === "friend_request" || n.kind === "friend_accept")).forEach((n) => KV.toast(n.title));
    } catch (e) {} finally { inbBusy = false; }
  }
  async function markServer(ids) { ids = (ids || []).map(Number).filter((x) => Number.isInteger(x) && x > 0); if (!ids.length) return; try { await sb.rpc("kv_inbox_read", { p_ids: ids }); } catch (e) {} }

  const KVNotif = (window.KVNotif = {
    init() {
      btn = $("#nt-btn"); panel = $("#nt-panel"); badge = $("#nt-n"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (e.isTrusted && !KV.inside(e, "#nt-panel,#nt-btn")) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("kv-draw", (e) => fromDraw(e.detail));
      document.addEventListener("kv-auth", (e) => { if (!(e.detail && e.detail.user)) { srv = []; inb = []; fromDraw(null); } else { syncServer(e.detail); loadInbox(true); } });
      document.addEventListener("visibilitychange", () => { if (!document.hidden && window.KVLayout && KVLayout.me && KVLayout.me.user) { syncServer(KVLayout.me); loadInbox(); } });
      addEventListener("storage", (e) => { if (e.key === "kv-notif" || e.key === "kv-notif-read" || e.key === LOC) { if (e.key === LOC) loc = loadLoc(); paintBtn(); paintPanel(); } });
      if (window.KVDraw && KVDraw.state) fromDraw(KVDraw.state);
      if (window.KVLayout && KVLayout.me && KVLayout.me.user) { syncServer(KVLayout.me); loadInbox(true); }
      setInterval(() => { if (document.hidden) return; loadInbox(); if (window.KVLayout && KVLayout.me && KVLayout.me.user) { const o = soon && soon.id; calcSoon(KVLayout.me); if ((soon && soon.id) !== o) { paintBtn(); paintPanel(); } } }, 60000);
      paintBtn();
    },
    // dipanggil Settings setelah saklar notifikasi diubah
    apply() { paintBtn(); if (on() && panel) paintPanel(); },
    push, drawSummary, refresh(force) { return loadInbox(force); },
  });
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVNotif.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
