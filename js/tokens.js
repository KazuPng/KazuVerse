// v1.7: atur tier & token admin dipindah ke Admin Dashboard. v1.4: tag tier akun di panel. tokens.js v0.9 (admin: draw tak terbatas + tambah token)
// v0.8 — tombol Draw (token) di topbar: sisa draw + login harian dalam satu panel.
// Satu sumber data (RPC get_draw_state) untuk seluruh situs, jadi angka selalu sinkron.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAY_COL = ["var(--lime)", "var(--accent)", "var(--pink)", "var(--blue)", "var(--mint)", "var(--violet)"];
  let st = null, user = null, isAdm = false, btn, panel, badge, tick = null, loading = false, ready = false;

  const total = () => (isAdm ? 999 : st ? st.free_draws + st.bonus_draws : 0);
  const label = () => (isAdm ? "∞" : String(total()));
  const KVDraw = (window.KVDraw = {
    get state() { return st; }, get total() { return total(); }, get label() { return label(); }, get isAdmin() { return isAdm; },
    init() {
      btn = $("#tk-btn"); panel = $("#tk-panel"); badge = $("#tk-n"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (!KV.inside(e, "#tk-panel,#tk-btn,#clk-btn")) toggle(false); });
      const cb = $("#clk-btn"); if (cb) cb.addEventListener("click", (e) => { if (e.isTrusted) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("visibilitychange", () => { if (!document.hidden && user) KVDraw.refresh(); });
      document.addEventListener("kv-auth", (e) => { user = e.detail && e.detail.user; chk(); if (user) KVDraw.refresh(); else paint(); });
      if (window.KVLayout && KVLayout.me && KVLayout.me.user) { user = KVLayout.me.user; chk(); KVDraw.refresh(); }
    },
    async refresh() {
      if (!user || loading) return st; loading = true;
      try { const { data, error } = await sb.rpc("get_draw_state"); if (error) throw error; st = data; st._err = null; } catch (e) { st = st || { free_draws: 0, bonus_draws: 0, stamped: 0, next_day: 1, can_claim: false }; st._err = KV.err(e); }
      loading = false; paint(); document.dispatchEvent(new CustomEvent("kv-draw", { detail: st })); return st;
    },
    // dipanggil setelah open_pack: server mengembalikan angka terbaru, langsung dipakai
    apply(free, bonus) { if (!st) return KVDraw.refresh(); st.free_draws = free; st.bonus_draws = bonus; if (free >= 2) st.next_refill_at = null; paint(); document.dispatchEvent(new CustomEvent("kv-draw", { detail: st })); KVDraw.refresh(); },
  });

  // admin = akun pemilik (role admin + email cocok); keamanan asli tetap di RPC (is_admin())
  function chk() { const m = window.KVLayout && KVLayout.me; isAdm = !!(m && m.user && window.KV && KV.isOwner(m.user, m.profile)); }

  function toggle(force) {
    if (!panel) return; const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (open) { const cb = $("#clk-btn"); if (cb && cb.getAttribute("aria-pressed") === "true") cb.click(); paint(); if (user) KVDraw.refresh(); }
  }

  function dayTile(d) {
    const done = d <= st.stamped, now = st.can_claim && d === st.next_day, big = d === 7;
    const cls = "dt" + (done ? " done" : "") + (now ? " now" : "") + (big ? " d7" : "");
    const rw = big ? 2 : 1;
    return `<div class="${cls}" style="--c:${big ? "var(--pink)" : DAY_COL[d - 1]}"><span class="dt-n">HARI ${d}</span>` +
      `<span class="dt-ico">${Array.from({ length: rw }, () => '<span class="ico i-token"></span>').join("")}</span>` +
      `<span class="dt-r">${big ? "BONUS +2" : "+1"} DRAW</span>${done ? '<span class="dt-ok"></span>' : ""}${big ? '<i class="px a"></i><i class="px b"></i><i class="px c"></i><i class="px d"></i>' : ""}</div>`;
  }

  function paint() {
    if (!btn) return;
    const n = total();
    badge.hidden = !user || !st; badge.textContent = isAdm ? "∞" : n > 99 ? "99+" : n; btn.classList.toggle("has", !!n); btn.classList.toggle("claim", !!(st && st.can_claim));
    btn.setAttribute("aria-label", user ? `Draw: ${label()} tersisa` + (st && st.can_claim ? ", hadiah harian siap diklaim" : "") : "Draw dan login harian");
    if (panel.hidden) return;
    if (!user) { panel.innerHTML = `<div class="tk-box"><h3>Draw &amp; Login Harian</h3><p class="muted">Masuk untuk mendapat 2 draw gratis per hari dan hadiah login 7 hari.</p><a class="btn lime" href="login">Masuk / Daftar</a></div>`; return; }
    if (!st) { panel.innerHTML = `<div class="tk-box">${KV.skel("line", 3)}</div>`; return; }
    if (st._err) { panel.innerHTML = `<div class="tk-box"><p>${esc(st._err)}</p></div>`; return; }
    const pips = Array.from({ length: 2 }, (_, i) => `<i class="${i < st.free_draws ? "on" : ""}"></i>`).join("") + Array.from({ length: Math.min(st.bonus_draws, 8) }, () => '<i class="bn"></i>').join("");
    panel.innerHTML =
      `<div class="tk-box"><div class="tk-tierrow"><span class="eyebrow">Akun &bull;</span>${KV.tierTag(window.KVLayout && KVLayout.me && KVLayout.me.profile, "lg")}</div>${KV.tierLeft(window.KVLayout && KVLayout.me && KVLayout.me.profile)}<div class="tk-head"><span class="tk-coin"><span class="ico i-token"></span></span><div><span class="eyebrow">Draw tersisa</span><div class="tk-big">${label()}<small>${isAdm ? "Admin: tak terbatas" : st.free_draws + " gratis · " + st.bonus_draws + " bonus"}</small></div></div></div>` +
      `<div class="dr-pips">${pips}</div><small class="muted" id="tk-cd">${st.next_refill_at ? "" : "Draw gratis penuh."}</small>` +
      `<a class="btn lime tk-go" href="games#draw">Buka pack ${'<span class="ico i-arrow arr"></span>'}</a></div>` +
      `<div class="tk-box"><div class="tk-row"><div><h3>Login harian</h3><small class="muted">Klaim tiap hari tanpa putus. Hari ke-7 dapat bonus.</small></div>` +
      `<button class="btn lime sm" id="tk-claim"${st.can_claim ? "" : " disabled"}>${st.can_claim ? "Klaim hari " + st.next_day : "Sudah diklaim"}</button></div>` +
      `<div class="tk-week">${[1, 2, 3, 4, 5, 6, 7].map(dayTile).join("")}</div></div>`;
    if (isAdm) panel.insertAdjacentHTML("beforeend", `<div class="tk-box tk-adm"><h3>Admin</h3><small class="muted">Tambah token dan atur tier kini ada di Admin Dashboard.</small><a class="btn lime sm" href="admin">Buka Admin Dashboard <span class="ico i-arrow arr"></span></a></div>`);
    $("#tk-claim", panel).onclick = claim;
    clearInterval(tick);
    if (st.next_refill_at) {
      const t = new Date(st.next_refill_at).getTime(), el = $("#tk-cd", panel), pad = (x) => String(x).padStart(2, "0");
      const upd = () => { const ms = t - Date.now(); if (ms <= 0) { clearInterval(tick); KVDraw.refresh(); return; } const s = Math.floor(ms / 1000); el.textContent = `Isi ulang 1 draw dalam ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
      upd(); tick = setInterval(upd, 1000);
    }
  }

  async function claim() {
    const b = $("#tk-claim", panel); b.disabled = true;
    const { data, error } = await sb.rpc("claim_daily_login");
    if (error) { KV.toast(KV.err(error)); return KVDraw.refresh(); }
    KV.track("login.claim"); KV.toast(`Hari ${data.day}: +${data.reward} draw`); try { window.KVNotif && KVNotif.push({ ic: "token", c: "var(--lime)", t: `Hadiah login hari ${data.day} diklaim`, b: `+${data.reward} draw ditambahkan ke akunmu.`, h: "games" }); } catch (e) {} window.KVSfx && KVSfx.play("newcard", 1, 0.9, 0);
    btn.classList.add("pop"); setTimeout(() => btn.classList.remove("pop"), 700);
    await KVDraw.refresh();
  }
  // init sendiri bila layout sudah terpasang (skrip ini dimuat async)
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVDraw.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
