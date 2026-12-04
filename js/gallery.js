// v1.9.2: Gallery. Publik: grid, cari, album, lightbox, gambar digambar lewat <canvas> (tanpa <img>, klik kanan/seret/tekan-lama diblokir, ada watermark di lightbox).
// Mode Admin (hanya pemilik): upload banyak + metadata otomatis, edit, ganti gambar, publish/draft, unggulan, urutan, hapus, aksi massal.
// Catatan jujur: browser tidak bisa mencegah tangkapan layar/DevTools sepenuhnya; ini menghalangi simpan biasa dan hanya versi tampilan (maks 1800px) yang tersimpan.
(function () {
  const $ = (s, r = document) => r.querySelector(s), esc = (t) => KV.esc(t);
  const BUCKET = "gallery", root = document.documentElement;
  let items = [], me = null, isOwner = false, admin = false, album = "", sel = new Set(), seq = 0;
  const pub = (p) => sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl;
  const fmtB = (n) => n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.round((n || 0) / 1e3) + " KB";
  const tagsOf = (s) => [...new Set(String(s || "").split(",").map((x) => x.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 20);

  // ---------- gambar via canvas ----------
  const cache = new Map();
  async function bmp(path) {
    if (!cache.has(path)) cache.set(path, fetch(pub(path)).then((r) => { if (!r.ok) throw new Error("x"); return r.blob(); }).then((b) => createImageBitmap(b)));
    return cache.get(path);
  }
  async function paint(cv, path, wm) {
    try {
      const b = await bmp(path); cv.width = b.width; cv.height = b.height; const x = cv.getContext("2d"); x.drawImage(b, 0, 0);
      if (wm) { x.save(); x.globalAlpha = .1; x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 2; const f = Math.max(18, b.width / 18); x.font = "800 " + f + "px sans-serif"; x.rotate(-Math.PI / 7);
        for (let yy = -b.width; yy < b.height * 1.5; yy += f * 3.2) for (let xx = -b.width; xx < b.width * 1.5; xx += f * 7) { x.strokeText("KazuVerse", xx, yy); x.fillText("KazuVerse", xx, yy); } x.restore(); }
    } catch (e) { cv.width = 4; cv.height = 3; }
  }
  const lazy = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; lazy.unobserve(e.target); paint(e.target, e.target.dataset.p); }), { rootMargin: "300px" });
  const shield = (el) => { ["contextmenu", "dragstart", "copy"].forEach((ev) => el.addEventListener(ev, (e) => e.preventDefault())); };
  shield(document.body);
  document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && /^[sp]$/i.test(e.key) && $(".gl-lb")) e.preventDefault(); });

  // ---------- muat & tampil ----------
  async function load() {
    $("#gl-grid").innerHTML = KV.skel("card", 4);
    const { data, error } = await sb.from("gallery_items").select("*").order("sort_order").order("created_at", { ascending: false }).limit(600);
    if (error) { $("#gl-grid").innerHTML = `<div class="card empty"><p>${esc(/relation|schema cache/i.test(error.message) ? "Jalankan docs/supabase_v1.9.2.sql di Supabase." : KV.err(error))}</p></div>`; return; }
    items = data || []; render();
  }
  function view() {
    const q = $("#gl-q").value.trim().toLowerCase(), s = $("#gl-sort").value;
    let l = items.filter((i) => (!album || i.album === album) && (!q || [i.title, i.description, i.album, ...(i.tags || [])].join(" ").toLowerCase().includes(q)));
    if (s === "new") l.sort((a, b) => b.created_at.localeCompare(a.created_at)); else if (s === "old") l.sort((a, b) => a.created_at.localeCompare(b.created_at));
    else if (s === "az") l.sort((a, b) => a.title.localeCompare(b.title)); else l.sort((a, b) => (b.featured - a.featured) || (a.sort_order - b.sort_order) || b.created_at.localeCompare(a.created_at));
    return l;
  }
  function render() {
    const l = view(), albums = [...new Set(items.map((i) => i.album).filter(Boolean))].sort();
    $("#gl-albums").innerHTML = albums.length ? `<button data-a="" class="${album ? "" : "on"}">Semua</button>` + albums.map((a) => `<button data-a="${esc(a)}" class="${album === a ? "on" : ""}">${esc(a)}</button>`).join("") : "";
    $("#gl-grid").innerHTML = l.map((i) => `<figure class="gl-it${sel.has(i.id) ? " sel" : ""}" data-id="${i.id}"><div class="gl-badge">${i.featured ? "<i>Unggulan</i>" : ""}${i.status === "draft" ? '<i class="dr">Draft</i>' : ""}</div>` +
      `<div class="gl-adm"><button class="ibtn mint" data-act="vis" title="Publish/Draft" type="button"><span class="ico i-globe"></span></button><button class="ibtn blue" data-act="edit" title="Edit" type="button"><span class="ico i-settings"></span></button><button class="ibtn" data-act="del" title="Hapus" type="button"><span class="ico i-out"></span></button></div>` +
      `<input type="checkbox" class="gl-ck" ${sel.has(i.id) ? "checked" : ""} aria-label="Pilih"><span class="gl-img"><canvas data-p="${esc(i.thumb_path)}" width="${i.width || 4}" height="${i.height || 3}" role="img" aria-label="${esc(i.alt || i.title)}"></canvas></span><figcaption>${esc(i.title)}<small>${esc(i.album || "Tanpa album")}</small></figcaption></figure>`).join("");
    $("#gl-grid").querySelectorAll("canvas").forEach((c) => lazy.observe(c));
    $("#gl-empty").classList.toggle("hidden", !!l.length);
    stats(); bulk();
  }
  function stats() {
    if (!admin) return; const p = items.filter((i) => i.status === "published").length;
    $("#gl-stats").innerHTML = [["Total", items.length], ["Publik", p], ["Draft", items.length - p], ["Ukuran", fmtB(items.reduce((a, i) => a + (i.bytes || 0), 0))]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("");
  }
  function bulk() {
    const b = $("#gl-bulk"), n = sel.size; b.classList.toggle("on", admin && !!n);
    b.innerHTML = `<b>${n} dipilih</b><button class="btn" data-b="all" type="button">Pilih semua</button><button class="btn lime" data-b="pub" type="button">Publish</button><button class="btn" data-b="dr" type="button">Draft</button><button class="btn" data-b="alb" type="button">Set album</button><button class="btn" data-b="tag" type="button">Tambah tag</button><button class="btn pink" data-b="del" type="button">Hapus</button><button class="btn" data-b="clr" type="button">Batal</button>`;
  }

  // ---------- lightbox ----------
  function open(id) {
    const l = view(); let k = l.findIndex((i) => i.id === id); if (k < 0) return;
    const ov = document.createElement("div"); ov.className = "gl-lb gl-prot"; shield(ov); document.body.appendChild(ov);
    let tx = 0;
    const show = async () => {
      const i = l[k], sw = (i.colors || []).map((c) => `<i style="background:${esc(/^#[0-9a-f]{6}$/i.test(c) ? c : "#888")}"></i>`).join("");
      ov.innerHTML = `<button class="ibtn x" type="button" aria-label="Tutup">✕</button><button class="ibtn nv p" type="button" aria-label="Sebelumnya">‹</button><button class="ibtn nv n" type="button" aria-label="Berikutnya">›</button>` +
        `<span class="gl-img"><canvas></canvas></span><div class="cap"><h3>${esc(i.title)}</h3>${i.description ? `<p>${esc(i.description)}</p>` : ""}<div class="gl-tags">${i.album ? `<span>${esc(i.album)}</span>` : ""}${(i.tags || []).map((t) => `<span>#${esc(t)}</span>`).join("")}</div><p><span class="gl-sw">${sw}</span> <small>${i.width || "?"}×${i.height || "?"} · ${k + 1}/${l.length}</small></p></div>`;
      paint($("canvas", ov), i.image_path, true);
    };
    const go = (d) => { k = (k + d + l.length) % l.length; show(); }, close = () => { ov.remove(); document.removeEventListener("keydown", key); };
    const key = (e) => { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1); };
    document.addEventListener("keydown", key);
    ov.onclick = (e) => { if (e.target.closest(".x") || e.target === ov) close(); else if (e.target.closest(".p")) go(-1); else if (e.target.closest(".n")) go(1); };
    ov.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener("touchend", (e) => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 60) go(d > 0 ? -1 : 1); });
    show();
  }

  // ---------- pemrosesan gambar + metadata otomatis ----------
  const cvs = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const toBlob = (c, q) => new Promise((r) => c.toBlob((b) => r(b), "image/webp", q));
  const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s, l]; };
  const hue = (h, s, l) => l < .15 ? "hitam" : l > .9 ? "putih" : s < .12 ? "abu-abu" : h < 15 || h >= 345 ? "merah" : h < 40 ? "oranye" : h < 70 ? "kuning" : h < 165 ? "hijau" : h < 200 ? "tosca" : h < 255 ? "biru" : h < 295 ? "ungu" : "pink";
  const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  function analyze(img, name) {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = 64 / Math.max(w, h), c = cvs(w * k, h * k), x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, bins = new Map(); let R = 0, G = 0, B = 0, n = 0, S = 0, clear = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 250) clear++; if (d[i + 3] < 40) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; R += r; G += g; B += b; n++; S += rgb2hsl(r, g, b)[1];
      const key = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5), e = bins.get(key) || [0, 0, 0, 0]; e[0]++; e[1] += r; e[2] += g; e[3] += b; bins.set(key, e); }
    n = n || 1; const top = [...bins.values()].sort((a, b) => b[0] - a[0]).slice(0, 5).map((e) => [e[1] / e[0], e[2] / e[0], e[3] / e[0]]);
    const avg = [R / n, G / n, B / n], [ah, as, al] = rgb2hsl(...avg), dom = rgb2hsl(...(top[0] || avg)), sat = S / n, ratio = w / h;
    // aHash 8x8
    const hc = cvs(8, 8), hx = hc.getContext("2d", { willReadFrequently: true }); hx.drawImage(img, 0, 0, 8, 8); const hd = hx.getImageData(0, 0, 8, 8).data, gr = []; for (let i = 0; i < 256; i += 4) gr.push((hd[i] + hd[i + 1] + hd[i + 2]) / 3);
    const m = gr.reduce((a, b) => a + b, 0) / 64; let bits = ""; gr.forEach((v) => (bits += v > m ? "1" : "0")); const phash = bits.match(/.{4}/g).map((b) => parseInt(b, 2).toString(16)).join("");
    const tags = [ratio > 2 ? "panorama" : ratio > 1.15 ? "lanskap" : ratio < .87 ? "potret" : "persegi", hue(...dom)];
    if (Math.max(w, h) >= 2000) tags.push("resolusi-tinggi"); if (al < .3) tags.push("gelap"); else if (al > .72) tags.push("terang");
    if (sat > .5) tags.push("vivid"); else if (sat < .12) tags.push("monokrom"); else if (sat < .25) tags.push("pastel");
    if (clear > c.width * c.height * .01) tags.push("transparan"); const warm = ah < 70 || ah > 300;
    if (sat >= .12) tags.push(warm ? "hangat" : ah > 150 && ah < 270 ? "dingin" : "netral");
    const title = String(name || "Karya").replace(/\.[^.]+$/, "").replace(/\(\d+\)|copy|salinan/gi, " ").replace(/[-_.]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\p{L}/gu, (m2) => m2.toUpperCase()).slice(0, 120) || "Karya";
    const orient = tags[0];
    return { w, h, tags: [...new Set(tags)], colors: top.map((t) => hex(...t)), avg: hex(...avg), phash, title, alt: (title + ". Karya desain " + orient + ", dominan warna " + hue(...dom) + ".").slice(0, 300) };
  }
  const ham = (a, b) => { let n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { let v = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (v) { n += v & 1; v >>= 1; } } return n; };
  async function process(file) {
    if (!file.type.startsWith("image/")) throw new Error("Bukan gambar: " + file.name);
    if (file.size > 25e6) throw new Error("Maksimal 25 MB: " + file.name);
    const img = await KV.loadImage(file), meta = analyze(img, file.name), w = meta.w, h = meta.h;
    const mk = async (max, q) => { const k = Math.min(1, max / Math.max(w, h)), c = cvs(w * k, h * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return { c, blob: await toBlob(c, q) }; };
    const full = await mk(1800, .86), th = await mk(640, .8);
    const dup = items.find((i) => i.phash && ham(i.phash, meta.phash) <= 5), al = items.map((i) => i.album).find((a) => a && file.name.toLowerCase().includes(a.toLowerCase())) || "";
    return { ...meta, album: al, full: full.blob, thumb: th.blob, prev: th.c, dup: dup ? dup.title : "", bytes: full.blob.size + th.blob.size };
  }
  async function putFile(path, blob) { const { error } = await sb.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || "image/webp", cacheControl: "31536000" }); if (error) throw error; }
  const rm = (i) => sb.storage.from(BUCKET).remove([i.image_path, i.thumb_path]);

  // ---------- admin: upload ----------
  function modal(html) { const m = document.createElement("div"); m.className = "gl-md"; m.innerHTML = `<div class="card">${html}</div>`; document.body.appendChild(m); m.addEventListener("mousedown", (e) => { if (e.target === m) m.remove(); }); return m; }
  async function addFiles(files) {
    files = [...files].filter((f) => f.type.startsWith("image/")); if (!files.length) return KV.toast("Pilih file gambar.");
    const m = modal(`<h3 style="margin-top:0">Tambah karya (${files.length})</h3><div id="up-l"><p class="muted">Memproses & mengisi metadata...</p></div><div class="adm-acts"><button class="btn lime" id="up-go" type="button" disabled>Simpan semua</button><button class="btn" id="up-x" type="button">Batal</button></div>`);
    const rows = []; let step = 0;
    for (const f of files) { try { const r = await process(f); rows.push(r); } catch (e) { KV.toast(KV.err(e)); } if (++step) $("#up-l", m).innerHTML = `<p class="muted">Memproses ${step}/${files.length}...</p>`; }
    if (!rows.length) return m.remove();
    $("#up-l", m).innerHTML = rows.map((r, i) => `<div class="gl-up" data-i="${i}"><span data-c></span><div class="f"><input data-k="title" value="${esc(r.title)}" maxlength="120" aria-label="Judul"><input data-k="album" list="gl-al" value="${esc(r.album)}" placeholder="Album" maxlength="60" aria-label="Album"><input data-k="tags" value="${esc(r.tags.join(", "))}" aria-label="Tag"><small>${r.w}×${r.h} · ${fmtB(r.bytes)}${r.dup ? " · ⚠ mirip: " + esc(r.dup) : ""}</small></div></div>`).join("") + `<datalist id="gl-al">${[...new Set(items.map((i) => i.album).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join("")}</datalist>`;
    m.querySelectorAll("[data-c]").forEach((s, i) => s.replaceWith(rows[i].prev));
    $("#up-go", m).disabled = false; $("#up-x", m).onclick = () => m.remove();
    $("#up-go", m).onclick = async () => {
      const b = $("#up-go", m); b.disabled = true; let ok = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], el = m.querySelector(`[data-i="${i}"]`), g = (k) => el.querySelector(`[data-k="${k}"]`).value; b.textContent = `Mengunggah ${i + 1}/${rows.length}...`;
        try {
          const id = crypto.randomUUID(), ip = `${me.id}/${id}.webp`, tp = `${me.id}/${id}_t.webp`; await putFile(ip, r.full); await putFile(tp, r.thumb);
          const { error } = await sb.from("gallery_items").insert({ id, title: g("title").trim().slice(0, 120) || "Karya", alt: r.alt, album: g("album").trim().slice(0, 60), tags: tagsOf(g("tags")), image_path: ip, thumb_path: tp, width: r.w, height: r.h, bytes: r.bytes, avg_color: r.avg, colors: r.colors, phash: r.phash, status: "draft", sort_order: -Date.now() % 1e9 });
          if (error) { await sb.storage.from(BUCKET).remove([ip, tp]); throw error; } ok++;
        } catch (e) { KV.toast(KV.err(e)); }
      }
      KV.audit("gallery.add", ok + " item"); m.remove(); KV.toast(ok + " karya ditambahkan sebagai Draft. Publish dari kartu."); load();
    };
  }

  // ---------- admin: edit / hapus ----------
  function edit(i) {
    const m = modal(`<h3 style="margin-top:0">Edit karya</h3><div class="field"><label>Judul</label><input id="e-t" maxlength="120" value="${esc(i.title)}"></div><div class="field"><label>Deskripsi</label><textarea id="e-d" rows="3" maxlength="1000">${esc(i.description)}</textarea></div><div class="field"><label>Teks alternatif (aksesibilitas/SEO)</label><input id="e-a" maxlength="300" value="${esc(i.alt)}"></div>` +
      `<div class="row2"><div class="field"><label>Album</label><input id="e-al" list="gl-al2" maxlength="60" value="${esc(i.album)}"></div><div class="field"><label>Urutan (kecil = awal)</label><input id="e-o" type="number" value="${i.sort_order | 0}"></div></div><datalist id="gl-al2">${[...new Set(items.map((x) => x.album).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join("")}</datalist>` +
      `<div class="field"><label>Tag (pisah koma)</label><input id="e-tg" value="${esc((i.tags || []).join(", "))}"></div><div class="row2"><div class="field"><label>Status</label><select id="e-s"><option value="published"${i.status === "published" ? " selected" : ""}>Publik</option><option value="draft"${i.status === "draft" ? " selected" : ""}>Draft</option></select></div><div class="field"><label>Unggulan</label><select id="e-f"><option value="0">Tidak</option><option value="1"${i.featured ? " selected" : ""}>Ya</option></select></div></div>` +
      `<div class="field"><label>Ganti gambar (opsional, metadata warna diperbarui)</label><input id="e-img" type="file" accept="image/*"></div><div class="adm-acts"><button class="btn lime" id="e-ok" type="button">Simpan</button><button class="btn" id="e-x" type="button">Batal</button><button class="btn pink" id="e-del" type="button">Hapus</button></div>`);
    $("#e-x", m).onclick = () => m.remove();
    $("#e-del", m).onclick = () => { m.remove(); del([i]); };
    $("#e-ok", m).onclick = async () => {
      const b = $("#e-ok", m); b.disabled = true;
      try {
        const p = { title: $("#e-t", m).value.trim().slice(0, 120) || i.title, description: $("#e-d", m).value.slice(0, 1000), alt: $("#e-a", m).value.slice(0, 300), album: $("#e-al", m).value.trim().slice(0, 60), sort_order: parseInt($("#e-o", m).value, 10) || 0, tags: tagsOf($("#e-tg", m).value), status: $("#e-s", m).value, featured: $("#e-f", m).value === "1" };
        const f = $("#e-img", m).files[0]; let old = null;
        if (f) { const r = await process(f), id = crypto.randomUUID(); old = i; const ip = `${me.id}/${id}.webp`, tp = `${me.id}/${id}_t.webp`; await putFile(ip, r.full); await putFile(tp, r.thumb);
          Object.assign(p, { image_path: ip, thumb_path: tp, width: r.w, height: r.h, bytes: r.bytes, avg_color: r.avg, colors: r.colors, phash: r.phash }); }
        const { error } = await sb.from("gallery_items").update(p).eq("id", i.id); if (error) throw error;
        if (old) rm(old); KV.audit("gallery.edit", i.id); m.remove(); KV.toast("Tersimpan."); load();
      } catch (e) { KV.toast(KV.err(e)); b.disabled = false; }
    };
  }
  function del(list) {
    const m = modal(`<h3 style="margin-top:0">Hapus ${list.length} karya?</h3><p>${esc(list.slice(0, 3).map((i) => i.title).join(", "))}${list.length > 3 ? "..." : ""} dihapus permanen beserta filenya.</p><div class="adm-acts"><button class="btn pink" id="d-ok" type="button">Hapus</button><button class="btn" id="d-x" type="button">Batal</button></div>`);
    $("#d-x", m).onclick = () => m.remove();
    $("#d-ok", m).onclick = async () => {
      const { error } = await sb.from("gallery_items").delete().in("id", list.map((i) => i.id)); if (error) return KV.toast(KV.err(error));
      list.forEach((i) => { rm(i); cache.delete(i.image_path); cache.delete(i.thumb_path); }); KV.audit("gallery.del", list.length + " item"); list.forEach((i) => sel.delete(i.id)); m.remove(); KV.toast("Dihapus."); load();
    };
  }
  async function patch(ids, p) { const { error } = await sb.from("gallery_items").update(p).in("id", ids); if (error) return KV.toast(KV.err(error)); KV.audit("gallery.bulk", ids.length + " item"); load(); }
  function ask(label, cb) {
    const m = modal(`<h3 style="margin-top:0">${esc(label)}</h3><div class="field"><input id="a-v" maxlength="60"></div><div class="adm-acts"><button class="btn lime" id="a-ok" type="button">OK</button><button class="btn" id="a-x" type="button">Batal</button></div>`);
    $("#a-x", m).onclick = () => m.remove(); $("#a-ok", m).onclick = () => { const v = $("#a-v", m).value.trim(); m.remove(); if (v) cb(v); };
  }

  // ---------- event ----------
  function setAdmin(on) { admin = on && isOwner; root.classList.toggle("gl-admin", admin); localStorage.setItem("kv-gl-admin", admin ? "1" : "0"); $("#gl-mode").classList.toggle("lime", admin); $("#gl-mode").textContent = admin ? "Mode Admin: ON" : "Mode Admin"; if (!admin) sel.clear(); render(); }
  $("#gl-grid").addEventListener("click", (e) => {
    const f = e.target.closest(".gl-it"); if (!f) return; const i = items.find((x) => x.id === f.dataset.id); if (!i) return;
    const a = e.target.closest("[data-act]");
    if (a && admin) { const k = a.dataset.act; if (k === "edit") edit(i); else if (k === "del") del([i]); else patch([i.id], { status: i.status === "published" ? "draft" : "published" }); return; }
    if (e.target.closest(".gl-ck")) { sel.has(i.id) ? sel.delete(i.id) : sel.add(i.id); f.classList.toggle("sel", sel.has(i.id)); bulk(); return; }
    if (admin && sel.size) { sel.has(i.id) ? sel.delete(i.id) : sel.add(i.id); render(); return; }
    open(i.id);
  });
  $("#gl-bulk").addEventListener("click", (e) => {
    const k = e.target.closest("[data-b]"); if (!k) return; const ids = [...sel], list = items.filter((i) => sel.has(i.id)); k.blur();
    switch (k.dataset.b) { case "all": view().forEach((i) => sel.add(i.id)); render(); break; case "clr": sel.clear(); render(); break;
      case "pub": patch(ids, { status: "published" }); break; case "dr": patch(ids, { status: "draft" }); break; case "del": del(list); break;
      case "alb": ask("Set album untuk " + ids.length + " karya", (v) => patch(ids, { album: v })); break;
      case "tag": ask("Tambah tag", (v) => { const t = tagsOf(v); Promise.all(list.map((i) => sb.from("gallery_items").update({ tags: [...new Set([...(i.tags || []), ...t])].slice(0, 20) }).eq("id", i.id))).then(() => { KV.toast("Tag ditambah."); load(); }); }); break; }
  });
  $("#gl-albums").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { album = b.dataset.a; render(); } });
  let qt = 0; $("#gl-q").oninput = () => { clearTimeout(qt); qt = setTimeout(render, 160); }; $("#gl-sort").onchange = render;
  $("#gl-mode").onclick = () => setAdmin(!admin);
  const dz = $("#gl-drop"), fi = $("#gl-file");
  dz.onclick = () => fi.click(); fi.onchange = () => { if (fi.files.length) addFiles(fi.files); fi.value = ""; };
  ["dragover", "dragenter"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
  dz.addEventListener("drop", (e) => { if (admin && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
  document.addEventListener("paste", (e) => { if (admin && e.clipboardData && e.clipboardData.files.length && !/INPUT|TEXTAREA/.test((e.target || {}).tagName)) addFiles(e.clipboardData.files); });
  document.addEventListener("kv-auth", (e) => {
    me = e.detail && e.detail.user; isOwner = !!(e.detail && KV.isOwner(e.detail.user, e.detail.profile));
    $("#gl-mode").classList.toggle("hidden", !isOwner); if (isOwner && localStorage.getItem("kv-gl-admin") === "1") setAdmin(true); else if (!isOwner) setAdmin(false);
    load();
  }, { once: true });
})();
