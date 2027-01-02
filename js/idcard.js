// idcard.js v1.6: ID Card pengguna (modal). Nama, tier, status online, kode ID, tanggal gabung, statistik koleksi, dan Binder (hanya baca).
// Data lewat fungsi server kv_profile_card dan kv_user_binder (docs/supabase_v1.6.sql). Pemilik bisa menyembunyikan binder dan status online di Settings.
// Keamanan: semua teks di-escape (KV.esc), URL gambar lewat KV.safeUrl, id divalidasi sebagai UUID sebelum dikirim.
(function () {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const esc = (t) => KV.esc(t);
  const RAR = ["MYTH", "LGND", "UR", "SR", "R", "U", "C"], RN = { C: "Common", U: "Uncommon", R: "Rare", SR: "Super Rare", UR: "Ultra Rare", LGND: "Legendary", MYTH: "Mythical" };
  const PER = 6;
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return "-"; } };
  const ago = (d) => {
    const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return "baru saja"; if (s < 3600) return Math.floor(s / 60) + " menit lalu";
    if (s < 86400) return Math.floor(s / 3600) + " jam lalu"; if (s < 2592000) return Math.floor(s / 86400) + " hari lalu";
    return fmtDate(d);
  };
  // Batang kode: dibuat dari karakter kode ID, hanya hiasan (bukan barcode yang bisa dipindai).
  const bars = (code) => {
    let x = 0, out = "";
    for (const ch of String(code)) {
      const v = ch.charCodeAt(0);
      for (let i = 0; i < 4; i++) { const w = 1 + ((v >> (i * 2)) & 3) * 0.7; if (i % 2 === 0) out += `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="22" rx=".4"/>`; x += w + 0.9; }
    }
    return `<svg viewBox="0 0 ${x.toFixed(1)} 22" preserveAspectRatio="none" aria-hidden="true" fill="currentColor">${out}</svg>`;
  };
  const lampHtml = (on) => `<i class="lamp${on ? "" : " off"}" aria-hidden="true"></i>`;
  const reduced = () => localStorage.getItem("kv-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;

  let open = null;
  function close() { if (!open) return; const { ov, back, key } = open; document.querySelectorAll(".cs-dlg").forEach((x) => x.remove()); document.removeEventListener("keydown", key); ov.remove(); document.body.style.overflow = ""; open = null; back && back.isConnected && back.focus && back.focus(); }

  async function show(id, opts) {
    if (typeof id !== "string" || !UUID.test(id)) return;
    if (!window.sb || !(await KV.getUser())) { KV.toast("Masuk dulu untuk melihat ID Card."); return; }
    KV.track("idcard.open"); close();
    const back = document.activeElement;
    const ov = document.createElement("div");
    ov.className = "idc-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "ID Card pengguna");
    ov.innerHTML = `<div class="idc-wrap"><button class="ibtn idc-x" aria-label="Tutup"><span class="xx"></span></button><div class="idc-body"><div class="card empty">Memuat ID Card...</div></div></div>`;
    document.body.appendChild(ov); document.body.style.overflow = "hidden";
    const key = (e) => { if (e.key === "Escape" && !document.querySelector(".cs-dlg")) { const lb = document.querySelector(".idc-lb"); lb ? lb.remove() : close(); } };
    document.addEventListener("keydown", key);
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    // dialog hias berada di luar overlay, jadi ikut ditutup di close()
    ov.querySelector(".idc-x").onclick = close; ov.querySelector(".idc-x").focus();
    open = { ov, back, key };
    const body = ov.querySelector(".idc-body");
    let d;
    try { d = await KV.rpc("kv_profile_card", { p_id: id }); } catch (e) { body.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; return; }
    if (!d) { body.innerHTML = `<div class="card empty">Pengguna tidak ditemukan.</div>`; return; }
    card(body, d, id);
    if (opts && opts.decorate && d.me) { const b = body.querySelector("#idc-cs"); if (b) b.click(); }
  }

  // v1.9: tombol teman (wajib login). Status dari KVOnline (kv_friend_list); aksi lewat KVOnline.friendAct.
  function friendBtn(body, d, fid) {
    const slot = body.querySelector("#idc-fr"); if (!slot || d.me) return;
    if (!(window.KVLayout && KVLayout.me && KVLayout.me.user)) { slot.outerHTML = '<a class="btn mint" href="login" data-fr>Masuk untuk berteman</a>'; return; }
    if (!window.KVOnline || !/^[0-9a-f-]{36}$/i.test(String(fid))) { slot.remove(); return; }
    const L = { none: ["Tambah Teman", "add"], outgoing: ["Terkirim · Batalkan", "can"], incoming: ["Terima Teman", "acc"], friends: ["Berteman ✓ · Hapus", "rm"] };
    const b = document.createElement("button"); b.type = "button"; b.className = "btn mint"; b.setAttribute("data-fr", ""); slot.replaceWith(b);
    const paint = () => { const s = KVOnline.stateOf(fid), l = L[s]; b.textContent = l[0]; b.dataset.k = l[1]; b.disabled = false; b.classList.toggle("lime", s === "incoming"); };
    paint();
    b.onclick = async () => {
      if (b.dataset.k === "rm" && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Ketuk lagi untuk hapus"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; paint(); } }, 3000); return; }
      b.disabled = true; await KVOnline.friendAct(b.dataset.k, fid); delete b.dataset.sure; paint();
    };
  }

  function card(body, d, fid) {
    const au = KV.safeUrl(d.avatar_url), st = d.stats, tier = ["member", "premium", "legend"].includes(d.tier) ? d.tier : "member";
    const status = d.online ? `${lampHtml(true)}<b>Online sekarang</b>` : d.last_seen ? `${lampHtml(false)}<span>Terakhir online ${esc(ago(d.last_seen))}</span>` : `${lampHtml(false)}<span>Offline</span>`;
    const pct = st && st.total ? Math.round((st.owned / st.total) * 100) : 0;
    let stats;
    if (!d.binder_ok) stats = `<div class="idc-lock"><span class="ico i-user"></span><div><b>Binder disembunyikan</b><small>Pemilik akun memilih tidak membagikan koleksinya.</small></div></div>`;
    else stats = `<div class="idc-sec"><span class="eyebrow">Koleksi</span><div class="tk-big">${esc(st.owned)}<small>dari ${esc(st.total)} kartu · ${pct}%</small></div><div class="bar"><i style="width:${pct}%"></i></div>` +
      `<div class="pill-row idc-rar">${RAR.filter((r) => st.rarity && st.rarity[r]).map((r) => `<span class="bs-tg r-${r}" title="${RN[r]}">${r} ${esc(st.rarity[r])}</span>`).join("") || '<small class="muted">Belum punya kartu.</small>'}</div>` +
      ((st.sets || []).length ? `<div class="idc-sets">${st.sets.map((s) => `<div><span>${esc(s.name)}</span><b>${esc(s.have)}/${esc(s.total)}</b></div>`).join("")}</div>` : "") + `</div>`;
    body.innerHTML =
      `<article class="idc t-${tier}"><div class="tkt-edge top"></div><section class="tkt tkt-a"><div class="idc-cover"><header class="idc-top"><span class="logo-tile"><img src="assets/logo.png" alt=""></span><b>KAZUVERSE</b><span class="idc-ty">ID CARD</span></header></div>` +
      `<div class="idc-main"><div class="av-wrap xl"><span class="idc-ring"><span class="avatar xl" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}</span></span>${lampHtml(d.online).replace("lamp", "lamp lg")}</div>` +
      `<div class="idc-who"><h3 class="ell">${esc(d.nickname)}</h3><div class="pill-row" style="justify-content:flex-start">${KV.tierTag({ tier: d.tier }, "lg")}${d.pronoun ? `<span class="pill ghost mono">${esc(d.pronoun)}</span>` : ""}${d.me ? '<span class="pill lime mono">Kamu</span>' : ""}</div>` +
      `<div class="idc-st${d.online ? " on" : ""}">${status}</div></div></div>` +
      (d.bio ? `<p class="idc-bio">${esc(d.bio)}</p>` : "") +
      `</section><div class="idc-meta tkt tkt-b"><div><span class="eyebrow">Nomor ID</span><b class="mono">${esc(d.code)}</b></div><div><span class="eyebrow">Bergabung</span><b>${esc(fmtDate(d.joined))}</b></div></div><section class="tkt tkt-c">` +
      stats +
      `<footer class="idc-foot"><span class="idc-bars">${bars(d.code)}</span><span class="mono">${esc(d.code)}</span></footer></section><div class="tkt-edge bottom"></div></article>` +
      `<div class="idc-act">${d.binder_ok ? '<button class="btn lime" id="idc-bk">Lihat Binder</button>' : ""}<button class="btn" id="idc-cp">Salin ID</button>${d.me ? '<button class="btn mint" type="button" id="idc-cs">Hias kartu</button><a class="btn blue" href="settings">Atur profil</a>' : '<span id="idc-fr"></span>'}</div><div id="idc-bv"></div>`;
    friendBtn(body, d, fid);
    const art = body.querySelector(".idc"), cs = body.querySelector("#idc-cs"); let style = null;
    const ready = KV.rpc("kv_profile_style", { p_id: fid }).then((v) => { style = v; if (window.KVStyle) KVStyle.apply(art, v, d.tier); }).catch(() => {});
    if (cs) cs.onclick = () => ready.then(() => { if (window.KVStyle) KVStyle.edit(art, style, d.tier, (v) => { style = v; KVStyle.apply(art, v, d.tier); }); });
    // banner menyusul; tanpa SQL banner, latar bawaan tier tetap dipakai
    KV.rpc("kv_profile_banner", { p_id: fid }).then((u) => { u = KV.safeUrl(u); const c = body.querySelector(".idc-cover"); if (u && c) { c.style.backgroundImage = "url('" + u + "')"; c.classList.add("has"); } }).catch(() => {});
    const cp = body.querySelector("#idc-cp");
    cp.onclick = async () => { try { await navigator.clipboard.writeText(d.code); KV.toast("ID disalin: " + d.code); } catch (e) { KV.toast(d.code); } };
    const bk = body.querySelector("#idc-bk");
    if (bk) bk.onclick = () => { const v = body.querySelector("#idc-bv"); if (v.firstChild) { v.innerHTML = ""; bk.textContent = "Lihat Binder"; return; } bk.textContent = "Tutup Binder"; binder(v, d); v.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" }); };
  }

  async function binder(box, d) {
    let page = 0, busy = false;
    async function go() {
      if (busy) return; busy = true;
      box.innerHTML = `${KV.skel("card", 2)}`;
      let r;
      try { r = await KV.rpc("kv_user_binder", { p_id: d.id, p_limit: PER, p_offset: page * PER }); } catch (e) { box.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; busy = false; return; }
      busy = false;
      if (!r || r.hidden) { box.innerHTML = `<div class="card empty">Binder disembunyikan oleh pemilik.</div>`; return; }
      const pages = Math.max(1, Math.ceil(r.total / PER));
      if (page > pages - 1) { page = pages - 1; return go(); }
      box.innerHTML = `<div class="binder idc-binder"><div class="rings"><i></i><i></i><i></i><i></i></div><div class="bk-page">` +
        (r.rows.length ? `<div class="bk-grid">${r.rows.map((c, i) => { const u = KV.safeUrl(c.image_url); return `<button type="button" class="bs own" data-i="${i}" data-r="${esc(c.rarity)}" aria-label="${esc(c.name)}"><span class="bs-im" ${u ? `style="background-image:url('${u}')"` : ""}></span><span class="bs-t"><b>#${String(c.number).padStart(3, "0")}</b> ${esc(c.name)}</span><span class="bs-tags"><span class="bs-tg r-${esc(c.rarity)}">${esc(c.rarity)}</span><span class="bs-tg ser">${esc(c.ser)}</span>${c.quantity > 1 ? `<span class="bs-tg q">x${esc(c.quantity)}</span>` : ""}</span></button>`; }).join("")}</div>` : `<div class="empty" style="padding:1.5rem">Binder masih kosong.</div>`) + `</div></div>` +
        `<div class="bk-nav"><button class="ibtn" data-p aria-label="Halaman sebelumnya"${page ? "" : " disabled"}><span class="ico i-arrow r180"></span></button><span class="cap">Halaman ${page + 1} / ${pages} · ${esc(r.total)} kartu</span><button class="ibtn" data-n aria-label="Halaman berikutnya"${page < pages - 1 ? "" : " disabled"}><span class="ico i-arrow"></span></button></div>`;
      box.querySelector("[data-p]").onclick = () => { if (page > 0) { page--; go(); } };
      box.querySelector("[data-n]").onclick = () => { if (page < pages - 1) { page++; go(); } };
      box.querySelectorAll(".bs").forEach((b) => (b.onclick = () => zoom(r.rows[+b.dataset.i])));
    }
    go();
  }

  function zoom(c) {
    if (!c) return; const u = KV.safeUrl(c.image_url);
    const lb = document.createElement("div"); lb.className = "idc-lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", c.name);
    lb.innerHTML = `<div class="idc-lbin"><div class="idc-lbim" ${u ? `style="background-image:url('${u}')"` : ""}></div><div class="pill-row"><h3 class="pill big ell">${esc(c.name)}</h3><span class="pill mono r-${esc(c.rarity)}">${esc(c.rarity)}</span><span class="pill mono">#${String(c.number).padStart(3, "0")}</span><span class="pill mono ser">${esc(c.ser)}</span>${c.set_name ? `<span class="pill blue">${esc(c.set_name)}</span>` : ""}${c.quantity > 1 ? `<span class="pill lime mono">x${esc(c.quantity)}</span>` : ""}</div>${c.description ? `<p class="ins-desc">${esc(c.description)}</p>` : ""}<small class="muted">Ketuk di mana saja untuk menutup</small></div>`;
    lb.onclick = () => lb.remove(); document.body.appendChild(lb);
  }

  window.KVCard = { open: show, close };
})();
