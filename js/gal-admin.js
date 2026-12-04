// v1.9.3: Admin Dashboard > Gallery (dipindah dari "Mode Admin" di halaman Gallery).
// Statistik, upload banyak dengan form lengkap per karya + metadata otomatis, edit, ganti gambar, publish/draft, unggulan, urutan, hapus, aksi massal.
// Keamanan asli = RLS di database (kv_gal_admin / is_admin()). Dipanggil admin.js lewat KVGalAdmin.render(el).
(function () {
  const $ = (s, r = document) => r.querySelector(s), esc = (t) => KV.esc(t), G = window.KVGal;
  const S = { items: [], loaded: false, loading: false, err: "", q: "", sort: "manual", st: "all", album: "", sel: new Set(), el: null };
  const likes = (i) => i.like_count | 0;

  // ---------- pemrosesan gambar + metadata otomatis ----------
  const cvs = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const toBlob = (c, q) => new Promise((r) => c.toBlob((b) => r(b), "image/webp", q));
  const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s, l]; };
  const hue = (h, s, l) => l < .15 ? "hitam" : l > .9 ? "putih" : s < .12 ? "abu-abu" : h < 15 || h >= 345 ? "merah" : h < 40 ? "oranye" : h < 70 ? "kuning" : h < 165 ? "hijau" : h < 200 ? "tosca" : h < 255 ? "biru" : h < 295 ? "ungu" : "pink";
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  function analyze(img, name) {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = 64 / Math.max(w, h), c = cvs(w * k, h * k), x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, bins = new Map(); let R = 0, G2 = 0, B = 0, n = 0, Sa = 0, clear = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 250) clear++; if (d[i + 3] < 40) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; R += r; G2 += g; B += b; n++; Sa += rgb2hsl(r, g, b)[1];
      const key = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5), e = bins.get(key) || [0, 0, 0, 0]; e[0]++; e[1] += r; e[2] += g; e[3] += b; bins.set(key, e); }
    n = n || 1; const top = [...bins.values()].sort((a, b) => b[0] - a[0]).slice(0, 5).map((e) => [e[1] / e[0], e[2] / e[0], e[3] / e[0]]);
    const avg = [R / n, G2 / n, B / n], [ah, , al] = rgb2hsl(...avg), dom = rgb2hsl(...(top[0] || avg)), sat = Sa / n, ratio = w / h;
    const hc = cvs(8, 8), hx = hc.getContext("2d", { willReadFrequently: true }); hx.drawImage(img, 0, 0, 8, 8); const hd = hx.getImageData(0, 0, 8, 8).data, gr = []; for (let i = 0; i < 256; i += 4) gr.push((hd[i] + hd[i + 1] + hd[i + 2]) / 3);
    const m = gr.reduce((a, b) => a + b, 0) / 64; let bits = ""; gr.forEach((v) => (bits += v > m ? "1" : "0")); const phash = bits.match(/.{4}/g).map((b) => parseInt(b, 2).toString(16)).join("");
    const tags = [ratio > 2 ? "panorama" : ratio > 1.15 ? "lanskap" : ratio < .87 ? "potret" : "persegi", hue(...dom)];
    if (Math.max(w, h) >= 2000) tags.push("resolusi-tinggi"); if (al < .3) tags.push("gelap"); else if (al > .72) tags.push("terang");
    if (sat > .5) tags.push("vivid"); else if (sat < .12) tags.push("monokrom"); else if (sat < .25) tags.push("pastel");
    if (clear > c.width * c.height * .01) tags.push("transparan"); const warm = ah < 70 || ah > 300;
    if (sat >= .12) tags.push(warm ? "hangat" : ah > 150 && ah < 270 ? "dingin" : "netral");
    const title = String(name || "Karya").replace(/\.[^.]+$/, "").replace(/\(\d+\)|copy|salinan/gi, " ").replace(/[-_.]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\p{L}/gu, (m2) => m2.toUpperCase()).slice(0, 120) || "Karya";
    return { w, h, tags: [...new Set(tags)], colors: top.map((t) => hex(...t)), avg: hex(...avg), phash, title, alt: (title + ". Karya desain " + tags[0] + ", dominan warna " + hue(...dom) + ".").slice(0, 300) };
  }
  const ham = (a, b) => { let n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { let v = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (v) { n += v & 1; v >>= 1; } } return n; };
  async function process(file) {
    if (!file.type.startsWith("image/")) throw new Error("Bukan gambar: " + file.name);
    if (file.size > 25e6) throw new Error("Maksimal 25 MB: " + file.name);
    const img = await KV.loadImage(file), meta = analyze(img, file.name), w = meta.w, h = meta.h;
    const mk = async (max, q) => { const k = Math.min(1, max / Math.max(w, h)), c = cvs(w * k, h * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return { c, blob: await toBlob(c, q) }; };
    const full = await mk(1800, .86), th = await mk(640, .8);
    const dup = S.items.find((i) => i.phash && ham(i.phash, meta.phash) <= 5), al = S.items.map((i) => i.album).find((a) => a && file.name.toLowerCase().includes(a.toLowerCase())) || "";
    return { ...meta, album: al, full: full.blob, thumb: th.blob, prev: th.c, dup: dup ? dup.title : "", bytes: full.blob.size + th.blob.size };
  }
  async function putFile(path, blob) { const { error } = await sb.storage.from(G.BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || "image/webp", cacheControl: "31536000" }); if (error) throw error; }
  const rm = (i) => sb.storage.from(G.BUCKET).remove([i.image_path, i.thumb_path]);
  const albumsOf = () => [...new Set(S.items.map((i) => i.album).filter(Boolean))].sort();
  const dl = (id) => `<datalist id="${id}">${albumsOf().map((a) => `<option value="${esc(a)}">`).join("")}</datalist>`;
  let me = null; const user = async () => { if (!me) me = await KV.getUser(); return me; };

  // ---------- modal profesional ----------
  function modal({ title, sub, icon, color, body, foot, wide }) {
    const m = document.createElement("div"); m.className = "gl-md";
    m.innerHTML = `<div class="gm-card${wide ? " wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header class="gm-h"><span class="gm-ic" style="--c:${color || "var(--lime)"}"><span class="ico i-${icon || "gallery"}"></span></span><div class="gm-t"><h3>${esc(title)}</h3>${sub ? `<small>${esc(sub)}</small>` : ""}</div><button class="ibtn gm-x" type="button" aria-label="Tutup"><span class="xx"></span></button></header><div class="gm-b">${body}</div><footer class="gm-f">${foot || ""}</footer></div>`;
    document.body.appendChild(m); document.documentElement.classList.add("gm-lock");
    const onKey = (e) => { if (e.key === "Escape" && !m.dataset.busy) m.close(); };
    m.close = () => { m.remove(); document.removeEventListener("keydown", onKey); if (!document.querySelector(".gl-md")) document.documentElement.classList.remove("gm-lock"); };
    document.addEventListener("keydown", onKey);
    $(".gm-x", m).onclick = () => { if (!m.dataset.busy) m.close(); };
    m.addEventListener("mousedown", (e) => { if (e.target === m && !m.dataset.busy) m.close(); });
    return m;
  }
  const fld = (l, h) => `<div class="field"><label>${l}</label>${h}</div>`;
  const opts = (arr, cur) => arr.map(([v, l]) => `<option value="${v}"${String(v) === String(cur) ? " selected" : ""}>${esc(l)}</option>`).join("");
  const ST = [["draft", "Draft"], ["published", "Publik"]], FT = [["0", "Tidak"], ["1", "Ya"]];

  // ---------- tambah karya (upload) ----------
  async function addFiles(files) {
    files = [...files].filter((f) => f.type.startsWith("image/")); if (!files.length) return KV.toast("Pilih file gambar.");
    const m = modal({ title: "Tambah karya", sub: files.length + " gambar dipilih", icon: "gallery", color: "var(--lime)", wide: true,
      body: `<div id="up-l"><p class="muted">Memproses & mengisi metadata...</p></div>`,
      foot: `<button class="btn lime" id="up-go" type="button" disabled>Simpan semua</button><button class="btn ghost" id="up-x" type="button">Batal</button>` });
    $("#up-x", m).onclick = () => { if (!m.dataset.busy) m.close(); };
    const rows = []; let step = 0;
    for (const f of files) { try { rows.push(await process(f)); } catch (e) { KV.toast(KV.err(e)); } $("#up-l", m).innerHTML = `<p class="muted">Memproses ${++step}/${files.length}...</p><div class="gm-prog"><i style="width:${(step / files.length) * 100}%"></i></div>`; }
    if (!rows.length) return m.close();
    const left = () => rows.filter(Boolean).length, label = () => { const n = left(); $("#up-go", m).textContent = "Simpan " + (n > 1 ? n + " karya" : "karya"); $("#up-go", m).disabled = !n; $(".gm-t small", m).textContent = n + " karya siap disimpan"; };
    $("#up-l", m).innerHTML = `<div class="gu-all"><div class="field"><label>Album untuk semua</label><input id="ua-al" list="gl-al" maxlength="60" placeholder="Opsional"></div><div class="field"><label>Status semua</label><select id="ua-st">${opts(ST, "draft")}</select></div></div>` +
      rows.map((r, i) => `<section class="gu-row" data-i="${i}"><div class="gu-pv"><span data-c></span><small>${r.w}×${r.h} · ${G.fmtB(r.bytes)}</small>${r.dup ? `<em class="gu-dup">Mirip: ${esc(r.dup)}</em>` : ""}</div>` +
        `<div class="gu-f">${fld("Judul", `<input data-k="title" value="${esc(r.title)}" maxlength="120">`)}${fld("Deskripsi", `<textarea data-k="description" rows="2" maxlength="1000" placeholder="Opsional"></textarea>`)}${fld("Teks alternatif (aksesibilitas/SEO)", `<input data-k="alt" value="${esc(r.alt)}" maxlength="300">`)}` +
        `<div class="row2">${fld("Album", `<input data-k="album" list="gl-al" value="${esc(r.album)}" placeholder="Album" maxlength="60">`)}${fld("Tag (pisah koma)", `<input data-k="tags" value="${esc(r.tags.join(", "))}">`)}</div>` +
        `<div class="row2">${fld("Status", `<select data-k="status">${opts(ST, "draft")}</select>`)}${fld("Unggulan", `<select data-k="featured">${opts(FT, "0")}</select>`)}</div></div>` +
        `<button class="ibtn del gu-rm" data-rm="${i}" type="button" title="Buang dari daftar" aria-label="Buang dari daftar"><span class="ico i-trash"></span></button></section>`).join("") + dl("gl-al");
    m.querySelectorAll("[data-c]").forEach((s, i) => { rows[i].prev.className = "gu-cv"; s.replaceWith(rows[i].prev); });
    label();
    $("#ua-al", m).onchange = (e) => m.querySelectorAll('[data-k="album"]').forEach((x) => (x.value = e.target.value.trim()));
    $("#ua-st", m).onchange = (e) => m.querySelectorAll('[data-k="status"]').forEach((x) => (x.value = e.target.value));
    m.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b || m.dataset.busy) return; rows[+b.dataset.rm] = null; b.closest(".gu-row").remove(); if (!left()) m.close(); else label(); });
    $("#up-go", m).onclick = async () => {
      const u = await user(); if (!u) return KV.toast("Sesi habis. Masuk lagi."); const b = $("#up-go", m); b.disabled = true; m.dataset.busy = 1; $("#up-x", m).disabled = true;
      const todo = rows.map((r, i) => [r, i]).filter((x) => x[0]), base = -(Date.now() % 1e9); let ok = 0, n = 0;
      const bar = document.createElement("div"); bar.className = "gm-prog"; bar.innerHTML = "<i></i>"; m.querySelector(".gm-f").prepend(bar);
      for (const [r, i] of todo) {
        const el = m.querySelector(`[data-i="${i}"]`), g = (k) => el.querySelector(`[data-k="${k}"]`).value; b.textContent = `Mengunggah ${++n}/${todo.length}...`;
        try {
          const id = crypto.randomUUID(), ip = `${u.id}/${id}.webp`, tp = `${u.id}/${id}_t.webp`; await putFile(ip, r.full); await putFile(tp, r.thumb);
          const { error } = await sb.from("gallery_items").insert({ id, title: g("title").trim().slice(0, 120) || "Karya", description: g("description").slice(0, 1000), alt: g("alt").slice(0, 300) || r.alt, album: g("album").trim().slice(0, 60), tags: G.tagsOf(g("tags")), image_path: ip, thumb_path: tp, width: r.w, height: r.h, bytes: r.bytes, avg_color: r.avg, colors: r.colors, phash: r.phash, status: g("status") === "published" ? "published" : "draft", featured: g("featured") === "1", sort_order: base - (todo.length - n) });
          if (error) { await sb.storage.from(G.BUCKET).remove([ip, tp]); throw error; } ok++;
        } catch (e) { KV.toast(KV.err(e)); }
        bar.firstChild.style.width = (n / todo.length) * 100 + "%";
      }
      KV.audit("gallery.add", ok + " item"); delete m.dataset.busy; m.close(); KV.toast(ok + " karya ditambahkan."); load();
    };
  }

  // ---------- edit / hapus ----------
  function edit(i) {
    const m = modal({ title: "Edit karya", sub: i.title, icon: "settings", color: "var(--blue)", wide: true,
      body: `<div class="ge-top"><span class="ge-pv">${G.canvas(i)}</span><div class="ge-meta"><b>${i.width || "?"} × ${i.height || "?"}</b><small>${G.fmtB(i.bytes)} · ${likes(i)} suka · ${new Date(i.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</small><span class="ga-st ${i.status}">${i.status === "published" ? "Publik" : "Draft"}</span></div></div>` +
        fld("Judul", `<input id="e-t" maxlength="120" value="${esc(i.title)}">`) + fld("Deskripsi", `<textarea id="e-d" rows="3" maxlength="1000">${esc(i.description)}</textarea>`) + fld("Teks alternatif (aksesibilitas/SEO)", `<input id="e-a" maxlength="300" value="${esc(i.alt)}">`) +
        `<div class="row2">${fld("Album", `<input id="e-al" list="gl-al2" maxlength="60" value="${esc(i.album)}">`)}${fld("Urutan (kecil = awal)", `<input id="e-o" type="number" value="${i.sort_order | 0}">`)}</div>${dl("gl-al2")}` +
        fld("Tag (pisah koma)", `<input id="e-tg" value="${esc((i.tags || []).join(", "))}">`) +
        `<div class="row2">${fld("Status", `<select id="e-s">${opts(ST, i.status)}</select>`)}${fld("Unggulan", `<select id="e-f">${opts(FT, i.featured ? "1" : "0")}</select>`)}</div>` +
        fld("Ganti gambar (opsional, metadata warna diperbarui)", `<input id="e-img" type="file" accept="image/*">`),
      foot: `<button class="btn lime" id="e-ok" type="button">Simpan</button><button class="btn ghost" id="e-x" type="button">Batal</button><button class="btn dng" id="e-del" type="button"><span class="ico i-trash"></span>Hapus</button>` });
    G.watch(m);
    $("#e-x", m).onclick = () => m.close();
    $("#e-del", m).onclick = () => { m.close(); del([i]); };
    $("#e-ok", m).onclick = async () => {
      const b = $("#e-ok", m), u = await user(); if (!u) return KV.toast("Sesi habis. Masuk lagi."); b.disabled = true; m.dataset.busy = 1;
      try {
        const p = { title: $("#e-t", m).value.trim().slice(0, 120) || i.title, description: $("#e-d", m).value.slice(0, 1000), alt: $("#e-a", m).value.slice(0, 300), album: $("#e-al", m).value.trim().slice(0, 60), sort_order: parseInt($("#e-o", m).value, 10) || 0, tags: G.tagsOf($("#e-tg", m).value), status: $("#e-s", m).value, featured: $("#e-f", m).value === "1" };
        const f = $("#e-img", m).files[0]; let old = null;
        if (f) { const r = await process(f), id = crypto.randomUUID(); old = i; const ip = `${u.id}/${id}.webp`, tp = `${u.id}/${id}_t.webp`; await putFile(ip, r.full); await putFile(tp, r.thumb);
          Object.assign(p, { image_path: ip, thumb_path: tp, width: r.w, height: r.h, bytes: r.bytes, avg_color: r.avg, colors: r.colors, phash: r.phash }); }
        const { error } = await sb.from("gallery_items").update(p).eq("id", i.id); if (error) throw error;
        if (old) { rm(old); G.forget(old.image_path); G.forget(old.thumb_path); } KV.audit("gallery.edit", i.id); delete m.dataset.busy; m.close(); KV.toast("Tersimpan."); load();
      } catch (e) { KV.toast(KV.err(e)); b.disabled = false; delete m.dataset.busy; }
    };
  }
  function del(list) {
    const m = modal({ title: "Hapus " + list.length + " karya?", sub: "Tindakan ini permanen", icon: "trash", color: "#ff6b6b",
      body: `<div class="gd-body"><span class="gd-ic"><span class="ico i-trash"></span></span><p>${esc(list.slice(0, 3).map((i) => i.title).join(", "))}${list.length > 3 ? " dan " + (list.length - 3) + " lainnya" : ""} akan dihapus permanen beserta filenya. Suka yang terkumpul ikut hilang.</p></div>`,
      foot: `<button class="btn dng" id="d-ok" type="button"><span class="ico i-trash"></span>Hapus permanen</button><button class="btn ghost" id="d-x" type="button">Batal</button>` });
    $("#d-x", m).onclick = () => m.close();
    $("#d-ok", m).onclick = async () => {
      const b = $("#d-ok", m); b.disabled = true;
      const { error } = await sb.from("gallery_items").delete().in("id", list.map((i) => i.id)); if (error) { b.disabled = false; return KV.toast(KV.err(error)); }
      list.forEach((i) => { rm(i); G.forget(i.image_path); G.forget(i.thumb_path); S.sel.delete(i.id); }); KV.audit("gallery.del", list.length + " item"); m.close(); KV.toast("Dihapus."); load();
    };
  }
  async function patch(ids, p) { const { error } = await sb.from("gallery_items").update(p).in("id", ids); if (error) return KV.toast(KV.err(error)); KV.audit("gallery.bulk", ids.length + " item"); load(); }
  function ask(label, cb) {
    const m = modal({ title: label, icon: "gallery", color: "var(--accent)", body: `<div class="field"><input id="a-v" maxlength="60" list="gl-al3" autocomplete="off"></div>${dl("gl-al3")}`, foot: `<button class="btn lime" id="a-ok" type="button">OK</button><button class="btn ghost" id="a-x" type="button">Batal</button>` });
    const go = () => { const v = $("#a-v", m).value.trim(); m.close(); if (v) cb(v); };
    $("#a-x", m).onclick = () => m.close(); $("#a-ok", m).onclick = go; $("#a-v", m).onkeydown = (e) => { if (e.key === "Enter") go(); }; $("#a-v", m).focus();
  }

  // ---------- data & tampilan ----------
  async function load() {
    S.loading = true; S.err = ""; fill();
    const { data, error } = await sb.from("gallery_items").select("*").order("sort_order").order("created_at", { ascending: false }).limit(600);
    S.loading = false; S.loaded = true;
    if (error) { S.err = G.sqlHint(error, "supabase_v1.9.2.sql"); S.items = []; } else S.items = data || [];
    [...S.sel].forEach((id) => { if (!S.items.some((x) => x.id === id)) S.sel.delete(id); });
    fill();
  }
  const SORTS = [["manual", "Urutan"], ["pop", "Terpopuler"], ["new", "Terbaru"], ["old", "Terlama"], ["az", "A-Z"]];
  function view() {
    const q = S.q.trim().toLowerCase(), byNew = (a, b) => b.created_at.localeCompare(a.created_at);
    const l = S.items.filter((i) => (S.st === "all" || (S.st === "featured" ? i.featured : i.status === S.st)) && (!S.album || i.album === S.album) && (!q || [i.title, i.description, i.album, ...(i.tags || [])].join(" ").toLowerCase().includes(q)));
    if (S.sort === "pop") l.sort((a, b) => likes(b) - likes(a) || byNew(a, b)); else if (S.sort === "new") l.sort(byNew); else if (S.sort === "old") l.sort((a, b) => a.created_at.localeCompare(b.created_at));
    else if (S.sort === "az") l.sort((a, b) => a.title.localeCompare(b.title)); else l.sort((a, b) => (b.featured - a.featured) || (a.sort_order - b.sort_order) || byNew(a, b));
    return l;
  }
  const card = (i) => `<article class="ga-c${S.sel.has(i.id) ? " sel" : ""}" data-id="${i.id}"><button class="ga-pos" data-act="edit" type="button" aria-label="Edit ${esc(i.title)}">${G.canvas(i)}</button>` +
    `<div class="ga-i"><b title="${esc(i.title)}">${esc(i.title)}</b><small>${esc(i.album || "Tanpa album")}</small><div class="ga-m"><span class="ga-st ${i.status}">${i.status === "published" ? "Publik" : "Draft"}</span>${i.featured ? '<span class="ga-st ft">Unggulan</span>' : ""}<span class="ga-lk"><span class="ico i-like"></span>${G.fmtN(likes(i))}</span></div></div>` +
    `<div class="ga-a"><label class="ga-ck" title="Pilih"><input type="checkbox" ${S.sel.has(i.id) ? "checked" : ""} aria-label="Pilih ${esc(i.title)}"><span></span></label><span class="grow"></span>` +
    `<button class="ibtn tg${i.status === "published" ? " on" : ""}" style="--c:var(--mint)" data-act="vis" title="${i.status === "published" ? "Jadikan Draft" : "Publish"}" aria-label="Publish atau Draft" type="button"><span class="ico i-globe"></span></button>` +
    `<button class="ibtn tg${i.featured ? " on" : ""}" style="--c:var(--accent)" data-act="ft" title="Unggulan" aria-label="Unggulan" type="button"><span class="ico i-rank"></span></button>` +
    `<button class="ibtn blue" data-act="edit" title="Edit" aria-label="Edit" type="button"><span class="ico i-settings"></span></button>` +
    `<button class="ibtn del" data-act="del" title="Hapus" aria-label="Hapus" type="button"><span class="ico i-trash"></span></button></div></article>`;
  function fill() {
    const el = S.el; if (!el || !el.isConnected || !$("#ga-grid", el)) return;
    const l = view(), n = S.items.length, p = S.items.filter((i) => i.status === "published").length, sum = (f) => S.items.reduce((a, i) => a + f(i), 0);
    $("#ga-cnt", el).textContent = S.loaded ? l.length + " / " + n : "-";
    $("#ga-stats", el).innerHTML = [["Total", n, "karya"], ["Publik", p, "tampil di web"], ["Draft", n - p, "belum tayang"], ["Unggulan", S.items.filter((i) => i.featured).length, "tampil di atas"], ["Suka", G.fmtN(sum(likes)), "dari pengunjung"], ["Ukuran", G.fmtB(sum((i) => i.bytes || 0)), "di penyimpanan"]].map(([k, v, s]) => `<div class="adm-st"><span>${k}</span><b>${v}</b><small>${s}</small></div>`).join("");
    const al = albumsOf(), cnt = (f) => S.items.filter(f).length;
    $("#ga-chips", el).innerHTML = [["all", "Semua", n], ["published", "Publik", p], ["draft", "Draft", n - p], ["featured", "Unggulan", cnt((i) => i.featured)]].map(([k, t, c]) => `<button type="button" data-st="${k}" class="${S.st === k ? "on" : ""}">${t}<small>${c}</small></button>`).join("") +
      (al.length ? '<i class="ga-sep"></i>' + `<button type="button" data-al="" class="${S.album ? "" : "on"}">Semua album</button>` + al.map((a) => `<button type="button" data-al="${esc(a)}" class="${S.album === a ? "on" : ""}">${esc(a)}<small>${cnt((i) => i.album === a)}</small></button>`).join("") : "");
    $("#ga-grid", el).innerHTML = S.err ? `<div class="card empty" style="column-span:all">${esc(S.err)}</div>` : !S.loaded || (S.loading && !S.items.length) ? KV.skel("card", 4) : l.length ? l.map(card).join("") : `<div class="card empty" style="column-span:all"><span class="fc-ico" style="--c:var(--pink);margin:0 auto .6rem"><span class="ico i-gallery"></span></span><h3 style="display:block;margin:0">${n ? "Tidak ada yang cocok" : "Belum ada karya"}</h3><p>${n ? "Ubah kata kunci atau filter." : "Tarik gambar ke kotak di atas untuk mulai."}</p></div>`;
    G.watch($("#ga-grid", el)); bulk();
  }
  function bulk() {
    const b = $("#ga-bulk", S.el); if (!b) return; const n = S.sel.size; b.classList.toggle("on", !!n);
    b.innerHTML = `<b>${n} dipilih</b><button class="btn sm" data-b="all" type="button">Pilih semua</button><button class="btn lime sm" data-b="pub" type="button">Publish</button><button class="btn sm" data-b="dr" type="button">Draft</button><button class="btn sm" data-b="alb" type="button">Set album</button><button class="btn sm" data-b="tag" type="button">Tambah tag</button><button class="btn dng sm" data-b="del" type="button"><span class="ico i-trash"></span>Hapus</button><button class="btn ghost sm" data-b="clr" type="button">Batal</button>`;
  }
  function render(el) {
    S.el = el;
    el.innerHTML = `<div class="sec-h"><h2>Gallery</h2><span class="cap" id="ga-cnt">-</span></div><div class="adm-stats" id="ga-stats"></div>` +
      `<div class="ga-drop" id="ga-drop" tabindex="0" role="button" aria-label="Pilih atau tarik gambar"><span class="ga-di"><span class="ico i-gallery"></span></span><div><b>Tarik gambar ke sini</b><span>atau klik untuk memilih · bisa banyak · atau tempel Ctrl+V</span><small>Metadata terisi otomatis. Hanya versi tampilan (maks 1800px) yang disimpan, file asli tidak.</small></div><span class="btn lime sm">Pilih gambar</span><input type="file" id="ga-file" accept="image/*" multiple hidden></div>` +
      `<div class="ga-tb"><div class="field"><input id="ga-q" type="search" placeholder="Cari judul, album, tag..." aria-label="Cari karya" value="${esc(S.q)}"></div><select id="ga-sort" aria-label="Urutkan">${opts(SORTS, S.sort)}</select></div>` +
      `<div class="adm-chips" id="ga-chips"></div><div class="ga-bulk" id="ga-bulk"></div><div class="ga-grid gl-prot" id="ga-grid"></div>`;
    G.shield($("#ga-grid", el));
    const dz = $("#ga-drop", el), fi = $("#ga-file", el);
    dz.onclick = (e) => { if (e.target !== fi) fi.click(); }; dz.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fi.click(); } };
    fi.onchange = () => { if (fi.files.length) addFiles(fi.files); fi.value = ""; };
    ["dragover", "dragenter"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
    dz.addEventListener("drop", (e) => { if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
    let qt = 0; $("#ga-q", el).oninput = (e) => { clearTimeout(qt); qt = setTimeout(() => { S.q = e.target.value; fill(); }, 160); };
    $("#ga-sort", el).onchange = (e) => { S.sort = e.target.value; fill(); };
    $("#ga-chips", el).onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.st != null) S.st = b.dataset.st; else S.album = b.dataset.al; fill(); };
    $("#ga-grid", el).onclick = (e) => {
      const f = e.target.closest(".ga-c"), a = e.target.closest("[data-act]"); if (!f || !a) return; const i = S.items.find((x) => x.id === f.dataset.id); if (!i) return;
      const k = a.dataset.act; if (k === "edit") edit(i); else if (k === "del") del([i]); else if (k === "vis") patch([i.id], { status: i.status === "published" ? "draft" : "published" }); else if (k === "ft") patch([i.id], { featured: !i.featured });
    };
    $("#ga-grid", el).onchange = (e) => { const c = e.target.closest(".ga-ck input"); if (!c) return; const f = c.closest(".ga-c"); c.checked ? S.sel.add(f.dataset.id) : S.sel.delete(f.dataset.id); f.classList.toggle("sel", c.checked); bulk(); };
    $("#ga-bulk", el).onclick = (e) => {
      const k = e.target.closest("[data-b]"); if (!k) return; const ids = [...S.sel], list = S.items.filter((i) => S.sel.has(i.id)); k.blur();
      switch (k.dataset.b) {
        case "all": view().forEach((i) => S.sel.add(i.id)); fill(); break; case "clr": S.sel.clear(); fill(); break;
        case "pub": patch(ids, { status: "published" }); break; case "dr": patch(ids, { status: "draft" }); break; case "del": del(list); break;
        case "alb": ask("Set album untuk " + ids.length + " karya", (v) => patch(ids, { album: v })); break;
        case "tag": ask("Tambah tag", (v) => { const t = G.tagsOf(v); Promise.all(list.map((i) => sb.from("gallery_items").update({ tags: [...new Set([...(i.tags || []), ...t])].slice(0, 20) }).eq("id", i.id))).then(() => { KV.toast("Tag ditambah."); load(); }); }); break;
      }
    };
    if (S.loaded) fill(); else load();
  }
  document.addEventListener("paste", (e) => {
    if (!S.el || !S.el.isConnected || !$("#ga-drop", S.el) || document.querySelector(".gl-md")) return;
    if (e.clipboardData && e.clipboardData.files.length && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) addFiles(e.clipboardData.files);
  });
  window.KVGalAdmin = { render };
})();
