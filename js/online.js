// online.js v1.8: status Online LIVE realtime (Supabase Realtime Presence, tanpa polling): masuk/keluar langsung terlihat tanpa jeda.
// v1.6 dasar: lampu hijau di topbar + jumlah online, panel daftar 5 per halaman. Detak (kv_heartbeat) tetap dikirim tiap 45 detik saat tab terlihat
// agar data profil (nickname, tier, foto) tersedia dari server; daftar difilter dengan Presence sehingga yang keluar hilang seketika.
// Cadangan: bila Presence gagal tersambung, angka dan daftar kembali memakai polling server (detak terakhir < 90 detik).
// Keamanan: data profil lewat fungsi server (docs/supabase_v1.6.sql). Presence hanya memuat id; teks pengguna di-escape (KV.esc), URL foto lewat KV.safeUrl.
// Pengguna yang menyembunyikan status tetap terhitung di angka, namanya tidak tampil.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const EVERY = 45000, PER = 5, FETCH = 50, MAXPAGES = 10;
  let btn, panel, nEl, user = null, count = null, timer = 0, ready = false, panelList = null;
  let chan = null, presOn = false, pres = new Set(), chanSeq = 0, syncT = 0, retryT = 0;
  const lists = new Set();

  async function beat() { if (!user || document.hidden) return; try { await sb.rpc("kv_heartbeat"); } catch (e) {} }
  function emit() { document.dispatchEvent(new CustomEvent("kv-online", { detail: { count } })); }
  async function pollCount() {
    if (presOn) return;
    try { const { data, error } = await sb.rpc("kv_online_count"); if (!error && typeof data === "number") { count = data; paintBtn(); emit(); } } catch (e) {}
  }
  function paintBtn() {
    if (!btn) return;
    const n = count == null ? "-" : count > 99 ? "99+" : String(count);
    nEl.textContent = n; btn.classList.toggle("live", !!count);
    btn.setAttribute("aria-label", count == null ? "Pengguna online" : `${count} pengguna online`);
  }
  async function tick() {
    if (document.hidden) return;
    await beat(); await pollCount();
    lists.forEach((l) => { if (!l.el.isConnected) lists.delete(l); else l.load(true); });
  }

  // ---- Realtime Presence ----
  function readPres() { try { return new Set(Object.keys(chan.presenceState())); } catch (e) { return new Set(); } }
  function onSync() {
    if (!chan) return;
    const prev = pres; pres = readPres(); presOn = true; count = pres.size; paintBtn(); emit();
    const joined = [...pres].some((id) => !prev.has(id));
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      lists.forEach((l) => { if (!l.el.isConnected) lists.delete(l); else if (joined) l.load(true); else l.repaint(); });
      // pendatang baru bisa belum punya detak di server: coba sekali lagi
      if (joined) { clearTimeout(retryT); retryT = setTimeout(() => lists.forEach((l) => l.el.isConnected && l.needsMore() && l.load(true)), 1800); }
    }, 120);
  }
  async function trackMe() { if (!chan || !user || document.hidden) return; await beat(); try { await chan.track({ id: user.id, at: Date.now() }); } catch (e) {} }
  function connect() {
    if (chan || !user || !sb.channel) return;
    const my = ++chanSeq;
    chan = sb.channel("kv-online", { config: { presence: { key: user.id } } });
    chan.on("presence", { event: "sync" }, onSync);
    chan.subscribe((status) => {
      if (my !== chanSeq) return;
      if (status === "SUBSCRIBED") trackMe();
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") { presOn = false; pollCount(); lists.forEach((l) => l.el.isConnected && l.repaint()); }
    });
  }
  function disconnect() {
    chanSeq++; clearTimeout(syncT); clearTimeout(retryT);
    if (chan) { try { sb.removeChannel(chan); } catch (e) {} chan = null; }
    presOn = false; pres = new Set(); count = null; paintBtn(); emit();
    lists.forEach((l) => l.el.isConnected && l.repaint());
  }

  // ---- komponen daftar (dipakai panel topbar, Search All, dan Admin) ----
  function avatar(u) {
    const au = KV.safeUrl(u.avatar_url);
    return `<span class="av-wrap"><span class="avatar" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}</span></span>`;
  }
  const skel = (n) => `<div class="ol-list" aria-hidden="true">${Array.from({ length: n }, () => `<div class="ol-i sk-row"><i class="sk sk-av"></i><span class="ol-t"><i class="sk sk-l w60"></i><i class="sk sk-l w40"></i></span><i class="sk sk-pill"></i></div>`).join("")}</div>`;
  function makeList(el, per) {
    const st = { page: 0, rows: null, err: "", seq: 0 };
    const L = { el, load, repaint: () => paint(), needsMore, st };
    // semua baris yang terlihat diambil bertahap, lalu difilter dengan Presence dan dipotong per halaman di sisi klien
    async function fetchAll() {
      let rows = [], visible = 0;
      for (let i = 0; i < MAXPAGES; i++) {
        const d = await KV.rpc("kv_online_list", { p_limit: FETCH, p_offset: i * FETCH });
        rows = rows.concat(d.rows || []); visible = d.visible || rows.length;
        if (rows.length >= visible || !(d.rows || []).length) break;
      }
      return rows;
    }
    function shown() {
      const rows = st.rows || [];
      return presOn ? rows.filter((u) => pres.has(u.id) || u.me) : rows;
    }
    function needsMore() { return presOn && [...pres].some((id) => !(st.rows || []).some((u) => u.id === id)) && (st.rows || []).length < pres.size; }
    async function load(keep) {
      if (!user) { paint(); return; }
      const my = ++st.seq; if (!keep || !st.rows) paint();
      try { const rows = await fetchAll(); if (my !== st.seq) return; st.rows = rows; st.err = ""; }
      catch (e) { if (my !== st.seq) return; st.err = e.message; }
      paint();
    }
    function paint() {
      if (!user) { el.innerHTML = `<div class="tk-box"><h3>Sedang online</h3><p class="muted">Masuk untuk melihat siapa saja yang sedang online.</p><a class="btn lime" href="login">Masuk / Daftar <span class="ico i-arrow arr"></span></a></div>`; return; }
      if (st.err) { el.innerHTML = `<div class="tk-box"><h3>Sedang online</h3><p>${KV.esc(st.err)}</p><button class="btn sm" data-retry>Coba lagi</button></div>`; return; }
      if (!st.rows) { el.innerHTML = `<div class="tk-box ol-box"><div class="tk-row"><div><h3><i class="lamp" aria-hidden="true"></i> Sedang online</h3><small class="muted"><i class="sk sk-l w40" style="display:inline-block;vertical-align:middle"></i></small></div></div>${skel(Math.min(per, 3))}</div>`; return; }
      const all = shown(), total = presOn ? pres.size : count != null ? count : all.length;
      const pages = Math.max(1, Math.ceil(all.length / per)); if (st.page > pages - 1) st.page = pages - 1;
      const rows = all.slice(st.page * per, st.page * per + per), hid = Math.max(0, total - all.length);
      el.innerHTML = `<div class="tk-box ol-box"><div class="tk-row"><div><h3><i class="lamp" aria-hidden="true"></i> Sedang online</h3><small class="muted">${total} online${hid ? ` · ${hid} menyembunyikan status` : ""}${presOn ? " · live" : ""}</small></div></div>` +
        (rows.length ? `<div class="ol-list">${rows.map((u) => `<button type="button" class="ol-i" data-u="${KV.esc(u.id)}">${avatar(u)}<span class="ol-t"><b>${KV.esc(u.nickname)}${u.me ? ' <em class="ol-me">kamu</em>' : ""}</b><small>${KV.esc(u.code)}</small></span>${KV.tierTag({ tier: u.tier })}</button>`).join("")}</div>` : `<div class="nt-empty">Belum ada yang tampil online.</div>`) +
        `<div class="bk-nav ol-nav"><button class="ibtn" data-prev aria-label="Halaman sebelumnya"${st.page ? "" : " disabled"}><span class="ico i-arrow r180"></span></button><span class="cap">Halaman ${st.page + 1} / ${pages}</span><button class="ibtn" data-next aria-label="Halaman berikutnya"${st.page < pages - 1 ? "" : " disabled"}><span class="ico i-arrow"></span></button></div></div>`;
    }
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-prev],[data-next],[data-u],[data-retry]"); if (!t) return;
      if (t.hasAttribute("data-retry")) return load();
      if (t.hasAttribute("data-prev")) { if (st.page > 0) { st.page--; paint(); } return; }
      if (t.hasAttribute("data-next")) { st.page++; paint(); return; }
      const id = t.dataset.u; if (UUID.test(id) && window.KVCard) KVCard.open(id);
    });
    lists.add(L); paint(); return L;
  }

  function toggle(force) {
    if (!panel) return;
    const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (open) {
      ["#tk-panel", "#nt-panel"].forEach((q) => { const p = $(q); if (p && !p.hidden) { const b = $(q === "#tk-panel" ? "#tk-btn" : "#nt-btn"); b && b.click(); } });
      const cb = $("#clk-btn"); if (cb && cb.getAttribute("aria-pressed") === "true") cb.click();
      if (!panelList) panelList = makeList(panel, PER);
      panelList.st.page = 0; panelList.load(true);
    }
  }

  const KVOnline = (window.KVOnline = {
    get count() { return count; },
    get live() { return presOn; },
    listInto(el, per) { const l = makeList(el, per || PER); l.load(); return l; },
    init() {
      btn = $("#on-btn"); panel = $("#on-panel"); nEl = $("#on-n"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (e.isTrusted && !e.target.closest("#on-panel,#on-btn,.idc-ov")) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) { if (chan) try { chan.untrack(); } catch (e) {} return; }
        tick(); trackMe();
      });
      document.addEventListener("kv-auth", (e) => {
        const u = e.detail && e.detail.user;
        if (u && user && u.id === user.id) { tick(); return; }
        user = u || null;
        if (user) { connect(); tick(); } else { disconnect(); tick(); }
      });
      addEventListener("pagehide", () => { if (chan) try { chan.untrack(); } catch (e) {} });
      addEventListener("online", () => { if (user && !presOn) { disconnect(); connect(); } });
      if (window.KVLayout && KVLayout.me && KVLayout.me.user) user = KVLayout.me.user;
      paintBtn(); if (user) connect(); tick(); timer = setInterval(tick, EVERY);
    },
  });
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVOnline.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
