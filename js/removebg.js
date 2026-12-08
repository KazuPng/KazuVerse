// removebg.js v1.9.5: Remove BG. Model open source (ISNet via @imgly/background-removal) berjalan penuh di browser: gratis, tanpa server, gambar tidak diunggah.
// Aturan: sudah login = tanpa batas + unduh HD. Belum login = 3 proses per hari (dihitung di perangkat) dan unduh Standar (maks 720 px).
(function () {
  const $ = (s) => document.getElementById(s), TF = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3", TFM = { modnet: "Xenova/modnet", birefnet: "onnx-community/BiRefNet_lite" }, ENG = [ // urutan percobaan; alias lodash -> lodash-es memperbaiki error "does not provide an export named memoize" pada bundle +esm jsDelivr
    { u: "https://esm.sh/@imgly/background-removal@1.5.5?alias=lodash:lodash-es", m: { isnet_quint8: "isnet_quint8", isnet_fp16: "isnet_fp16", isnet: "isnet" } },
    { u: "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm", m: { isnet_quint8: "isnet_quint8", isnet_fp16: "isnet_fp16", isnet: "isnet" } },
    { u: "https://esm.sh/@imgly/background-removal@1.4.5?alias=lodash:lodash-es", m: { isnet_quint8: "small", isnet_fp16: "medium", isnet: "medium" } },
    { u: "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/+esm", m: { isnet_quint8: "small", isnet_fp16: "medium", isnet: "medium" } }], MAXIN = 15e6, MAXSIDE = 4096, GUEST_DAY = 3, SD = 720;
  const S = { me: null, name: "gambar", ow: 0, oh: 0, orig: null, fg: null, bg: "transparent", color: "#ffffff", feather: 0, shift: 0, crop: false, view: "res", busy: false, cache: null };
  const SW = [["transparent", "ck", "Transparan"], ["#ffffff", "", "Putih"], ["#111111", "", "Hitam"], ["#ff8fb1", "", "Pink"], ["#ffd93d", "", "Kuning"], ["#9dff00", "", "Lime"], ["#7fe8b8", "", "Mint"], ["#79c7ff", "", "Biru"], ["#b69cff", "", "Ungu"], ["blur", "bl", "Blur latar asli"]];
  const day = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const used = () => { try { const j = JSON.parse(localStorage.getItem("kv-rbg") || "{}"); return j.d === day() ? j.n | 0 : 0; } catch (e) { return 0; } };
  const bump = () => { try { localStorage.setItem("kv-rbg", JSON.stringify({ d: day(), n: used() + 1 })); } catch (e) {} };
  const left = () => (S.me ? Infinity : Math.max(0, GUEST_DAY - used()));
  const toast = (m) => KV.toast(m);
  const nl = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  function ui() {
    const q = $("rb-quota"), l = left();
    q.className = "rb-chip" + (S.me ? "" : l ? "" : " warn");
    q.textContent = S.me ? "Login · tanpa batas" : l ? "Tamu · sisa " + l + " dari " + GUEST_DAY + " hari ini" : "Batas harian tamu habis · masuk untuk tanpa batas";
    const hd = $("rb-hd"), sd = $("rb-sd"); sd.hidden = !!S.me; hd.textContent = S.me ? "Unduh HD" : "Masuk untuk Unduh HD";
    $("rb-note").textContent = S.me ? "Unduhan HD memakai resolusi asli gambarmu (maks " + nl(MAXSIDE) + " px)." : "Tamu: hasil bisa diunduh versi Standar. Masuk (gratis) untuk Unduh HD dan proses tanpa batas.";
    const sw = $("rb-sw"); if (!sw.firstChild) {
      sw.innerHTML = SW.map(([v, c, t]) => `<button type="button" class="${c}" style="--c:${v === "transparent" || v === "blur" ? "transparent" : v}" data-v="${v}" title="${t}" aria-label="${t}"></button>`).join("") + '<input type="color" id="rb-col" value="#ffffff" title="Warna sendiri" aria-label="Warna sendiri">';
      sw.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; S.bg = b.dataset.v; paintSw(); draw(); };
      $("rb-col").oninput = (e) => { S.bg = e.target.value; paintSw(); draw(); };
    }
    paintSw();
  }
  function paintSw() { $("rb-sw").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.bg)); $("rb-board").classList.toggle("ck", S.bg === "transparent"); const f = $("rb-fmt"); [...f.options].forEach((o) => { if (o.value === "jpg") o.disabled = S.bg === "transparent"; }); if (S.bg === "transparent" && f.value === "jpg") f.value = "png"; }

  // ---------- alur ----------
  async function pick(file) {
    if (S.busy) return;
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return toast("Pilih gambar JPG, PNG, atau WebP.");
    if (file.size > MAXIN) return toast("Maksimal 15 MB.");
    if (left() <= 0) { $("rb-quota").scrollIntoView({ behavior: "smooth", block: "center" }); return toast("Batas harian tamu habis. Masuk (gratis) untuk tanpa batas."); }
    S.busy = true; const pr = $("rb-prog"); pr.classList.remove("hidden"); $("rb-work").classList.add("hidden"); prog("Membaca gambar...", 0.02);
    try {
      let bm = await createImageBitmap(file); const k = Math.min(1, MAXSIDE / Math.max(bm.width, bm.height));
      const c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
      S.ow = c.width; S.oh = c.height; S.orig = c; S.name = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "gambar";
      const blob = await new Promise((r) => c.toBlob(r, "image/png"));
      prog("Memuat mesin AI...", 0.05); const model = $("rb-model").value; try { localStorage.setItem("kv-rbm", model); } catch (e) {}
      const cb = (key, cur, tot) => { try { const f = tot ? cur / tot : 0, dl = /fetch/i.test(key); prog(dl ? "Mengunduh model AI " + Math.round(f * 100) + "% (hanya sekali)" : "Menghapus background...", dl ? 0.05 + f * 0.7 : 0.8 + f * 0.19); } catch (x) {} };
      let fc;
      if (TFM[model]) { fc = await runTF(blob, model); }
      else {
      let out = null, last = null;
      for (const en of ENG) { // mesin ISNet (imgly): coba berurutan
        try {
          const lib = await import(en.u), fn = lib.removeBackground || (lib.default && (lib.default.removeBackground || lib.default));
          if (typeof fn !== "function") throw new Error("API mesin tidak ditemukan");
          out = await fn(blob, { model: en.m[model], output: { format: "image/png", quality: 1 }, progress: cb }); break;
        } catch (err) { console.error("[removebg]", en.u, err); last = err; prog("Mencoba mesin cadangan...", 0.06); }
      }
      if (!out) throw last || new Error("mesin tidak tersedia");
      const fb = await createImageBitmap(out); fc = document.createElement("canvas"); fc.width = S.ow; fc.height = S.oh; fc.getContext("2d").drawImage(fb, 0, 0, S.ow, S.oh);
      }
      S.fg = fc; S.cache = null;
      bump(); pr.classList.add("hidden"); $("rb-drop").classList.add("hidden"); $("rb-work").classList.remove("hidden"); ui(); setView("res"); draw(); toast("Selesai.");
    } catch (e) {
      console.error(e); pr.classList.add("hidden"); $("rb-drop").classList.remove("hidden");
      const msg = String((e && (e.message || e.name)) || e || "tidak diketahui").slice(0, 140); toast("Gagal memproses: " + msg);
    } finally { S.busy = false; ui(); }
  }
  // Transformers.js (Apache-2.0 / MIT): MODNet (potret) dan BiRefNet lite (umum). Berjalan di browser lewat ONNX Runtime Web.
  async function runTF(blob, kind) {
    prog("Memuat mesin AI...", 0.05); const T = await import(TF); T.env.allowLocalModels = false; const id = TFM[kind];
    const pc = (p) => { if (p && p.status === "progress" && p.total) prog("Mengunduh model AI " + Math.round(p.progress) + "% (hanya sekali)", 0.05 + (p.progress / 100) * 0.7); };
    const model = await T.AutoModel.from_pretrained(id, { dtype: "fp32", progress_callback: pc }), proc = await T.AutoProcessor.from_pretrained(id);
    prog("Menghapus background...", 0.8); const img = await T.RawImage.fromBlob(blob), { pixel_values } = await proc(img);
    const ss = (model.sessions && model.sessions.model) || model.session, inName = (ss && ss.inputNames && ss.inputNames[0]) || "input";
    const res = await model({ [inName]: pixel_values }), t = res[Object.keys(res)[0]], dm = t.dims, H = dm[dm.length - 2], W = dm[dm.length - 1], raw = t.data, off = raw.length - H * W;
    let mn = Infinity, mx = -Infinity; for (let i = 0; i < H * W; i++) { const v = raw[off + i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    const logit = mn < 0 || mx > 1, u8 = new Uint8ClampedArray(H * W); for (let i = 0; i < H * W; i++) { let v = raw[off + i]; if (logit) v = 1 / (1 + Math.exp(-v)); u8[i] = v * 255; }
    const mk = await new T.RawImage(u8, W, H, 1).resize(S.ow, S.oh), c = document.createElement("canvas"); c.width = S.ow; c.height = S.oh;
    const x = c.getContext("2d"); x.drawImage(S.orig, 0, 0); const id2 = x.getImageData(0, 0, S.ow, S.oh), d = id2.data, md = mk.data, ch = mk.channels || 1;
    for (let i = 0; i < S.ow * S.oh; i++) d[i * 4 + 3] = md[i * ch]; x.putImageData(id2, 0, 0); return c;
  }
  function prog(t, f) { $("rb-pt").textContent = t; $("rb-pb").style.width = Math.round(Math.min(1, f) * 100) + "%"; }

  // ---------- tepi (haluskan + geser) ----------
  function refined(w, h) {
    const key = [w, h, S.feather, S.shift].join(); if (S.cache && S.cache.key === key) return S.cache.c;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(S.fg, 0, 0, w, h);
    if (S.feather || S.shift) {
      const id = x.getImageData(0, 0, w, h), d = id.data, n = w * h, sc = w / S.ow; let a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] / 255;
      const r = Math.max(S.feather ? S.feather : 0, S.shift ? 1 : 0) * Math.max(0.5, sc), rr = Math.round(r); let t = new Float32Array(n);
      for (let p = 0; p < 2 && rr > 0; p++) { box(a, t, w, h, rr, true); box(t, a, w, h, rr, false); }
      const th = 0.5 - S.shift * 0.1, k = S.feather ? 2.6 : 6;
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
  function draw() {
    if (!S.fg) return; const c = compose(1400), cv = $("rb-cv"); cv.width = c.width; cv.height = c.height; cv.getContext("2d").drawImage(c, 0, 0);
    const o = $("rb-o"); o.width = c.width; o.height = c.height; const ox = o.getContext("2d"); ox.clearRect(0, 0, c.width, c.height);
    if (S.crop) { /* pembanding mengikuti area pangkas: tampilkan asli di area yang sama */ const k = Math.min(1, 1400 / Math.max(S.ow, S.oh)), f = refined(Math.round(S.ow * k), Math.round(S.oh * k)), b = bounds(f); ox.drawImage(S.orig, b.x / k, b.y / k, b.w / k, b.h / k, 0, 0, c.width, c.height); } else ox.drawImage(S.orig, 0, 0, c.width, c.height);
  }
  function setView(v) {
    S.view = v; const cmp = v === "cmp"; $("rb-o").hidden = !cmp; $("rb-cmp").hidden = !cmp; $("rb-range").hidden = !cmp; $("rb-ta").hidden = !cmp; $("rb-tb").hidden = !cmp;
    $("rb-view").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === v)); if (cmp) { $("rb-range").value = 50; $("rb-board").style.setProperty("--p", "50%"); }
  }
  // ---------- unduh ----------
  async function save(maxSide) {
    if (!S.fg) return; const fmt = $("rb-fmt").value, mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
    const c = compose(maxSide); let src = c;
    if (fmt === "jpg" && S.bg === "transparent") { src = document.createElement("canvas"); src.width = c.width; src.height = c.height; const x = src.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); }
    const blob = await new Promise((r) => src.toBlob(r, mime, 0.95)); if (!blob) return toast("Gagal membuat berkas.");
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kazuverse-removebg-" + S.name + (maxSide <= SD ? "-sd" : "") + "." + fmt; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { KV.audit && S.me && KV.audit("tool.removebg", fmt + " " + c.width + "x" + c.height); } catch (e) {}
    toast("Terunduh " + c.width + "×" + c.height + " px.");
  }
  // ---------- event ----------
  const dz = $("rb-drop"), fi = $("rb-file");
  try { const m = localStorage.getItem("kv-rbm"); if (m && [...$("rb-model").options].some((o) => o.value === m)) $("rb-model").value = m; } catch (e) {}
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
  $("rb-crop").onchange = (e) => { S.crop = e.target.checked; draw(); };
  $("rb-hd").onclick = () => { if (!S.me) { toast("Masuk dulu untuk Unduh HD."); setTimeout(() => { location.href = "login"; }, 1100); return; } save(MAXSIDE); };
  $("rb-sd").onclick = () => save(SD);
  $("rb-new").onclick = () => { S.fg = S.orig = S.cache = null; $("rb-work").classList.add("hidden"); $("rb-drop").classList.remove("hidden"); ui(); };
  document.addEventListener("kv-auth", (e) => { S.me = e.detail && e.detail.user; ui(); }, { once: true });
  ui();
})();
