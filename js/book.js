// book.js v0.8 — Binder per akun: halaman slot, siluet kartu yang belum dimiliki, inspect 3D, sort/filter.
(function () {
  const root = document.getElementById("book");
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RAR = ["C", "U", "R", "SR", "UR", "LGND", "MYTH"], RN = { C: "Common", U: "Uncommon", R: "Rare", SR: "Super Rare", UR: "Ultra Rare", LGND: "Legendary", MYTH: "Mythical" };
  const reduced = () => localStorage.getItem("kv-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const sfx = (n, r, v) => window.KVSfx && KVSfx.play(n, r || 1, v || 1, 0);
  let S = { cards: [], sets: [], own: new Map(), q: "", set: "", have: "", rar: "", sort: "num", page: 0, per: 9, dir: 1 }, started = false, list = [];

  async function load() {
    const [c, s, u] = await Promise.all([
      sb.from("cards").select("id,name,number,rarity,set_id,image_url,description").eq("is_active", true).order("number"),
      sb.from("sets").select("id,name,sort_order").eq("is_active", true).order("sort_order"),
      sb.from("user_cards").select("card_id,quantity,first_obtained_at"),
    ]);
    const err = c.error || s.error || u.error;
    if (err) { root.innerHTML = `<div class="card empty">${esc(KV.err(err))}</div>`; return; }
    S.cards = c.data; S.sets = s.data; S.own = new Map(u.data.map((r) => [r.card_id, r]));
    render();
  }
  const setOf = (id) => S.sets.find((x) => x.id === id);
  const setIdx = (id) => { const i = S.sets.findIndex((x) => x.id === id); return i < 0 ? 999 : i; };

  function compute() {
    const q = S.q.toLowerCase();
    list = S.cards.filter((c) => (!S.set || (S.set === "none" ? !c.set_id : c.set_id === S.set)) && (!S.rar || c.rarity === S.rar) &&
      (S.have === "" || (S.have === "own") === S.own.has(c.id)) &&
      (!q || (S.own.has(c.id) && c.name.toLowerCase().includes(q)) || String(c.number) === q));
    const o = (c) => S.own.get(c.id);
    const by = {
      num: (a, b) => setIdx(a.set_id) - setIdx(b.set_id) || a.number - b.number,
      rar: (a, b) => RAR.indexOf(b.rarity) - RAR.indexOf(a.rarity) || a.number - b.number,
      name: (a, b) => (o(b) ? 1 : 0) - (o(a) ? 1 : 0) || a.name.localeCompare(b.name),
      new: (a, b) => (o(b) ? new Date(o(b).first_obtained_at) : 0) - (o(a) ? new Date(o(a).first_obtained_at) : 0),
      qty: (a, b) => (o(b) ? o(b).quantity : 0) - (o(a) ? o(a).quantity : 0) || a.number - b.number,
    };
    list.sort(by[S.sort]);
  }
  const opts = (arr, cur) => arr.map(([v, l]) => `<option value="${v}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("");

  function render() {
    const have = S.cards.filter((c) => S.own.has(c.id)).length, pct = S.cards.length ? Math.round((have / S.cards.length) * 100) : 0;
    root.innerHTML =
      `<div class="bk-stat"><div class="card"><span class="eyebrow">Koleksi</span><div class="tk-big">${have}<small>dari ${S.cards.length} kartu · ${pct}%</small></div><div class="bar"><i style="width:${pct}%"></i></div></div>` +
      `<div class="card bk-sets">${S.sets.map((s) => { const t = S.cards.filter((c) => c.set_id === s.id), h = t.filter((c) => S.own.has(c.id)).length; return `<button class="bk-set${S.set === s.id ? " on" : ""}" data-s="${s.id}"><b>${esc(s.name)}</b><small>${h}/${t.length}</small></button>`; }).join("") || `<small class="muted">Belum ada set.</small>`}</div></div>` +
      `<div class="tb2"><input id="q" type="search" placeholder="Cari nama atau nomor" value="${esc(S.q)}" aria-label="Cari kartu">` +
      `<select id="fs" aria-label="Set"><option value="">Semua set</option>${S.sets.map((s) => `<option value="${s.id}"${S.set === s.id ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select>` +
      `<select id="fh" aria-label="Kepemilikan">${opts([["", "Semua kartu"], ["own", "Dimiliki"], ["miss", "Belum dimiliki"]], S.have)}</select>` +
      `<select id="fr" aria-label="Rarity"><option value="">Semua rarity</option>${RAR.map((r) => `<option value="${r}"${S.rar === r ? " selected" : ""}>${RN[r]}</option>`).join("")}</select>` +
      `<select id="so" aria-label="Urutkan">${opts([["num", "Urut nomor"], ["rar", "Rarity tertinggi"], ["name", "Nama A-Z"], ["new", "Terbaru didapat"], ["qty", "Jumlah terbanyak"]], S.sort)}</select></div>` +
      `<div id="pg"></div>`;
    $("#q").oninput = (e) => { S.q = e.target.value; S.page = 0; const p = e.target.selectionStart; renderPage(); };
    $("#fs").onchange = (e) => { S.set = e.target.value; S.page = 0; render(); };
    $("#fh").onchange = (e) => { S.have = e.target.value; S.page = 0; renderPage(); };
    $("#fr").onchange = (e) => { S.rar = e.target.value; S.page = 0; renderPage(); };
    $("#so").onchange = (e) => { S.sort = e.target.value; S.page = 0; renderPage(); };
    root.querySelectorAll(".bk-set").forEach((b) => (b.onclick = () => { S.set = S.set === b.dataset.s ? "" : b.dataset.s; S.page = 0; render(); }));
    renderPage();
  }

  function slot(c) {
    const o = S.own.get(c.id), n = String(c.number).padStart(3, "0");
    return o
      ? `<button class="bs own" data-id="${c.id}" aria-label="${esc(c.name)}"><span class="bs-im" style="background-image:url('${esc(c.image_url)}')"></span><span class="bs-t"><b>#${n}</b> ${esc(c.name)}</span><span class="rar r-${c.rarity}">${c.rarity}</span>${o.quantity > 1 ? `<span class="bs-q">x${o.quantity}</span>` : ""}</button>`
      : `<button class="bs miss" data-id="${c.id}" aria-label="Kartu ${n} belum dimiliki"><span class="bs-im sil" style="background-image:url('${esc(c.image_url)}')"></span><span class="bs-t">#${n} ???</span></button>`;
  }
  function renderPage(dir) {
    compute();
    const w = innerWidth; S.per = w < 520 ? 6 : w < 900 ? 8 : 9; const pages = Math.max(1, Math.ceil(list.length / S.per)); S.page = Math.min(S.page, pages - 1);
    const items = list.slice(S.page * S.per, S.page * S.per + S.per), pg = $("#pg");
    pg.innerHTML = `<div class="binder"><div class="rings"><i></i><i></i><i></i><i></i></div><div class="bk-page${dir ? " flip" + (dir > 0 ? "n" : "p") : ""}" id="bkp">` +
      (items.length ? `<div class="bk-grid">${items.map(slot).join("")}</div>` : `<div class="empty" style="padding:2rem">Tidak ada kartu yang cocok.</div>`) + `</div></div>` +
      `<div class="bk-nav"><button class="ibtn" id="bp" aria-label="Halaman sebelumnya"${S.page ? "" : " disabled"}><span class="ico i-arrow r180"></span></button><span class="cap">Halaman ${S.page + 1} / ${pages} · ${list.length} kartu</span><button class="ibtn" id="bn" aria-label="Halaman berikutnya"${S.page < pages - 1 ? "" : " disabled"}><span class="ico i-arrow"></span></button></div>`;
    const go = (d) => { const np = S.page + d; if (np < 0 || np >= pages) return; S.page = np; sfx("cardslide", 1.1, 0.7); renderPage(d); };
    $("#bp").onclick = () => go(-1); $("#bn").onclick = () => go(1);
    pg.querySelectorAll(".bs").forEach((b) => (b.onclick = () => inspect(list.findIndex((c) => c.id === b.dataset.id))));
    let sx = 0, sy = 0; const pgEl = $("#bkp");
    pgEl.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
    pgEl.addEventListener("pointerup", (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1); });
  }
  addEventListener("resize", () => { if (list.length) { const old = S.per; const w = innerWidth, np = w < 520 ? 6 : w < 900 ? 8 : 9; if (np !== old) renderPage(); } });

  // ---------- inspect 3D ----------
  function inspect(idx) {
    if (idx < 0) return;
    const ov = document.createElement("div"); ov.className = "ov ins"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); document.body.appendChild(ov); document.body.style.overflow = "hidden";
    let i = idx, ry = -18, rx = 8, vy = 0, drag = false, lx = 0, ly = 0, raf, auto = true, last = performance.now();
    const close = () => { cancelAnimationFrame(raf); ov.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", key); };
    const key = (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") nav(1); if (e.key === "ArrowLeft") nav(-1); };
    document.addEventListener("keydown", key);
    function draw() {
      const c = list[i], o = S.own.get(c.id), set = setOf(c.set_id), n = String(c.number).padStart(3, "0");
      ov.innerHTML = `<button class="ibtn ov-x" aria-label="Tutup"><span class="xx"></span></button>` +
        `<div class="ins-wrap"><button class="ibtn ins-a l" aria-label="Sebelumnya"><span class="ico i-arrow r180"></span></button>` +
        `<div class="ins-stage" id="is"><div class="ins-card" id="ic"><div class="icf front ${o ? "" : "sil"}" style="background-image:url('${esc(c.image_url)}')"><i class="ic-gloss"></i></div><div class="icf back"><img src="assets/logo.png" alt=""><i class="ic-gloss"></i></div></div></div>` +
        `<button class="ibtn ins-a r" aria-label="Berikutnya"><span class="ico i-arrow"></span></button></div>` +
        `<div class="ins-info"><h3>${o ? esc(c.name) : "Belum dimiliki"} <span class="rar r-${c.rarity}">${c.rarity}</span></h3>` +
        `<p class="muted">#${n} · ${esc(set ? set.name : "Tanpa set")} · ${RN[c.rarity]}${o ? ` · Dimiliki x${o.quantity}` : ""}</p>` +
        (o ? `<p>${esc(c.description || "Belum ada deskripsi.")}</p><small class="muted">Pertama didapat ${new Date(o.first_obtained_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</small>` : `<p class="muted">Buka pack untuk mendapatkan kartu ini.</p>`) +
        `<small class="muted">Seret untuk memutar. Ketuk dua kali untuk mengembalikan.</small></div>`;
      $(".ov-x", ov).onclick = close; $(".ins-a.l", ov).onclick = () => nav(-1); $(".ins-a.r", ov).onclick = () => nav(1);
      const st = $("#is", ov), ic = $("#ic", ov);
      st.addEventListener("pointerdown", (e) => { drag = true; auto = false; lx = e.clientX; ly = e.clientY; st.setPointerCapture(e.pointerId); });
      st.addEventListener("pointermove", (e) => { if (!drag) return; vy = (e.clientX - lx) * 0.6; ry += vy; rx = Math.max(-35, Math.min(35, rx - (e.clientY - ly) * 0.4)); lx = e.clientX; ly = e.clientY; });
      const up = () => { drag = false; }; st.addEventListener("pointerup", up); st.addEventListener("pointercancel", up);
      st.addEventListener("dblclick", () => { ry = Math.round(ry / 360) * 360 - 18; rx = 8; vy = 0; auto = true; });
      const frame = (n) => { const dt = Math.min(0.05, (n - last) / 1000); last = n;
        if (!drag) { if (auto && !reduced()) ry += Math.sin(n / 1400) * 0.25; else { ry += vy; vy *= 0.94; if (Math.abs(vy) < 0.05) vy = 0; } }
        const a = ((ry % 360) + 360) % 360;
        ic.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; ic.style.setProperty("--gx", 50 + Math.sin((ry * Math.PI) / 180) * 50 + "%"); ic.style.setProperty("--gy", 50 + rx + "%");
        raf = requestAnimationFrame(frame); };
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    function nav(d) { const n = i + d; if (n < 0 || n >= list.length) return; i = n; ry = -18; rx = 8; vy = 0; auto = true; sfx("cardslide", 1.2, 0.6); draw(); }
    draw();
  }

  function start(user) {
    if (started) return; started = true;
    if (!user) { root.innerHTML = `<div class="card empty"><p>Masuk untuk melihat binder koleksimu.</p><a class="btn lime" href="login">Masuk / Daftar</a></div>`; return; }
    load();
  }
  document.addEventListener("kv-auth", (e) => start(e.detail && e.detail.user));
  if (window.KVLayout && KVLayout.me) start(KVLayout.me.user);
})();
