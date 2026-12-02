// online.js v1.6: status Online. Lampu hijau berdenyut di topbar + jumlah pengguna online, panel daftar (5 per halaman, tombol berikutnya).
// Detak (kv_heartbeat) dikirim tiap 45 detik hanya saat tab terlihat dan pengguna login. Dianggap online bila detak terakhir < 90 detik.
// Keamanan: data lewat fungsi server (docs/supabase_v1.6.sql). Semua teks pengguna di-escape (KV.esc), URL foto lewat KV.safeUrl.
// Pengguna bisa menyembunyikan status di Settings > Profil > Privasi: tetap terhitung di angka, tetapi namanya tidak tampil.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const EVERY = 45000, PER = 5;
  let btn, panel, nEl, user = null, count = null, timer = 0, ready = false, panelList = null;
  const lists = new Set();

  async function beat() { if (!user || document.hidden) return; try { await sb.rpc("kv_heartbeat"); } catch (e) {} }
  async function pollCount() {
    try { const { data, error } = await sb.rpc("kv_online_count"); if (!error && typeof data === "number") { count = data; paintBtn(); document.dispatchEvent(new CustomEvent("kv-online", { detail: { count } })); } } catch (e) {}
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
    lists.forEach((l) => { if (!l.el.isConnected) lists.delete(l); else l.load(); });
  }

  // ---- komponen daftar (dipakai panel topbar dan halaman Search All) ----
  function avatar(u) {
    const au = KV.safeUrl(u.avatar_url);
    return `<span class="av-wrap"><span class="avatar" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}</span><i class="lamp sm" aria-hidden="true"></i></span>`;
  }
  function makeList(el, per) {
    const st = { page: 0, data: null, err: "", busy: false, seq: 0 };
    const L = { el, load, st };
    async function load(keep) {
      if (!user) { paint(); return; }
      const my = ++st.seq; st.busy = true; if (!keep) paint();
      try {
        const d = await KV.rpc("kv_online_list", { p_limit: per, p_offset: st.page * per });
        if (my !== st.seq) return;
        const pages = Math.max(1, Math.ceil((d.visible || 0) / per));
        if (st.page > pages - 1) { st.page = pages - 1; return load(keep); }
        st.data = d; st.err = "";
      } catch (e) { if (my !== st.seq) return; st.err = e.message; }
      st.busy = false; paint();
    }
    function paint() {
      if (!user) { el.innerHTML = `<div class="tk-box"><h3>Sedang online</h3><p class="muted">Masuk untuk melihat siapa saja yang sedang online.</p><a class="btn lime" href="login">Masuk / Daftar <span class="ico i-arrow arr"></span></a></div>`; return; }
      if (st.err) { el.innerHTML = `<div class="tk-box"><h3>Sedang online</h3><p>${KV.esc(st.err)}</p><button class="btn sm" data-retry>Coba lagi</button></div>`; return; }
      const d = st.data;
      if (!d) { el.innerHTML = `<div class="tk-box"><h3>Sedang online</h3><p class="muted">Memuat...</p></div>`; return; }
      const pages = Math.max(1, Math.ceil(d.visible / per)), hid = Math.max(0, d.total - d.visible);
      el.innerHTML = `<div class="tk-box ol-box"><div class="tk-row"><div><h3><i class="lamp" aria-hidden="true"></i> Sedang online</h3><small class="muted">${d.total} online${hid ? ` · ${hid} menyembunyikan status` : ""}</small></div></div>` +
        (d.rows.length ? `<div class="ol-list">${d.rows.map((u) => `<button type="button" class="ol-i" data-u="${KV.esc(u.id)}">${avatar(u)}<span class="ol-t"><b>${KV.esc(u.nickname)}${u.me ? ' <em class="ol-me">kamu</em>' : ""}</b><small>${KV.esc(u.code)}</small></span>${KV.tierTag({ tier: u.tier })}</button>`).join("")}</div>` : `<div class="nt-empty">Belum ada yang tampil online.</div>`) +
        `<div class="bk-nav ol-nav"><button class="ibtn" data-prev aria-label="Halaman sebelumnya"${st.page ? "" : " disabled"}><span class="ico i-arrow r180"></span></button><span class="cap">Halaman ${st.page + 1} / ${pages}</span><button class="ibtn" data-next aria-label="Halaman berikutnya"${st.page < pages - 1 ? "" : " disabled"}><span class="ico i-arrow"></span></button></div></div>`;
    }
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-prev],[data-next],[data-u],[data-retry]"); if (!t) return;
      if (t.hasAttribute("data-retry")) return load();
      if (t.hasAttribute("data-prev")) { if (st.page > 0) { st.page--; load(); } return; }
      if (t.hasAttribute("data-next")) { st.page++; load(); return; }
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
      panelList.st.page = 0; panelList.load();
    }
  }

  const KVOnline = (window.KVOnline = {
    get count() { return count; },
    listInto(el, per) { const l = makeList(el, per || PER); l.load(); return l; },
    init() {
      btn = $("#on-btn"); panel = $("#on-panel"); nEl = $("#on-n"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (e.isTrusted && !e.target.closest("#on-panel,#on-btn,.idc-ov")) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
      document.addEventListener("kv-auth", (e) => { user = e.detail && e.detail.user; tick(); });
      if (window.KVLayout && KVLayout.me && KVLayout.me.user) user = KVLayout.me.user;
      paintBtn(); tick(); timer = setInterval(tick, EVERY);
    },
  });
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVOnline.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
