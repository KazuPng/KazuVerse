// removebg.js v1.9.6: Remove BG. Gratis untuk semua, tanpa batas, tanpa akun. Semua model open source berjalan di browser (Transformers.js + ONNX Runtime Web): gambar tidak diunggah.
// Model: MODNet (Apache-2.0, potret) dan BiRefNet lite (MIT, umum), diunduh dari Hugging Face lalu di-cache browser (repo tetap kecil).
(function () {
  const $ = (s) => document.getElementById(s), TF = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3", MAXIN = 15e6, MAXSIDE = 4096;
  const MOBILE = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/", FLAG = "kv-rb-busy", KEY = "kv-rbm2";
  // v1.9.7: model Presisi 220 MB (BiRefNet fp32) dibuang: membuat tab HP kehabisan memori ("Yah! Terjadi masalah"). Diganti ISNet anime (176 MB, WebGPU), MODNet potret, dan mode Warna latar (tanpa model).
  const MODELS = { anime: { kind: "ort", url: "https://huggingface.co/skytnt/anime-seg/resolve/main/isnetis.onnx", t: "AI Anime (ISNet) · ilustrasi, anime, karakter (±176 MB)" }, modnet: { id: "Xenova/modnet", kind: "wasm", t: "AI Potret (MODNet) · foto orang (±26 MB)" }, color: { kind: "color", t: "Warna latar · latar polos, instan, tanpa unduhan" }, birefnet_q: { id: "onnx-community/BiRefNet_lite", kind: "q8", t: "AI Objek umum (BiRefNet lite) · khusus desktop (±55 MB)" } }, LOADED = {};
  const S = { name: "gambar", ow: 0, oh: 0, orig: null, fg: null, bg: "transparent", color: "#ffffff", feather: 0, shift: 0, tol: 45, model: "anime", sharp: 2, tool: "pan", bsz: 40, bh: 80, wt: 32, zoom: 1, hist: [], redo: [], base: null, od: null, drawing: false, last: null, raf: 0, crop: false, view: "res", busy: false, cache: null };
  const SW = [["transparent", "ck", "Transparan"], ["#ffffff", "", "Putih"], ["#111111", "", "Hitam"], ["#ff8fb1", "", "Pink"], ["#ffd93d", "", "Kuning"], ["#9dff00", "", "Lime"], ["#7fe8b8", "", "Mint"], ["#79c7ff", "", "Biru"], ["#b69cff", "", "Ungu"], ["blur", "bl", "Blur latar asli"]];
  const toast = (m) => KV.toast(m);
  const nl = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  function ui() {
    const sw = $("rb-sw"); if (!sw.firstChild) {
      sw.innerHTML = SW.map(([v, c, t]) => `<button type="button" class="${c}" style="--c:${v === "transparent" || v === "blur" ? "transparent" : v}" data-v="${v}" title="${t}" aria-label="${t}"></button>`).join("") + '<input type="color" id="rb-col" value="#ffffff" title="Warna sendiri" aria-label="Warna sendiri">';
      sw.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; S.bg = b.dataset.v; paintSw(); draw(); };
      $("rb-col").oninput = (e) => { S.bg = e.target.value; paintSw(); draw(); };
    }
    paintSw();
  }
  function paintSw() { $("rb-sw").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.bg)); $("rb-board").classList.toggle("ck", S.bg === "transparent"); const f = $("rb-fmt"); [...f.options].forEach((o) => { if (o.value === "jpg") o.disabled = S.bg === "transparent"; }); if (S.bg === "transparent" && f.value === "jpg") f.value = "png"; }

  // ---------- alur ----------
  function fillModels() {
    const sel = $("rb-model"), keys = Object.keys(MODELS).filter((k) => !(MOBILE && k === "birefnet_q"));
    sel.innerHTML = keys.map((k) => `<option value="${k}">${MODELS[k].t}</option>`).join("");
    let v = "anime"; try { const m = localStorage.getItem(KEY); if (m && keys.includes(m)) v = m; if (localStorage.getItem(FLAG)) { localStorage.removeItem(FLAG); v = "color"; localStorage.setItem(KEY, v); setTimeout(() => toast("Tab sempat tertutup karena memori. Mesin dialihkan ke Warna latar; coba AI Potret bila perlu."), 600); } } catch (e) {}
    sel.value = v; tolRow();
  }
  function tolRow() { const r = $("rb-tolrow"); if (r) r.hidden = $("rb-model").value !== "color"; }
  async function pick(file) {
    if (S.busy) return;
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return toast("Pilih gambar JPG, PNG, atau WebP.");
    if (file.size > MAXIN) return toast("Maksimal 15 MB.");
    S.busy = true; const pr = $("rb-prog"), bg = $("rb-pbg"); URL.revokeObjectURL(bg.src); bg.src = URL.createObjectURL(file); KV.mascot(pr); $("rb-drop").classList.add("hidden"); pr.classList.remove("hidden"); $("rb-work").classList.add("hidden"); prog("Membaca gambar...", 0.02);
    const model = $("rb-model").value, heavy = model !== "color";
    try {
      const cap = model === "color" ? MAXSIDE : (MOBILE ? 2048 : MAXSIDE);
      let bm = await createImageBitmap(file); const k = Math.min(1, cap / Math.max(bm.width, bm.height));
      const c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
      S.ow = c.width; S.oh = c.height; S.orig = c; S.name = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "gambar"; S.model = model;
      try { localStorage.setItem(KEY, model); if (heavy) localStorage.setItem(FLAG, "1"); } catch (e) {}
      let fc;
      if (model === "color") { S.tol = +$("rb-t").value; prog("Menghapus background...", 0.5); await new Promise((r) => setTimeout(r, 30)); fc = runColor(); }
      else if (model === "anime") fc = await runAnime();
      else fc = await runTF(await new Promise((r) => c.toBlob(r, "image/png")), model);
      setFg(fc); initTools();
      pr.classList.add("hidden"); $("rb-drop").classList.add("hidden"); $("rb-work").classList.remove("hidden"); ui(); tolRow(); setView("res"); draw(); toast("Selesai.");
    } catch (e) {
      console.error(e); pr.classList.add("hidden"); $("rb-drop").classList.remove("hidden");
      const msg = String((e && (e.message || e.name)) || e || "tidak diketahui").slice(0, 140); toast("Gagal: " + msg + ". Coba mesin Warna latar atau AI Potret.");
    } finally { S.busy = false; try { localStorage.removeItem(FLAG); } catch (e) {} ui(); }
  }
  // Unduh model dengan progres, simpan di Cache Storage (unduhan berikutnya instan).
  async function getBuf(url) {
    let cache = null; try { cache = await caches.open("kv-models-v1"); const hit = await cache.match(url); if (hit) { prog("Memuat model dari cache...", 0.3); return await (await hit.blob()).arrayBuffer(); } } catch (e) {}
    const r = await fetch(url); if (!r.ok || !r.body) throw new Error("unduh model gagal (" + r.status + ")");
    const total = +r.headers.get("content-length") || 176e6, rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; prog("Mengunduh model AI, hanya sekali", 0.05 + Math.min(1, got / total) * 0.6); }
    const blob = new Blob(parts, { type: "application/octet-stream" }); parts.length = 0;
    try { if (cache) await cache.put(url, new Response(blob)); } catch (e) {}
    return await blob.arrayBuffer();
  }
  // gabungkan mask (canvas w×h, alpha = mask) ke gambar asli
  function applyMask(mc) {
    const c = document.createElement("canvas"); c.width = S.ow; c.height = S.oh; const x = c.getContext("2d"); x.drawImage(S.orig, 0, 0);
    x.globalCompositeOperation = "destination-in"; x.imageSmoothingQuality = "high"; x.drawImage(mc, 0, 0, S.ow, S.oh); return c;
  }
  // ISNet anime-seg lewat ONNX Runtime Web: WebGPU bila ada, selain itu CPU (WebAssembly) dengan resolusi lebih kecil agar memori aman.
  async function runAnime() {
    const M = MODELS.anime, t0 = Date.now(); prog("Memuat mesin AI...", 0.04);
    const ort = LOADED.ort || (LOADED.ort = await import(ORT + "ort.webgpu.min.mjs"));
    ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1;
    // WebGPU dimatikan untuk ISNet: ORT-Web 1.20 gagal di MaxPool ceil_mode ("using ceil() in shape computation is not yet supported for MaxPool"). CPU (WebAssembly) stabil di semua perangkat.
    let sess = null, used = null, last = null;
    for (const ep of ["wasm"]) {
      if (LOADED["a" + ep]) { sess = LOADED["a" + ep]; used = ep; break; }
      try {
        const buf = LOADED.abuf || (LOADED.abuf = await getBuf(M.url));
        prog("Menyiapkan mesin " + (ep === "webgpu" ? "WebGPU" : "CPU") + "...", 0.68);
        sess = await ort.InferenceSession.create(new Uint8Array(buf), { executionProviders: [ep], graphOptimizationLevel: "all" });
        LOADED["a" + ep] = sess; used = ep; LOADED.abuf = null; break;
      } catch (e) { console.error("[removebg] sesi gagal", ep, e); last = e; prog("Mencoba mode lain...", 0.66); }
    }
    if (!sess) throw last || new Error("model tidak dapat dimuat");
    prog("Menghapus background...", 0.8); await new Promise((r) => setTimeout(r, 30));
    // ISNet anime-seg punya input tetap persegi (1024 × 1024). Gambar dipas ke kotak itu dengan menjaga rasio (sisanya hitam), lalu mask dikembalikan ke ukuran asli gambar: hasil selalu sama dengan dimensi gambar yang diunggah.
    let s = 1024; try { const md = sess.inputMetadata, sh = md && (Array.isArray(md) ? md[0] : md[sess.inputNames[0]]), d2 = sh && sh.shape; if (d2 && d2[2] > 0 && d2[2] === d2[3]) s = d2[2]; } catch (e) {}
    const go = async (s) => {
      const w0 = S.ow, h0 = S.oh, h = Math.max(1, h0 > w0 ? s : Math.round((s * h0) / w0)), w = Math.max(1, h0 > w0 ? Math.round((s * w0) / h0) : s), ox = (s - w) >> 1, oy = (s - h) >> 1, n = s * s;
      const cv = document.createElement("canvas"); cv.width = cv.height = s; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.imageSmoothingQuality = "high"; cx.drawImage(S.orig, ox, oy, w, h);
      const px = cx.getImageData(0, 0, s, s).data, f = new Float32Array(3 * n);
      for (let i = 0; i < n; i++) { f[i] = px[i * 4] / 255; f[n + i] = px[i * 4 + 1] / 255; f[2 * n + i] = px[i * 4 + 2] / 255; }
      const out = await sess.run({ [sess.inputNames[0]]: new ort.Tensor("float32", f, [1, 3, s, s]) }), raw = out[sess.outputNames[0]].data;
      return { s, w, h, ox, oy, n, raw, off: raw.length - n };
    };
    let R; try { R = await go(s); } catch (e) { const m = /Expected:\s*(\d+)/i.exec(String((e && e.message) || e)); if (m && +m[1] !== s) R = await go(+m[1]); else throw e; }
    const { w, h, ox, oy, n, raw, off } = R; s = R.s;
    let mn = Infinity, mx = -Infinity; for (let i = 0; i < n; i++) { const v = raw[off + i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    const logit = mn < 0 || mx > 1, mc = document.createElement("canvas"); mc.width = w; mc.height = h; const mxc = mc.getContext("2d"), id = mxc.createImageData(w, h), d = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = raw[off + (y + oy) * s + (x + ox)]; if (logit) v = 1 / (1 + Math.exp(-v)); const j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = 255; d[j + 3] = v * 255; }
    mxc.putImageData(id, 0, 0); console.info("[removebg] anime", used, s, ((Date.now() - t0) / 1000).toFixed(1) + "s"); return applyMask(mc);
  }
  // Warna latar: warna latar diambil dari tepi gambar, area yang terhubung ke tepi dan mirip warnanya dihapus (tanpa model, instan).
  function runColor() {
    const sc = Math.min(1, 2000 / Math.max(S.ow, S.oh)), w = Math.max(1, Math.round(S.ow * sc)), h = Math.max(1, Math.round(S.oh * sc)), n = w * h;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(S.orig, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, R = [], G = [], B = [], st = Math.max(1, Math.floor(Math.max(w, h) / 200));
    const take = (a, b) => { const i = (b * w + a) * 4; R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); };
    for (let i = 0; i < w; i += st) { take(i, 0); take(i, h - 1); } for (let j = 0; j < h; j += st) { take(0, j); take(w - 1, j); }
    const med = (a) => { a.sort((p, q) => p - q); return a[a.length >> 1]; }, br = med(R), bg = med(G), bb = med(B), hi = S.tol, lo = hi * 0.45, dist = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = d[i * 4] - br, b = d[i * 4 + 1] - bg, e = d[i * 4 + 2] - bb; dist[i] = Math.sqrt(a * a + b * b + e * e); }
    const seen = new Uint8Array(n), q = new Int32Array(n); let qh = 0, qt = 0; const push = (p) => { if (!seen[p] && dist[p] <= hi) { seen[p] = 1; q[qt++] = p; } };
    for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); } for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
    while (qh < qt) { const p = q[qh++], cx = p % w; if (cx > 0) push(p - 1); if (cx < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < n - w) push(p + w); }
    const mc = document.createElement("canvas"); mc.width = w; mc.height = h; const mxc = mc.getContext("2d"), id = mxc.createImageData(w, h), m = id.data;
    for (let i = 0; i < n; i++) { const a = seen[i] ? Math.min(1, Math.max(0, (dist[i] - lo) / (hi - lo))) : 1; m[i * 4] = m[i * 4 + 1] = m[i * 4 + 2] = 255; m[i * 4 + 3] = a * 255; }
    mxc.putImageData(id, 0, 0); return applyMask(mc);
  }
  // Transformers.js: MODNet (potret) dan BiRefNet lite q8 (desktop). Selalu WebAssembly.
  async function runTF(blob, key) {
    const M = MODELS[key], t0 = Date.now(); prog("Memuat mesin AI...", 0.05);
    const T = await import(TF); T.env.allowLocalModels = false; T.env.allowRemoteModels = true;
    const plan = M.kind === "q8" ? [{ device: "wasm", dtype: "q8" }, { device: "wasm", dtype: "fp32" }] : [{ device: "wasm", dtype: "fp32" }];
    const pc = (p) => { if (p && p.status === "progress" && p.total) prog("Mengunduh model AI, hanya sekali", 0.05 + (p.progress / 100) * 0.65); };
    let model = null, last = null, used = null;
    for (const o of plan) {
      const ck = key + o.device + o.dtype; if (LOADED[ck]) { model = LOADED[ck].m; used = ck; break; }
      try { model = await T.AutoModel.from_pretrained(M.id, { device: o.device, dtype: o.dtype, progress_callback: pc }); LOADED[ck] = { m: model }; used = ck; break; }
      catch (e) { console.error("[removebg] muat model gagal", M.id, o, e); last = e; prog("Mencoba mode lain...", 0.06); }
    }
    if (!model) throw last || new Error("model tidak dapat dimuat");
    if (!LOADED.proc) LOADED.proc = {}; const proc = LOADED.proc[M.id] || (LOADED.proc[M.id] = await T.AutoProcessor.from_pretrained(M.id));
    prog("Menghapus background...", 0.75); const img = await T.RawImage.fromBlob(blob), { pixel_values } = await proc(img);
    const ss = (model.sessions && model.sessions.model) || model.session, inName = (ss && ss.inputNames && ss.inputNames[0]) || "input";
    const res = await model({ [inName]: pixel_values }), t = res[Object.keys(res)[0]], dm = t.dims, H = dm[dm.length - 2], W = dm[dm.length - 1], raw = t.data, off = raw.length - H * W;
    let mn = Infinity, mx = -Infinity; for (let i = 0; i < H * W; i++) { const v = raw[off + i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    const logit = mn < 0 || mx > 1, mc = document.createElement("canvas"); mc.width = W; mc.height = H; const mxc = mc.getContext("2d"), id = mxc.createImageData(W, H), d = id.data;
    for (let i = 0; i < H * W; i++) { let v = raw[off + i]; if (logit) v = 1 / (1 + Math.exp(-v)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = v * 255; }
    mxc.putImageData(id, 0, 0); console.info("[removebg]", used, ((Date.now() - t0) / 1000).toFixed(1) + "s"); return applyMask(mc);
  }
  function prog(t, f) { $("rb-pt").textContent = t; const p = Math.round(Math.min(1, f) * 100) + "%"; $("rb-pb").style.width = $("rb-pc").textContent = p; }

  // ---------- tepi (haluskan + geser) ----------
  function refined(w, h) {
    const key = [w, h, S.feather, S.shift, S.sharp].join(); if (S.cache && S.cache.key === key) return S.cache.c;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(S.fg, 0, 0, w, h);
    if (S.feather || S.shift || S.sharp) {
      const id = x.getImageData(0, 0, w, h), d = id.data, n = w * h, sc = w / S.ow; let a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] / 255;
      const r = Math.max(S.feather ? S.feather : 0, S.shift ? 1 : 0) * Math.max(0.5, sc), rr = Math.round(r); let t = new Float32Array(n);
      for (let p = 0; p < 2 && rr > 0; p++) { box(a, t, w, h, rr, true); box(t, a, w, h, rr, false); }
      const th = 0.5 - S.shift * 0.1, k = S.feather ? 2.6 : (S.sharp ? 1 + S.sharp * 1.6 : 6);
      for (let i = 0; i < n; i++) { const v = Math.min(1, Math.max(0, (a[i] - th) * k + 0.5)); d[i * 4 + 3] = Math.round(v * 255); }
      x.putImageData(id, 0, 0);
    }
    S.cache = { key, c }; return c;
  }
  function box(src, dst, w, h, r, horiz) {
    const len = horiz ? w : h, lines = horiz ? h : w, st = horiz ? 1 : w, ls = horiz ? w : 1, div = 2 * r + 1;
    for (let l = 0; l < lines; l++) { const o = l * ls; let sum = 0; for (let i = -r; i <= r; i++) sum += src[o + Math.min(len - 1, Math.max(0, i)) * st];
      for (let i = 0; i < len; i++) { dst[o + i * st] = sum / div; sum += src[o + Math.min(len - 1, i + r + 1) * st] - src[o + Math.max(0, i - r) * st]; } }
  }
  function bounds(c) {
    const w = c.width, h = c.height, d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? { x: 0, y: 0, w, h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  // ---------- komposisi (pratinjau dan ekspor) ----------
  function compose(maxSide) {
    const k = Math.min(1, maxSide / Math.max(S.ow, S.oh)), W = Math.max(1, Math.round(S.ow * k)), H = Math.max(1, Math.round(S.oh * k)), fg = refined(W, H);
    let bx = { x: 0, y: 0, w: W, h: H }; if (S.crop) bx = bounds(fg);
    const c = document.createElement("canvas"); c.width = bx.w; c.height = bx.h; const x = c.getContext("2d"); x.translate(-bx.x, -bx.y);
    if (S.bg === "blur") { const b = Math.max(6, Math.round(Math.max(W, H) / 60)); x.save(); x.filter = "blur(" + b + "px)"; x.drawImage(S.orig, -b * 2, -b * 2, W + b * 4, H + b * 4); x.restore(); }
    else if (S.bg !== "transparent") { x.fillStyle = S.bg; x.fillRect(0, 0, W, H); }
    x.drawImage(fg, 0, 0); return c;
  }
  const PS = () => (S.zoom > 1 ? 2800 : 1400);
  function draw() {
    if (!S.fg) return; const ps = PS(), c = compose(ps), cv = $("rb-cv"); if (cv.width !== c.width || cv.height !== c.height) { cv.width = c.width; cv.height = c.height; }
    const cx = cv.getContext("2d"); cx.clearRect(0, 0, c.width, c.height); cx.drawImage(c, 0, 0);
    if (S.view !== "cmp") return;
    const o = $("rb-o"); o.width = c.width; o.height = c.height; const ox = o.getContext("2d"); ox.clearRect(0, 0, c.width, c.height);
    if (S.crop) { /* pembanding mengikuti area pangkas: tampilkan asli di area yang sama */ const k = Math.min(1, ps / Math.max(S.ow, S.oh)), f = refined(Math.round(S.ow * k), Math.round(S.oh * k)), b = bounds(f); ox.drawImage(S.orig, b.x / k, b.y / k, b.w / k, b.h / k, 0, 0, c.width, c.height); } else ox.drawImage(S.orig, 0, 0, c.width, c.height);
  }
  function setView(v) {
    S.view = v; const cmp = v === "cmp"; if (cmp && S.tool !== "pan") setTool("pan"); $("rb-o").hidden = !cmp; $("rb-cmp").hidden = !cmp; $("rb-range").hidden = !cmp; $("rb-ta").hidden = !cmp; $("rb-tb").hidden = !cmp;
    $("rb-view").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === v)); if (cmp) { $("rb-range").value = 50; $("rb-board").style.setProperty("--p", "50%"); draw(); }
  }
  // ---------- alat edit: kuas, auto select, undo/redo, zoom ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TOOLS = ["pan", "erase", "restore", "auto-del", "auto-add"];
  function setFg(c) {
    S.fg = c; S.cache = null; S.hist = []; S.redo = []; S.od = null;
    S.base = c.getContext("2d").getImageData(0, 0, c.width, c.height); updHist();
  }
  function initTools() {
    const m = Math.max(S.ow, S.oh), sz = $("rb-bsz"); sz.max = clamp(Math.round(m / 4), 60, 600); S.bsz = clamp(Math.round(m * 0.04), 8, +sz.max); sz.value = S.bsz; $("rb-bso").textContent = S.bsz;
    zoomMode(false); setZoom(1); $("rb-stage").scrollTo(0, 0); setTool("pan");
  }
  function setTool(t) {
    S.tool = t; S.drawing = false; if (t !== "pan" && S.view === "cmp") setView("res");
    $("rb-tools").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
    const brush = t === "erase" || t === "restore", auto = t === "auto-del" || t === "auto-add";
    $("rb-bszrow").hidden = !brush; $("rb-bhrow").hidden = !brush; $("rb-wtrow").hidden = !auto; $("rb-board").classList.toggle("rb-paint", t !== "pan"); $("rb-cur").hidden = true;
  }
  // zoom: lebar kanvas diperbesar di dalam stage yang bisa digeser; titik (cx, cy) tetap di bawah jari/kursor
  function setZoom(z, cx, cy) {
    const st = $("rb-stage"), cv = $("rb-cv"); z = clamp(z, 1, 6); if (z < 1.02) z = 1;
    if (S.zoom === 1) S.bw = cv.getBoundingClientRect().width;
    const r = st.getBoundingClientRect(); if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    const a = cv.getBoundingClientRect(), fx = a.width ? (cx - a.left) / a.width : 0.5, fy = a.height ? (cy - a.top) / a.height : 0.5, was = S.zoom;
    S.zoom = z;
    Object.assign(cv.style, z > 1 ? { width: S.bw * z + "px", maxWidth: "none", maxHeight: "none" } : { width: "", maxWidth: "", maxHeight: "" });
    $("rb-board").style.maxWidth = z > 1 ? "none" : "";
    const n = cv.getBoundingClientRect(); st.scrollLeft += n.left + fx * n.width - cx; st.scrollTop += n.top + fy * n.height - cy;
    st.classList.toggle("zm", z > 1); $("rb-zo").textContent = Math.round(z * 100) + "%";
    if ((was > 1) !== (z > 1)) draw(); // resolusi pratinjau mengikuti zoom
  }
  function zoomMode(on) { S.zmode = on; $("rb-stage").classList.toggle("zmode", on); $("rb-zt").setAttribute("aria-pressed", on); $("rb-cur").hidden = true; }
  function initZoom() {
    const st = $("rb-stage"), pts = new Map(); let gap = 0, mid = null;
    const grab = () => S.fg && (S.zmode || (S.tool === "pan" && S.zoom > 1 && S.view === "res"));
    const two = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }]; };
    st.addEventListener("pointerdown", (e) => {
      if (!grab()) return; e.preventDefault(); e.stopPropagation();
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { st.setPointerCapture(e.pointerId); } catch (er) {}
      if (pts.size === 2) [gap, mid] = two();
    }, true);
    st.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) { st.scrollLeft -= dx; st.scrollTop -= dy; return; }
      const [g, m] = two(); st.scrollLeft -= m.x - mid.x; st.scrollTop -= m.y - mid.y; if (gap) setZoom(S.zoom * (g / gap), m.x, m.y); gap = g; mid = m;
    });
    const end = (e) => { pts.delete(e.pointerId); gap = 0; if (pts.size === 2) [gap, mid] = two(); };
    st.addEventListener("pointerup", end); st.addEventListener("pointercancel", end);
    st.addEventListener("wheel", (e) => { if (!S.fg || !(S.zmode || e.ctrlKey)) return; e.preventDefault(); setZoom(S.zoom * Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY); }, { passive: false });
    $("rb-zt").onclick = () => S.fg && zoomMode(!S.zmode);
    $("rb-zp").onclick = () => S.fg && setZoom(S.zoom * 1.25);
    $("rb-zm").onclick = () => S.fg && setZoom(S.zoom / 1.25);
    $("rb-zo").onclick = () => S.fg && setZoom(1);
    document.addEventListener("keydown", (e) => {
      if (!S.fg || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName) || document.querySelector("#kbd-dlg[open]")) return;
      if (e.key === "+" || e.key === "=") setZoom(S.zoom * 1.25); else if (e.key === "-" || e.key === "_") setZoom(S.zoom / 1.25); else if (e.key === "0") setZoom(1); else if (e.key.toLowerCase() === "z") zoomMode(!S.zmode); else if (e.key === "Escape" && S.zmode) zoomMode(false); else return;
      e.preventDefault();
    });
    addEventListener("orientationchange", () => S.fg && setZoom(1));
    $("rb-tabs").onclick = (e) => {
      const b = e.target.closest("[data-p]"); if (!b) return;
      $("rb-tabs").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      document.querySelectorAll(".rb-pane").forEach((x) => (x.hidden = x.dataset.p !== b.dataset.p));
    };
  }
  function updHist() { const u = $("rb-undo"), r = $("rb-redo"); if (u) { u.disabled = !S.hist.length; r.disabled = !S.redo.length; } }
  function snap() {
    const c = S.fg; S.hist.push(c.getContext("2d").getImageData(0, 0, c.width, c.height));
    const cap = Math.max(3, Math.min(25, Math.floor(160e6 / (c.width * c.height * 4)))); while (S.hist.length > cap) S.hist.shift(); S.redo = []; updHist();
  }
  function swap(from, to) {
    if (!from.length || !S.fg) return; const c = S.fg, x = c.getContext("2d"); to.push(x.getImageData(0, 0, c.width, c.height)); x.putImageData(from.pop(), 0, 0); S.cache = null; draw(); updHist();
  }
  const undo = () => swap(S.hist, S.redo), redo = () => swap(S.redo, S.hist);
  function soon() { if (S.raf) return; S.raf = requestAnimationFrame(() => { S.raf = 0; S.cache = null; draw(); }); }
  function pt(e) { const r = $("rb-cv").getBoundingClientRect(); return { x: clamp(((e.clientX - r.left) / r.width) * S.ow, 0, S.ow - 1), y: clamp(((e.clientY - r.top) / r.height) * S.oh, 0, S.oh - 1) }; }
  let TMP = null;
  function stamp(x, y) {
    const r = S.bsz / 2, hard = S.bh / 100, fx = S.fg.getContext("2d"), r0 = Math.max(0, Math.min(r * hard, r - 0.5));
    if (S.tool === "erase") {
      const g = fx.createRadialGradient(x, y, r0, x, y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
      fx.save(); fx.globalCompositeOperation = "destination-out"; fx.fillStyle = g; fx.fillRect(x - r, y - r, r * 2, r * 2); fx.restore();
    } else {
      const d = Math.ceil(r * 2) + 2, sx = Math.round(x - d / 2), sy = Math.round(y - d / 2); if (!TMP) TMP = document.createElement("canvas"); if (TMP.width < d || TMP.height < d) { TMP.width = d; TMP.height = d; }
      const t = TMP.getContext("2d"); t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, TMP.width, TMP.height);
      const g = t.createRadialGradient(x - sx, y - sy, r0, x - sx, y - sy, r); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); t.fillStyle = g; t.fillRect(0, 0, d, d);
      t.globalCompositeOperation = "source-in"; t.drawImage(S.orig, sx, sy, d, d, 0, 0, d, d); fx.drawImage(TMP, 0, 0, d, d, sx, sy, d, d);
    }
  }
  function stroke(a, b) { const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / Math.max(1, S.bsz * 0.15))); for (let i = 1; i <= n; i++) stamp(a.x + (dx * i) / n, a.y + (dy * i) / n); }
  function ring(e) {
    const c = $("rb-cur"); if (S.tool !== "erase" && S.tool !== "restore") { c.hidden = true; return; }
    const bd = $("rb-board").getBoundingClientRect(), cr = $("rb-cv").getBoundingClientRect(), d = Math.max(4, S.bsz * (cr.width / S.ow));
    c.hidden = false; c.style.width = c.style.height = d + "px"; c.style.left = e.clientX - bd.left + "px"; c.style.top = e.clientY - bd.top + "px";
  }
  // Auto Select: pilih area berwarna mirip yang saling tersambung dari titik yang disentuh, lalu hapus atau pulihkan.
  function autoSel(p, add) {
    const w = S.ow, h = S.oh, n = w * h; if (!S.od) S.od = S.orig.getContext("2d").getImageData(0, 0, w, h).data;
    const d = S.od, sx = Math.floor(p.x), sy = Math.floor(p.y), i0 = (sy * w + sx) * 4, r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], T2 = S.wt * S.wt;
    const seen = new Uint8Array(n), q = new Int32Array(n); let qh = 0, qt = 0; const s0 = sy * w + sx; seen[s0] = 1; q[qt++] = s0;
    const ok = (k) => { const i = k * 4, a = d[i] - r0, b = d[i + 1] - g0, c = d[i + 2] - b0; return a * a + b * b + c * c <= T2; };
    const nb = (k, f) => { const x = k % w; if (x > 0) f(k - 1); if (x < w - 1) f(k + 1); if (k >= w) f(k - w); if (k < n - w) f(k + w); };
    const grow = (k) => { if (!seen[k] && ok(k)) { seen[k] = 1; q[qt++] = k; } };
    while (qh < qt) nb(q[qh++], grow);
    const core = qt; for (let i = 0; i < core; i++) nb(q[i], (k) => { if (!seen[k]) { seen[k] = 1; q[qt++] = k; } }); // tepi 1 px ikut, agar tidak ada garis sisa
    snap(); const c = S.fg, fx = c.getContext("2d"), id = fx.getImageData(0, 0, w, h), fd = id.data;
    for (let i = 0; i < qt; i++) { const k = q[i] * 4; if (add) { fd[k] = d[k]; fd[k + 1] = d[k + 1]; fd[k + 2] = d[k + 2]; fd[k + 3] = 255; } else fd[k + 3] = 0; }
    fx.putImageData(id, 0, 0); S.cache = null; draw(); toast((add ? "Dipulihkan " : "Dihapus ") + nl(core) + " piksel.");
  }
  // Rapikan: bintik kecil di dalam area (bukan menyentuh tepi gambar) dibuang, lubang kecil ditutup.
  function tidy() {
    if (!S.fg) return; const w = S.ow, h = S.oh, n = w * h; snap(); const c = S.fg, fx = c.getContext("2d"), id = fx.getImageData(0, 0, w, h), fd = id.data;
    if (!S.od) S.od = S.orig.getContext("2d").getImageData(0, 0, w, h).data; const od = S.od, lim = Math.max(30, Math.round(n * 0.002)), vis = new Uint8Array(n), q = new Int32Array(n); let fixed = 0;
    for (let s0 = 0; s0 < n; s0++) {
      if (vis[s0]) continue; const fgc = fd[s0 * 4 + 3] > 127; let qh = 0, qt = 0, edge = false; vis[s0] = 1; q[qt++] = s0; const t = (m) => { if (!vis[m] && (fd[m * 4 + 3] > 127) === fgc) { vis[m] = 1; q[qt++] = m; } };
      while (qh < qt) {
        const k = q[qh++], x = k % w, y = (k / w) | 0; if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
        if (x > 0) t(k - 1); if (x < w - 1) t(k + 1); if (y > 0) t(k - w); if (y < h - 1) t(k + w);
      }
      if (qt < lim && !edge) { fixed++; for (let i = 0; i < qt; i++) { const k = q[i] * 4; if (fgc) fd[k + 3] = 0; else { fd[k] = od[k]; fd[k + 1] = od[k + 1]; fd[k + 2] = od[k + 2]; fd[k + 3] = 255; } } }
    }
    fx.putImageData(id, 0, 0); S.cache = null; draw(); toast(fixed ? "Dirapikan: " + nl(fixed) + " bagian kecil." : "Tidak ada bintik kecil.");
  }
  // ---------- unduh ----------
  async function save(maxSide) {
    if (!S.fg) return; const fmt = $("rb-fmt").value, mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
    const c = compose(maxSide); let src = c;
    if (fmt === "jpg" && S.bg === "transparent") { src = document.createElement("canvas"); src.width = c.width; src.height = c.height; const x = src.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); }
    const blob = await new Promise((r) => src.toBlob(r, mime, 0.95)); if (!blob) return toast("Gagal membuat berkas.");
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kazuverse-removebg-" + S.name + "" + "." + fmt; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Terunduh " + c.width + "×" + c.height + " px.");
  }
  // ---------- event ----------
  const dz = $("rb-drop"), fi = $("rb-file");
  fillModels(); $("rb-model").onchange = () => { tolRow(); try { localStorage.setItem(KEY, $("rb-model").value); } catch (e) {} };
  dz.onclick = (e) => { if (e.target.closest(".rb-q")) return; fi.click(); };
  dz.onkeydown = (e) => { if (e.target === dz && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); fi.click(); } };
  fi.onchange = () => { if (fi.files[0]) pick(fi.files[0]); fi.value = ""; };
  ["dragover", "dragenter"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
  dz.addEventListener("drop", (e) => { if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); });
  document.addEventListener("paste", (e) => { const f = e.clipboardData && e.clipboardData.files[0]; if (f && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) pick(f); });
  $("rb-view").onclick = (e) => { const b = e.target.closest("button"); if (b) setView(b.dataset.v); };
  $("rb-range").oninput = (e) => $("rb-board").style.setProperty("--p", e.target.value + "%");
  let tm = 0; const later = () => { clearTimeout(tm); tm = setTimeout(draw, 90); };
  $("rb-f").oninput = (e) => { S.feather = +e.target.value; $("rb-fo").textContent = e.target.value; later(); };
  $("rb-s").oninput = (e) => { S.shift = +e.target.value; $("rb-so").textContent = e.target.value; later(); };
  $("rb-t").oninput = (e) => { S.tol = +e.target.value; $("rb-to").textContent = e.target.value; if (S.model === "color" && S.orig && !S.busy) { clearTimeout(tm2); tm2 = setTimeout(() => { setFg(runColor()); draw(); }, 120); } };
  let tm2 = 0;
  $("rb-crop").onchange = (e) => { S.crop = e.target.checked; draw(); };
  $("rb-hd").onclick = () => save(MAXSIDE);
  $("rb-tools").onclick = (e) => { const b = e.target.closest("button"); if (b && S.fg) setTool(b.dataset.t); };
  $("rb-bsz").oninput = (e) => { S.bsz = +e.target.value; $("rb-bso").textContent = e.target.value; };
  $("rb-bh").oninput = (e) => { S.bh = +e.target.value; $("rb-bho").textContent = e.target.value; };
  $("rb-wt").oninput = (e) => { S.wt = +e.target.value; $("rb-wto").textContent = e.target.value; };
  $("rb-sh").oninput = (e) => { S.sharp = +e.target.value; $("rb-sho").textContent = e.target.value; later(); };
  $("rb-undo").onclick = undo; $("rb-redo").onclick = redo; $("rb-tidy").onclick = tidy;
  $("rb-base").onclick = () => { if (!S.base || !S.fg) return; snap(); S.fg.getContext("2d").putImageData(S.base, 0, 0); S.cache = null; draw(); toast("Hasil AI dikembalikan."); };
  document.addEventListener("keydown", (e) => { if (!S.fg || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName) && e.target.type !== "range") return; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) { e.preventDefault(); redo(); } });
  const bd = $("rb-board");
  bd.addEventListener("pointerdown", (e) => {
    if (!S.fg || S.tool === "pan" || S.view !== "res" || S.busy || (e.pointerType === "mouse" && e.button !== 0)) return; e.preventDefault(); const p = pt(e);
    if (S.tool === "auto-del" || S.tool === "auto-add") { autoSel(p, S.tool === "auto-add"); return; }
    try { bd.setPointerCapture(e.pointerId); } catch (er) {} S.drawing = true; snap(); S.last = p; stamp(p.x, p.y); ring(e); soon();
  });
  bd.addEventListener("pointermove", (e) => { if (!S.fg) return; ring(e); if (!S.drawing) return; const p = pt(e); stroke(S.last, p); S.last = p; soon(); });
  const endp = () => { S.drawing = false; if (S.raf === 0) soon(); };
  bd.addEventListener("pointerup", (e) => { endp(); if (e.pointerType !== "mouse") $("rb-cur").hidden = true; }); bd.addEventListener("pointercancel", endp); bd.addEventListener("pointerleave", () => { $("rb-cur").hidden = true; });
  $("rb-new").onclick = () => { S.fg = S.orig = S.cache = S.base = S.od = null; S.hist = []; S.redo = []; updHist(); $("rb-work").classList.add("hidden"); $("rb-drop").classList.remove("hidden"); ui(); };
  initZoom();
  // editor langsung terlihat penuh begitu hasil siap
  new MutationObserver(() => { const w = $("rb-work"); if (!w.classList.contains("hidden")) w.scrollIntoView({ block: "start" }); }).observe($("rb-work"), { attributes: true, attributeFilter: ["class"] });
  ui();
})();
