// content-admin.js v1.9.7: Admin > Konten (kartu menu dan changelog).
(function () {
  const esc = (t) => KV.esc(t), F = ["Baru", "Diubah", "Perbaikan"];
  let el, sub, sel = "remove-bg", ver = "", draft = null, loaded = false, err = "";
  const msg = (e) => /site_content|schema cache|does not exist/i.test((e && e.message) || "") ? "Jalankan docs/supabase_v1.9.7.sql di Supabase SQL Editor." : KV.err(e);
  const inp = (id, label, v, max) => `<label>${label}<input id="${id}" maxlength="${max}" value="${esc(v || "")}"></label>`;
  const LBL = { home: "Beranda", gallery: "Palet", games: "Game", tools: "Alat", about: "Info", settings: "Pengaturan", user: "Profil", globe: "Globe", compass: "Kompas", cards: "Kartu", book: "Buku", cart: "Keranjang", heart: "Hati", portal: "Portal", rank: "Peringkat", clock: "Jam", bell: "Lonceng", friend: "Teman", token: "Token", dollar: "Dolar", help: "Bantuan", search: "Cari", like: "Kristal", triquetra: "Triquetra", laptop: "Laptop", phone: "Ponsel", discord: "Discord", youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram", x: "X" };
  // dropdown: items = [{ v, l, s?, ic? }]
  const dd = (id, items, cur, grid) => {
    const c = items.find((x) => x.v === cur) || items[0], face = (x) => `${x.ic ? `<span class="ico i-${x.ic}"></span>` : ""}<span class="t"><b>${esc(x.l)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</span>`;
    return `<div class="kdd" id="${id}"><button type="button" class="kdd-b" aria-haspopup="listbox" aria-expanded="false">${face(c)}<span class="ico i-arrow r90 car"></span></button><div class="kdd-l${grid ? " grid" : ""}" role="listbox" hidden>${items.map((x) => `<button type="button" role="option" aria-selected="${x === c}" class="${x === c ? "on" : ""}" data-v="${esc(x.v)}">${face(x)}</button>`).join("")}</div></div>`;
  };
  const shut = (keep) => document.querySelectorAll(".kdd").forEach((d) => { if (d === keep) return; d.querySelector(".kdd-l").hidden = true; d.querySelector("[aria-expanded]").setAttribute("aria-expanded", "false"); });
  const bind = (id, fn) => {
    const d = el.querySelector("#" + id), b = d.querySelector(".kdd-b"), l = d.querySelector(".kdd-l");
    b.onclick = () => { shut(d); l.hidden = !l.hidden; b.setAttribute("aria-expanded", !l.hidden); const on = l.querySelector(".on"); if (!l.hidden && on) l.scrollTop = on.offsetTop - l.clientHeight / 2; };
    l.onclick = (e) => { const o = e.target.closest("[data-v]"); if (o) { shut(); fn(o.dataset.v); } };
  };
  document.addEventListener("click", (e) => { if (!KV.inside(e, ".kdd")) shut(); });
  document.addEventListener("keydown", (e) => e.key === "Escape" && shut());
  const uniq = (a) => [...new Map(a.filter(Boolean).map((t) => [t.toLowerCase(), t])).values()];
  const isTool = (k) => KV.content.tools().items.some((t) => t.key === k);
  // tag kartu tool = sub-menu Tools (satu daftar); kartu lain punya daftarnya sendiri
  const tagList = () => isTool(sel) ? KV.content.tools().cats : KV.content.raw("cards")._tags || uniq(KV.content.defs().filter((d) => !isTool(d.key)).map((d) => KV.content.merged(d).tag));
  function combo() {
    const box = el.querySelector("#kc-tag"), inp = box.querySelector("input"), l = box.querySelector(".kdd-l"), tog = box.querySelector(".kc-tog");
    const paint = (all) => {
      const q = all ? "" : inp.value.trim().toLowerCase(), list = tagList().filter((t) => t.toLowerCase().includes(q));
      l.innerHTML = list.map((t) => `<div class="kc-opt"><button type="button" data-v="${esc(t)}">${esc(t)}</button><button type="button" class="kc-del" data-del="${esc(t)}" aria-label="Hapus ${esc(t)} dari daftar">×</button></div>`).join("") ||
        `<small class="kc-new">${q ? "Tag baru, masuk daftar setelah disimpan." : "Daftar masih kosong."}</small>`;
    };
    const open = (v, all) => { if (v) { shut(box); paint(all); } l.hidden = !v; inp.setAttribute("aria-expanded", v); };
    inp.onfocus = () => open(true, true);
    inp.oninput = () => { draft.tag = inp.value; open(true); };
    tog.onclick = () => open(l.hidden, true);
    l.onclick = async (e) => {
      e.stopPropagation(); // daftar dibangun ulang, jangan dianggap klik di luar
      const del = e.target.closest("[data-del]"), v = e.target.closest("[data-v]");
      if (v) { inp.value = draft.tag = v.dataset.v; open(false); return; }
      if (!del) return;
      try { const all = Object.assign({}, KV.content.raw("cards")), left = tagList().filter((t) => t !== del.dataset.del);
        if (isTool(sel)) all._tools = Object.assign({}, KV.content.tools(), { cats: left }); else all._tags = left;
        await KV.content.save("cards", all); paint(true); } catch (x) { KV.toast(msg(x)); }
    };
  }
  async function run(btn, fn, ok) {
    btn.disabled = true;
    try { await fn(); KV.toast(ok); draft = null; draw(); } catch (e) { KV.toast(msg(e)); btn.disabled = false; }
  }
  function cards() {
    const C = KV.content, def = C.defs().find((d) => d.key === sel) || C.defs()[0];
    draft = draft || C.merged(def);
    el.innerHTML = head("Kartu Menu") + `<div class="card kc-f"><label>Kartu yang diedit</label>${dd("kc-l", C.defs().map((d) => { const m = C.merged(d); return { v: d.key, l: m.name, s: m.tag, ic: m.icon }; }), def.key)}</div>` +
      `<div class="card kc-f">${inp("kc-n", "Nama", draft.name, 40)}${def.desc || isTool(def.key) ? inp("kc-d", "Deskripsi", draft.desc, 90) : ""}<label for="kc-t">${isTool(def.key) ? "Tag (sub-menu Tools; pilih atau ketik baru)" : "Tag (pilih atau ketik baru; kosongkan untuk menyembunyikan)"}</label><div class="kdd kc-combo" id="kc-tag"><input id="kc-t" maxlength="18" autocomplete="off" role="combobox" aria-expanded="false" value="${esc(draft.tag || "")}"><button type="button" class="kc-tog" aria-label="Buka daftar kapsul"><span class="ico i-arrow r90 car"></span></button><div class="kdd-l" hidden></div></div>` +
      `<label>Ikon</label>${dd("kc-i", C.ICONS.map((i) => ({ v: i, l: LBL[i] || i, ic: i })), draft.icon, true)}` +
      `<div class="row"><button class="btn lime" id="kc-s" type="button">Simpan</button><button class="btn ghost" id="kc-r" type="button">Kembalikan bawaan</button></div></div>`;
    const q = (i) => el.querySelector("#" + i);
    combo();
    el.querySelectorAll("#kc-n,#kc-d").forEach((x) => (x.oninput = () => (draft[{ "kc-n": "name", "kc-d": "desc" }[x.id]] = x.value)));
    bind("kc-l", (v) => { sel = v; draft = null; draw(); });
    bind("kc-i", (v) => { draft.icon = v; draw(); });
    const write = async (v) => { const all = Object.assign({}, C.raw("cards")); v ? (all[def.key] = v) : delete all[def.key];
      if (v && v.tag) { if (isTool(def.key)) all._tools = Object.assign({}, C.tools(), { cats: uniq([...C.tools().cats, v.tag]) }); else all._tags = uniq([...tagList(), v.tag]); } await C.save("cards", all); KV.audit("content.card", def.key); };
    q("kc-s").onclick = (e) => { if (!draft.name.trim()) return KV.toast("Nama wajib diisi."); run(e.target, () => write({ name: draft.name.trim(), desc: draft.desc.trim(), tag: draft.tag.trim(), icon: draft.icon }), "Tersimpan."); };
    q("kc-r").onclick = (e) => run(e.target, () => write(null), "Dikembalikan ke bawaan.");
  }
  function log() {
    const C = KV.content, list = C.changelog();
    if (!draft) {
      const x = list.find((y) => y.v === ver);
      draft = x ? { v: x.v, d: x.d, n: x.n } : { v: "", d: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }), n: "" };
      F.forEach((k) => (draft[k] = ((x && x[k]) || []).join("\n")));
    }
    const isNew = !ver;
    el.innerHTML = head("Changelog") + `<div class="card kc-f"><label>Versi yang diedit</label>${dd("cl-l", [{ v: "", l: "+ Versi baru", s: "Tulis catatan rilis baru" }, ...list.map((x) => ({ v: x.v, l: x.v + " · " + x.n, s: x.d }))], ver)}</div>` +
      `<div class="card kc-f">${inp("cl-v", "Versi (mis. v1.9.8)", draft.v, 12)}${inp("cl-d", "Tanggal", draft.d, 24)}${inp("cl-n", "Judul", draft.n, 90)}` +
      F.map((k) => `<label>${k} (satu poin per baris)<textarea id="cl-${k}" rows="4" maxlength="4000">${esc(draft[k])}</textarea></label>`).join("") +
      `<div class="row"><button class="btn lime" id="cl-s" type="button">Simpan</button>${isNew ? "" : `<button class="btn dng" id="cl-x" type="button">Hapus versi</button>`}</div></div>`;
    const q = (i) => el.querySelector("#" + i);
    el.querySelector("#cl-v").closest(".kc-f").oninput = (e) => (draft[e.target.id.slice(3)] = e.target.value);
    if (!isNew) q("cl-v").readOnly = true;
    bind("cl-l", (v) => { ver = v; draft = null; draw(); });
    const write = async (item, removed) => {
      const o = C.raw("changelog"), v = item ? item.v : removed;
      const items = (o.items || []).filter((x) => x.v !== v), del = (o.del || []).filter((x) => x !== v);
      item ? items.push(item) : del.push(v);
      await C.save("changelog", { items, del }); KV.audit(item ? "content.changelog" : "content.changelog_delete", v);
    };
    q("cl-s").onclick = (e) => {
      const v = draft.v.trim();
      if (!/^v\d+(\.\d+){0,2}$/.test(v) || !draft.n.trim()) return KV.toast("Isi versi (format v1.9.8) dan judul.");
      if (isNew && list.some((x) => x.v === v)) return KV.toast("Versi itu sudah ada.");
      const item = { v, d: draft.d.trim(), n: draft.n.trim() }; F.forEach((k) => (item[k] = draft[k].split("\n").map((s) => s.trim()).filter(Boolean)));
      run(e.target, async () => { await write(item); ver = v; }, "Changelog tersimpan.");
    };
    if (!isNew) q("cl-x").onclick = (e) => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Klik lagi untuk hapus"; return; } run(b, async () => { await write(null, ver); ver = ""; }, "Versi dihapus."); };
  }
  // ---- Tools Menu ----
  const COLORS = ["blue", "mint", "pink", "violet", "accent", "lime"], STAT = [{ v: "on", l: "Aktif", s: "Bisa dibuka" }, { v: "soon", l: "Segera hadir", s: "Tampil, belum bisa dibuka" }, { v: "off", l: "Disembunyikan", s: "Tidak tampil" }];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const saveTools = async (t, cards, what) => { const all = Object.assign({}, KV.content.raw("cards"), cards, { _tools: t }); await KV.content.save("cards", all); KV.audit("content.tools", what); };
  const two = (b, fn) => { if (b.dataset.sure) return fn(); b.dataset.sure = 1; b.textContent = "Klik lagi"; };
  const move = (a, i, d) => { const j = i + d; if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; return a; };
  // roda warna HSV + kecerahan + kode hex
  const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgb2hsv = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const v = Math.max(r, g, b), d = v - Math.min(r, g, b), h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, v ? d / v : 0, v]; };
  const hsv2rgb = (h, s, v) => [5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); });
  const toHex = (c) => "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("");
  const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
  function picker(start) {
    const box = el.querySelector("#tl-pick"), cv = box.querySelector("canvas"), dot = box.querySelector(".cp-dot"), val = box.querySelector("[type=range]"), txt = box.querySelector(".cp-hex"), prev = box.querySelector(".cp-prev");
    const g = cv.getContext("2d"), N = cv.width, R = N / 2;
    let [h, s, v] = rgb2hsv(hex2rgb(isHex(start) ? start : "#7ac8ff"));
    const wheel = () => {
      const img = g.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x - R + 0.5, dy = y - R + 0.5, d = Math.hypot(dx, dy); if (d > R) continue;
        const c = hsv2rgb((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, d / R, v), i = (y * N + x) * 4;
        img.data.set([c[0], c[1], c[2], Math.min(1, R - d) * 255], i);
      }
      g.putImageData(img, 0, 0);
    };
    const show = (keepText) => {
      const hex = toHex(hsv2rgb(h, s, v)), a = h * Math.PI / 180;
      dot.style.left = 50 + Math.cos(a) * s * 50 + "%"; dot.style.top = 50 + Math.sin(a) * s * 50 + "%"; dot.style.background = prev.style.background = hex;
      val.value = Math.round(v * 100); val.style.setProperty("--full", toHex(hsv2rgb(h, s, 1))); if (!keepText) txt.value = hex.toUpperCase();
    };
    const commit = (keepText) => { draft.color = toHex(hsv2rgb(h, s, v)); show(keepText); el.querySelectorAll("#tl-color button").forEach((b) => b.classList.toggle("on", b.classList.contains("kc-custom"))); };
    const at = (e) => {
      const r = cv.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1;
      h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; s = Math.min(1, Math.hypot(dx, dy)); commit();
    };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); at(e); };
    cv.onpointermove = (e) => { if (cv.hasPointerCapture(e.pointerId)) at(e); };
    val.oninput = () => { v = val.value / 100; wheel(); commit(); };
    txt.oninput = () => { let t = txt.value.trim(); if (t[0] !== "#") t = "#" + t; if (isHex(t)) { [h, s, v] = rgb2hsv(hex2rgb(t)); wheel(); commit(true); } };
    txt.onblur = () => show();
    wheel(); show();
  }
  let pickOpen = false;
  function toolForm() {
    const C = KV.content, t = clone(C.tools()), isNew = sel === "" ;
    const it = t.items.find((x) => x.key === sel);
    if (!it && !isNew) sel = t.items.length ? t.items[0].key : "";
    const cur = t.items.find((x) => x.key === sel), builtin = cur && C.DEF.some((d) => d.key === cur.key);
    const name = (k) => C.merged(C.defs().find((d) => d.key === k));
    draft = draft || (cur ? Object.assign({}, name(cur.key), cur) : { name: "", desc: "", tag: t.cats[0] || "", icon: "tools", color: "blue", status: "soon", href: "" });
    el.innerHTML = head("Daftar Tool") + `<div class="card kc-f"><label>Tool yang diedit</label>${dd("tl-s", [...t.items.map((x) => { const m = name(x.key); return { v: x.key, l: m.name, s: [m.tag, STAT.find((y) => y.v === x.status).l].filter(Boolean).join(" · "), ic: m.icon }; }), { v: "", l: "+ Tool baru", s: "Tambah tool atau tautan" }], sel)}</div>` +
      `<div class="card kc-f">${inp("tl-name", "Nama", draft.name, 40)}${inp("tl-desc", "Deskripsi", draft.desc, 90)}` +
      `<label>Tag (sub-menu)</label>${dd("tl-tag", [{ v: "", l: "Tanpa tag" }, ...t.cats.map((c) => ({ v: c, l: c }))], t.cats.find((c) => c.toLowerCase() === (draft.tag || "").toLowerCase()) || "")}` +
      `<label>Ikon</label>${dd("tl-icon", C.ICONS.map((i) => ({ v: i, l: LBL[i] || i, ic: i })), draft.icon, true)}` +
      `<label>Warna kartu</label><div class="kc-sw" id="tl-color">${COLORS.map((c) => `<button type="button" data-c="${c}" style="--c:var(--${c})" aria-label="Warna ${c}" class="${draft.color === c ? "on" : ""}"></button>`).join("")}<button type="button" class="kc-custom${isHex(draft.color) ? " on" : ""}" aria-label="Warna kustom" title="Warna kustom" aria-expanded="${pickOpen}"></button></div>` +
      `<div class="cp" id="tl-pick"${pickOpen ? "" : " hidden"}><div class="cp-wheel"><canvas width="200" height="200" aria-label="Roda warna"></canvas><span class="cp-dot"></span></div><div class="cp-side"><label>Kecerahan<input type="range" min="0" max="100"></label><label>Kode hex<span class="cp-code"><span class="cp-prev"></span><input class="cp-hex" maxlength="7" spellcheck="false" autocapitalize="off"></span></label></div></div>` +
      `<label>Status</label>${dd("tl-status", STAT, draft.status)}${inp("tl-href", "Alamat (nama halaman seperti remove-bg, atau https://...)", draft.href, 200)}` +
      `<div class="row"><button class="btn lime" type="button" id="tl-ok">Simpan</button>${cur ? `<button class="btn ghost" type="button" id="tl-up">Naikkan</button><button class="btn ghost" type="button" id="tl-down">Turunkan</button>${builtin ? "" : `<button class="btn dng" type="button" id="tl-del">Hapus tool</button>`}` : ""}</div></div>`;
    const q = (i) => el.querySelector("#" + i), pickTo = (k) => (v) => { draft[k] = v; draw(); };
    bind("tl-s", (v) => { sel = v; draft = null; draw(); }); bind("tl-tag", pickTo("tag")); bind("tl-icon", pickTo("icon")); bind("tl-status", pickTo("status"));
    el.querySelectorAll("#tl-name,#tl-desc,#tl-href").forEach((x) => (x.oninput = () => (draft[x.id.slice(3)] = x.value)));
    q("tl-color").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.c) { draft.color = b.dataset.c; pickOpen = false; return draw(); }
      pickOpen = !pickOpen; q("tl-pick").hidden = !pickOpen; b.setAttribute("aria-expanded", pickOpen); if (pickOpen) picker(draft.color);
    };
    if (pickOpen) picker(draft.color);
    q("tl-ok").onclick = (e) => {
      const nm = draft.name.trim(), link = draft.href.trim();
      if (!nm) return KV.toast("Nama wajib diisi.");
      if (link && !/^([a-z0-9-]+(#[\w-]*)?|https:\/\/\S+)$/i.test(link)) return KV.toast("Alamat harus nama halaman atau diawali https://");
      if (draft.status === "on" && !link) return KV.toast("Tool aktif butuh alamat.");
      let key = cur && cur.key;
      if (!key) { key = C.slug(nm); if (!key.replace(/-/g, "") || C.defs().some((d) => d.key === key)) return KV.toast("Nama itu sudah dipakai."); }
      const row = { key, href: link, status: draft.status, color: draft.color };
      cur ? (t.items[t.items.findIndex((x) => x.key === key)] = row) : t.items.push(row);
      run(e.target, async () => { await saveTools(t, { [key]: { name: nm, desc: draft.desc.trim(), tag: draft.tag, icon: draft.icon } }, key); sel = key; }, "Tool tersimpan.");
    };
    if (!cur) return;
    const shift = (d) => (e) => { move(t.items, t.items.findIndex((x) => x.key === cur.key), d); run(e.target, () => saveTools(t, {}, "urutan"), "Urutan diubah."); };
    q("tl-up").onclick = shift(-1); q("tl-down").onclick = shift(1);
    if (!builtin) q("tl-del").onclick = (e) => two(e.target, () => { t.items = t.items.filter((x) => x.key !== cur.key); run(e.target, async () => { await saveTools(t, {}, "hapus " + cur.key); sel = ""; }, "Tool dihapus."); });
  }
  function catForm() {
    const C = KV.content, t = clone(C.tools()), tag = (k) => (C.merged(C.defs().find((d) => d.key === k)).tag || "").toLowerCase();
    el.innerHTML = head("Sub-menu") + `<div class="card kc-f" id="tc">${t.cats.map((c, i) => `<div class="tc-row" data-i="${i}"><input value="${esc(c)}" maxlength="18" aria-label="Nama sub-menu"><small>${t.items.filter((x) => tag(x.key) === c.toLowerCase()).length} tool</small><button type="button" class="btn sm ghost" data-a="up" aria-label="Naikkan">↑</button><button type="button" class="btn sm ghost" data-a="down" aria-label="Turunkan">↓</button><button type="button" class="btn sm lime" data-a="ok">Simpan</button><button type="button" class="btn sm dng" data-a="del">Hapus</button></div>`).join("") || "<p>Belum ada sub-menu.</p>"}` +
      `<div class="tc-row"><input id="tc-new" maxlength="18" placeholder="Sub-menu baru, mis. 3D" aria-label="Sub-menu baru"><button type="button" class="btn sm lime" data-a="add">Tambah</button></div></div>`;
    el.querySelector("#tc").onclick = (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a, row = b.closest(".tc-row"), i = +row.dataset.i, old = t.cats[i], val = row.querySelector("input").value.trim();
      const taken = t.cats.some((c, n) => n !== (a === "add" ? -1 : i) && c.toLowerCase() === val.toLowerCase());
      const cards = {};
      if ((a === "add" || a === "ok") && (!C.slug(val).replace(/-/g, "") || taken)) return KV.toast(taken ? "Sub-menu itu sudah ada." : "Isi nama dengan huruf atau angka.");
      const commit = () => run(b, () => saveTools(t, cards, "sub-menu"), "Sub-menu diperbarui.");
      // tool yang memakai nama lama ikut berubah
      const retag = (to) => t.items.forEach((x) => { if (tag(x.key) === old.toLowerCase()) cards[x.key] = Object.assign({}, C.merged(C.defs().find((d) => d.key === x.key)), { tag: to }); });
      if (a === "add") t.cats.push(val);
      else if (a === "ok") { retag(val); t.cats[i] = val; }
      else if (a === "del") return two(b, () => { retag(""); t.cats.splice(i, 1); commit(); });
      else move(t.cats, i, a === "up" ? -1 : 1);
      commit();
    };
  }
  function menuForm() {
    const C = KV.content, t = clone(C.tools());
    draft = draft || Object.assign({}, t.menu);
    el.innerHTML = head("Menu") + `<div class="card kc-f">${inp("tm-name", "Nama menu", draft.name, 18)}${inp("tm-desc", "Deskripsi (tampil di bar atas)", draft.desc, 50)}<label>Ikon menu</label>${dd("tm-icon", C.ICONS.map((i) => ({ v: i, l: LBL[i] || i, ic: i })), draft.icon, true)}<div class="row"><button class="btn lime" type="button" id="tm-ok">Simpan</button></div></div>`;
    el.querySelectorAll("#tm-name,#tm-desc").forEach((x) => (x.oninput = () => (draft[x.id.slice(3)] = x.value)));
    bind("tm-icon", (v) => { draft.icon = v; draw(); });
    el.querySelector("#tm-ok").onclick = (e) => { if (!draft.name.trim()) return KV.toast("Nama wajib diisi."); t.menu = { name: draft.name.trim(), desc: draft.desc.trim(), icon: draft.icon }; run(e.target, () => saveTools(t, {}, "menu"), "Menu tersimpan."); };
  }
  const head = (t) => `<div class="sec-h"><h2>${t}</h2></div>` + (err ? `<div class="card empty">${esc(err)}</div>` : "");
  const here = () => document.querySelector('[data-g="konten"].on, [data-g="tmenu"].on');
  const draw = () => here() && ({ cl: log, tl: toolForm, tc: catForm, tm: menuForm }[sub] || cards)();
  window.KVContentAdmin = {
    async render(target, s) {
      el = target; if (s !== sub) { sub = s; draft = null; }
      if (!loaded) { el.innerHTML = KV.skel("line", 4); const e = await KV.content.load().catch((x) => x); err = e ? msg(e) : ""; loaded = !e; if (!here()) return; }
      draw();
    },
  };
})();
