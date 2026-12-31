// online.js v1.9: Online User + Teman (add friend). Tombol melayang di pojok kanan bawah (bukan di topbar) agar teks topbar terbaca.
// Panel punya dua tab: Semua (pengguna online, live) dan Teman Anda (teman, permintaan masuk, permintaan terkirim). Tambah teman wajib login.
// v1.8 dasar: Supabase Realtime Presence (live tanpa polling), cadangan polling kv_online_count. Detak kv_heartbeat tiap 45 dtk saat tab terlihat.
// Teman: fungsi server kv_friend_* (docs/supabase_v1.9.sql). Status online teman hanya tampil bila pengguna tidak menyembunyikan status (ikut daftar kv_online_list).
// Perubahan pertemanan dikabarkan ke lawan lewat broadcast Realtime (event "fr", hanya memicu muat ulang, tanpa data) sehingga terasa live.
// Keamanan: semua teks pengguna di-escape (KV.esc), URL foto lewat KV.safeUrl, id divalidasi UUID sebelum dikirim ke server.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const EVERY = 45000, PER = 5, FETCH = 50, MAXPAGES = 10;
  let btn, panel, nEl, reqEl, user = null, count = null, timer = 0, ready = false, panelList = null;
  let chan = null, chanOk = false, presOn = false, pres = new Set(), chanSeq = 0, syncT = 0, retryT = 0;
  let rows = null, rowsErr = "", rowsSeq = 0;
  let fr = { friends: [], incoming: [], outgoing: [], loaded: false, err: "" }, frSeq = 0, frMissing = false;
  const lists = new Set(), busy = new Set();

  const paintAll = () => lists.forEach((l) => { if (!l.el.isConnected) lists.delete(l); else l.repaint(); });
  async function beat() { if (!user || document.hidden) return; try { await sb.rpc("kv_heartbeat"); } catch (e) {} }
  function emit() { document.dispatchEvent(new CustomEvent("kv-online", { detail: { count } })); }
  async function pollCount() {
    if (presOn) return;
    try { const { data, error } = await sb.rpc("kv_online_count"); if (!error && typeof data === "number") { count = data; paintBtn(); emit(); } } catch (e) {}
  }
  function paintBtn() {
    if (!btn) return;
    const n = count == null ? "-" : count > 99 ? "99+" : String(count), q = fr.incoming.length;
    nEl.textContent = n; btn.classList.toggle("live", !!count);
    if (reqEl) { reqEl.hidden = !q; reqEl.textContent = q > 9 ? "9+" : q; }
    btn.setAttribute("aria-label", (count == null ? "Online User" : `Online User, ${count} online`) + (q ? `, ${q} permintaan teman` : ""));
  }

  // ---- daftar online (dibagi ke semua tampilan) ----
  async function loadRows() {
    if (!user) { rows = null; return; }
    const my = ++rowsSeq;
    try {
      let all = [], visible = 0;
      for (let i = 0; i < MAXPAGES; i++) {
        const d = await KV.rpc("kv_online_list", { p_limit: FETCH, p_offset: i * FETCH });
        all = all.concat(d.rows || []); visible = d.visible || all.length;
        if (all.length >= visible || !(d.rows || []).length) break;
      }
      if (my !== rowsSeq) return; rows = all; rowsErr = "";
    } catch (e) { if (my !== rowsSeq) return; rowsErr = e.message; }
    paintAll();
  }
  const shown = () => { const r = rows || []; return presOn ? r.filter((u) => pres.has(u.id) || u.me) : r; };
  const needsMore = () => presOn && [...pres].some((id) => !(rows || []).some((u) => u.id === id)) && (rows || []).length < pres.size;
  const isOn = (id) => !!rows && rows.some((u) => u.id === id) && (!presOn || pres.has(id));

  // ---- teman ----
  async function loadFriends() {
    if (!user) { fr = { friends: [], incoming: [], outgoing: [], loaded: false, err: "" }; paintBtn(); paintAll(); return; }
    const my = ++frSeq;
    try {
      const d = await KV.rpc("kv_friend_list");
      if (my !== frSeq) return;
      fr = { friends: d.friends || [], incoming: d.incoming || [], outgoing: d.outgoing || [], loaded: true, err: "" }; frMissing = false;
    } catch (e) {
      if (my !== frSeq) return;
      frMissing = /could not find the function|does not exist|schema cache/i.test(e.message || "");
      fr.err = frMissing ? "Fitur teman belum aktif. Admin: jalankan docs/supabase_v1.9.sql di Supabase." : e.message; fr.loaded = true;
    }
    paintBtn(); paintAll();
  }
  const stateOf = (id) => fr.friends.some((f) => f.id === id) ? "friends" : fr.outgoing.some((f) => f.id === id) ? "outgoing" : fr.incoming.some((f) => f.id === id) ? "incoming" : "none";
  function ping(id) { if (chan && chanOk && UUID.test(id)) try { chan.send({ type: "broadcast", event: "fr", payload: { to: id } }); } catch (e) {} }
  async function friendAct(kind, id) {
    if (!user) { KV.toast("Masuk dulu untuk berteman."); return; }
    if (!UUID.test(id) || busy.has(id)) return; busy.add(id); paintAll();
    try {
      if (kind === "add") { const s = await KV.rpc("kv_friend_request", { p_user: id }); KV.toast(s === "friends" ? "Kalian sekarang berteman." : "Permintaan teman terkirim."); KV.track("friend.add"); }
      else if (kind === "acc") { await KV.rpc("kv_friend_respond", { p_user: id, p_accept: true }); KV.toast("Pertemanan diterima."); KV.track("friend.accept"); }
      else if (kind === "rej") { await KV.rpc("kv_friend_respond", { p_user: id, p_accept: false }); KV.toast("Permintaan ditolak."); }
      else { await KV.rpc("kv_friend_remove", { p_user: id }); KV.toast(kind === "rm" ? "Teman dihapus." : "Permintaan dibatalkan."); }
      ping(id);
    } catch (e) { KV.toast(e.message); }
    busy.delete(id); await loadFriends();
  }

  async function tick() {
    if (document.hidden) return;
    await beat(); await pollCount(); loadRows(); if (user) loadFriends();
  }

  // ---- Realtime Presence ----
  function onSync() {
    if (!chan) return;
    const prev = pres; try { pres = new Set(Object.keys(chan.presenceState())); } catch (e) { pres = new Set(); }
    presOn = true; count = pres.size; paintBtn(); emit();
    const joined = [...pres].some((id) => !prev.has(id));
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      if (joined) loadRows(); else paintAll();
      if (joined) { clearTimeout(retryT); retryT = setTimeout(() => needsMore() && loadRows(), 1800); }
    }, 120);
  }
  async function trackMe() { if (!chan || !chanOk || !user || document.hidden) return; await beat(); try { await chan.track({ id: user.id, at: Date.now() }); } catch (e) {} }
  function connect() {
    if (chan || !user || !sb.channel) return;
    const my = ++chanSeq;
    chan = sb.channel("kv-online", { config: { presence: { key: user.id }, broadcast: { self: false } } });
    chan.on("presence", { event: "sync" }, onSync);
    chan.on("broadcast", { event: "fr" }, ({ payload }) => { if (user && payload && payload.to === user.id) { loadFriends(); window.KVNotif && KVNotif.refresh && KVNotif.refresh(true); } });
    chan.subscribe((status) => {
      if (my !== chanSeq) return;
      if (status === "SUBSCRIBED") { chanOk = true; trackMe(); }
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") { chanOk = false; presOn = false; pollCount(); paintAll(); }
    });
  }
  function disconnect() {
    chanSeq++; clearTimeout(syncT); clearTimeout(retryT);
    if (chan) { try { sb.removeChannel(chan); } catch (e) {} chan = null; }
    chanOk = false; presOn = false; pres = new Set(); count = null; rows = null; paintBtn(); emit(); paintAll();
  }

  // ---- tampilan ----
  const sk = (n) => `<div class="ol-list" aria-hidden="true">${Array.from({ length: n }, () => `<div class="ol-i sk-row"><i class="sk sk-av"></i><span class="ol-t"><i class="sk sk-l w60"></i><i class="sk sk-l w40"></i></span><i class="sk sk-pill"></i></div>`).join("")}</div>`;
  function avatar(u) {
    const au = KV.safeUrl(u.avatar_url);
    return `<span class="av-wrap"><span class="avatar" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}</span></span>`;
  }
  const who = (u, sub) => `<button type="button" class="ol-main" data-u="${KV.esc(u.id)}">${avatar(u)}<span class="ol-t"><b>${KV.esc(u.nickname)}${u.me ? ' <em class="ol-me">kamu</em>' : ""}</b><small>${sub}</small></span>${KV.tierTag({ tier: u.tier })}</button>`;
  const ibtn = (a, id, label, ic, cls) => `<button type="button" class="ibtn ${cls || "mint"} ol-act" data-${a}="${KV.esc(id)}" aria-label="${label}" title="${label}"${busy.has(id) ? " disabled" : ""}>${ic}</button>`;
  const ICO_ADD = '<span class="ico i-friend"></span>', ICO_X = '<span class="xx"></span>';
  function rowAll(u) {
    let a = "";
    if (!u.me) {
      const s = stateOf(u.id);
      a = s === "none" ? ibtn("add", u.id, "Tambah teman", ICO_ADD) : s === "friends" ? '<span class="ol-st ok">Teman</span>' : s === "outgoing" ? '<span class="ol-st">Terkirim</span>' : ibtn("acc", u.id, "Terima pertemanan", '<span class="ico i-friend"></span>', "lime");
    }
    return `<div class="ol-i">${who(u, KV.esc(u.code))}${a}</div>`;
  }
  const rowReq = (u) => `<div class="ol-i">${who(u, "Ingin berteman")}<span class="ol-2">${ibtn("acc", u.id, "Terima", "✓", "lime")}${ibtn("rej", u.id, "Tolak", ICO_X, "pink")}</span></div>`;
  const rowOut = (u) => `<div class="ol-i">${who(u, "Menunggu respon")}${ibtn("can", u.id, "Batalkan permintaan", ICO_X, "pink")}</div>`;
  const rowFr = (u) => { const on = isOn(u.id); return `<div class="ol-i">${who(u, `<i class="ol-dot${on ? " on" : ""}"></i>${on ? "Online" : "Offline"}`)}${ibtn("rm", u.id, "Hapus teman", ICO_X, "pink")}</div>`; };
  const loginBox = `<div class="tk-box"><h3>Online User</h3><p class="muted">Masuk untuk melihat pengguna online dan berteman.</p><a class="btn lime" href="login">Masuk / Daftar <span class="ico i-arrow arr"></span></a></div>`;
  const findBtn = (on) => `<button type="button" class="ibtn ${on ? "lime" : "mint"}" data-tab="${on ? "all" : "find"}" aria-label="${on ? "Tutup pencarian" : "Cari pengguna"}" title="${on ? "Tutup pencarian" : "Cari pengguna"}">${on ? '<span class="xx"></span>' : '<span class="ico i-search"></span>'}</button>`;
  const nav = (st, pages, mid) => `<button class="ibtn" data-prev aria-label="Halaman sebelumnya"${st.page ? "" : " disabled"}><span class="ico i-arrow r180"></span></button>${mid}<button class="ibtn" data-next aria-label="Halaman berikutnya"${st.page < pages - 1 ? "" : " disabled"}><span class="ico i-arrow"></span></button>`;
  const pager = (st, pages) => `<div class="bk-nav ol-nav">${nav(st, pages, `<span class="cap">Halaman ${st.page + 1} / ${pages}</span>`)}</div>`;

  function makeList(el, per, tabs) {
    const st = { page: 0, tab: "all", q: "" };
    let found = null, timer2 = 0, seq = 0; // null = belum cari, "busy", array, atau pesan galat
    const results = () => st.q.trim().length < 2 ? '<div class="nt-empty">Ketik minimal 2 huruf nama atau ID.</div>'
      : found === "busy" || found === null ? sk(2)
      : typeof found === "string" ? `<div class="nt-empty">${KV.esc(found)}</div>`
      : found.length ? `<div class="ol-list">${found.map((u) => rowAll(Object.assign({}, u, { me: u.id === user.id }))).join("")}</div>` : '<div class="nt-empty">Pengguna tidak ditemukan.</div>';
    const info = (extra) => `<span class="ol-info"><span class="ol-live"><i aria-hidden="true"></i><b>${rows ? `${count == null ? rows.length : count} online` : "Memuat"}</b>${presOn ? "<em>LIVE</em>" : ""}</span>${extra ? `<span class="ol-page">${extra}</span>` : ""}</span>`;
    const foot = (pages) => `<div class="ol-foot"><div>${nav(st, pages, findBtn(false))}</div>${info(`Halaman <b>${st.page + 1}</b> / ${pages}`)}</div>`;
    const fill = () => { const r = el.querySelector(".ol-res"); if (r) r.innerHTML = results(); };
    el.addEventListener("input", (e) => {
      if (!e.target.matches(".ol-q")) return;
      st.q = e.target.value; found = null; const my = ++seq; clearTimeout(timer2); fill();
      if (st.q.trim().length < 2) return;
      timer2 = setTimeout(async () => {
        let r; try { r = await KV.rpc("kv_search_users", { p_q: st.q.trim() }); r = Array.isArray(r) ? r : []; } catch (x) { r = x.message; }
        if (my !== seq) return; found = r; fill();
      }, 280);
    });
    const L = { el, st, repaint: paint, setTab(t) { st.tab = t; st.page = 0; paint(); } };
    function paint() {
      if (!user) { el.innerHTML = loginBox; return; }
      if (rowsErr && !rows) { el.innerHTML = `<div class="tk-box"><h3>Online User</h3><p>${KV.esc(rowsErr)}</p><button class="btn sm" data-retry>Coba lagi</button></div>`; return; }
      const all = shown(), total = presOn ? pres.size : count != null ? count : all.length, q = fr.incoming.length;
      const head = `<div class="tk-row"><div><h3><i class="lamp" aria-hidden="true"></i> Online User</h3>${tabs ? "" : `<small class="muted">${rows ? `${total} online` : "Memuat..."}${presOn ? " · live" : ""}</small>`}</div></div>`;
      const tabsH = tabs ? `<div class="ol-tabs" role="tablist"><button type="button" role="tab" data-tab="all" aria-selected="${st.tab === "all"}" class="${st.tab === "all" ? "on" : ""}">Semua</button><button type="button" role="tab" data-tab="friends" aria-selected="${st.tab === "friends"}" class="${st.tab === "friends" ? "on" : ""}">Teman Anda${q ? `<b>${q > 9 ? "9+" : q}</b>` : fr.friends.length ? `<small>${fr.friends.length}</small>` : ""}</button></div>` : "";
      let body = "";
      // daftar online sering dimuat ulang: cukup segarkan hasil agar ketikan tidak hilang
      if (tabs && st.tab === "find" && el.querySelector(".ol-q")) return fill();
      if (tabs && st.tab === "find") body = `<input class="ol-q" type="search" maxlength="30" autocomplete="off" placeholder="Cari nama atau ID" aria-label="Cari pengguna" value="${KV.esc(st.q)}"><div class="ol-res">${results()}</div><div class="ol-foot"><div>${findBtn(true)}</div>${info("")}</div>`;
      else if (tabs && st.tab === "friends") {
        if (fr.err) body = `<div class="nt-empty">${KV.esc(fr.err)}</div>`;
        else if (!fr.loaded) body = sk(3);
        else {
          const fs = fr.friends.slice().sort((a, b) => isOn(b.id) - isOn(a.id) || String(a.nickname).localeCompare(String(b.nickname)));
          const pages = Math.max(1, Math.ceil(fs.length / per)); if (st.page > pages - 1) st.page = pages - 1;
          body = (fr.incoming.length ? `<div class="ol-h">Permintaan masuk · ${fr.incoming.length}</div><div class="ol-list">${fr.incoming.map(rowReq).join("")}</div>` : "") +
            `<div class="ol-h">Teman · ${fs.length}</div>` + (fs.length ? `<div class="ol-list">${fs.slice(st.page * per, st.page * per + per).map(rowFr).join("")}</div>` + (tabs ? foot(pages) : pages > 1 ? pager(st, pages) : "") : `<div class="nt-empty">Belum ada teman. Buka tab Semua lalu ketuk ikon tambah teman di samping nama.</div>` + (tabs ? foot(1) : "")) +
            (fr.outgoing.length ? `<div class="ol-h">Terkirim · ${fr.outgoing.length}</div><div class="ol-list">${fr.outgoing.map(rowOut).join("")}</div>` : "");
        }
      } else if (!rows) body = sk(Math.min(per, 3));
      else {
        const pages = Math.max(1, Math.ceil(all.length / per)); if (st.page > pages - 1) st.page = pages - 1;
        const hid = Math.max(0, total - all.length), pg = all.slice(st.page * per, st.page * per + per);
        body = (hid ? `<small class="muted">${hid} menyembunyikan status</small>` : "") + (pg.length ? `<div class="ol-list">${pg.map(rowAll).join("")}</div>` : `<div class="nt-empty">Belum ada yang tampil online.</div>`) + (tabs ? foot(pages) : pager(st, pages));
      }
      const keep = el.querySelector(".ol-box"), sc = keep ? keep.scrollTop : 0;
      el.innerHTML = `<div class="tk-box ol-box">${head}${tabsH}${body}</div>`;
      const nb = el.querySelector(".ol-box"); if (nb && sc) nb.scrollTop = sc;
    }
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-prev],[data-next],[data-u],[data-retry],[data-tab],[data-add],[data-acc],[data-rej],[data-can],[data-rm]"); if (!t || t.disabled) return;
      if (t.hasAttribute("data-retry")) { loadRows(); return; }
      if (t.hasAttribute("data-tab")) { L.setTab(t.dataset.tab); if (t.dataset.tab === "find") { const i = el.querySelector(".ol-q"); if (i) i.focus(); } if (t.dataset.tab === "friends") loadFriends(); return; }
      if (t.hasAttribute("data-prev")) { if (st.page > 0) { st.page--; paint(); } return; }
      if (t.hasAttribute("data-next")) { st.page++; paint(); return; }
      for (const k of ["add", "acc", "rej", "can", "rm"]) if (t.hasAttribute("data-" + k)) {
        if (k === "rm" && !t.dataset.sure) { t.dataset.sure = 1; t.classList.add("armed"); t.setAttribute("aria-label", "Ketuk lagi untuk menghapus"); t.title = "Ketuk lagi untuk menghapus"; setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.classList.remove("armed"); } }, 3000); return; }
        return friendAct(k, t.dataset[k]);
      }
      const id = t.dataset.u; if (UUID.test(id) && window.KVCard) KVCard.open(id);
    });
    lists.add(L); paint(); return L;
  }

  function toggle(force, tab) {
    if (!panel) return;
    const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open; btn.setAttribute("aria-expanded", open);
    if (open) {
      ["#tk-panel", "#nt-panel"].forEach((q) => { const p = $(q); if (p && !p.hidden) { const b = $(q === "#tk-panel" ? "#tk-btn" : "#nt-btn"); b && b.click(); } });
      const cb = $("#clk-btn"); if (cb && cb.getAttribute("aria-pressed") === "true") cb.click();
      if (!panelList) panelList = makeList(panel, PER, true);
      panelList.st.page = 0; if (tab) panelList.st.tab = tab; panelList.repaint();
      loadRows(); if (user) loadFriends();
    }
  }

  const KVOnline = (window.KVOnline = {
    get count() { return count; },
    get live() { return presOn; },
    get friends() { return fr; },
    stateOf, friendAct, refreshFriends: loadFriends,
    open(tab) { toggle(true, tab); },
    listInto(el, per) { const l = makeList(el, per || PER, false); loadRows(); return l; },
    init() {
      btn = $("#on-btn"); panel = $("#on-panel"); nEl = $("#on-n"); reqEl = $("#on-req"); if (!btn || ready) return; ready = true;
      btn.onclick = (e) => { e.stopPropagation(); toggle(); };
      document.addEventListener("click", (e) => { if (e.isTrusted && !KV.inside(e, "#on-panel,#on-btn,.idc-ov")) toggle(false); });
      document.addEventListener("keydown", (e) => e.key === "Escape" && toggle(false));
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) { if (chan && chanOk) try { chan.untrack(); } catch (e) {} return; }
        tick(); trackMe();
      });
      document.addEventListener("kv-auth", (e) => {
        const u = e.detail && e.detail.user;
        if (u && user && u.id === user.id) { tick(); return; }
        user = u || null;
        if (user) { connect(); tick(); } else { disconnect(); loadFriends(); }
      });
      addEventListener("pagehide", () => { if (chan && chanOk) try { chan.untrack(); } catch (e) {} });
      addEventListener("online", () => { if (user && !presOn) { disconnect(); connect(); } });
      if (window.KVLayout && KVLayout.me && KVLayout.me.user) user = KVLayout.me.user;
      paintBtn(); if (user) connect(); tick(); timer = setInterval(tick, EVERY);
    },
  });
  const boot = () => { if (window.KVLayout && KVLayout.mounted) KVOnline.init(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
