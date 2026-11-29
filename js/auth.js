// Auth + role. Cek role di UI hanya untuk tampilan; keamanan asli = RLS di database.
window.KV = window.KV || {};

KV.getUser = async () => (await sb.auth.getUser()).data.user;

KV.getProfile = async () => {
  const user = await KV.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data;
};

KV.signUp = (email, password) => sb.auth.signUp({ email, password });
KV.signIn = (email, password) => sb.auth.signInWithPassword({ email, password });
KV.signInGoogle = () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/index.html", queryParams: { prompt: "select_account" } } });
KV.signOut = async () => { await sb.auth.signOut(); location.href = "login.html"; };
KV.resetPassword = (email) =>
  sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/settings.html" });

// Pakai di halaman yang butuh login / admin.
KV.requireLogin = async () => {
  const user = await KV.getUser();
  if (!user) { location.href = "login.html"; return null; }
  return user;
};
// v0.7: admin hanya akun pemilik (role admin DAN email cocok). Keamanan asli tetap di RLS (is_admin()).
KV.OWNER_EMAIL = "juliandoniel777@gmail.com";
KV.isOwner = (user, profile) => !!(user && profile && profile.role === "admin" && String(user.email || "").toLowerCase() === KV.OWNER_EMAIL);
KV.requireAdmin = async () => {
  const user = await KV.getUser();
  const p = user ? await KV.getProfile() : null;
  if (!KV.isOwner(user, p)) { location.replace("index.html"); return null; }
  return p;
};

KV.toast = (msg) => {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3000);
};

// ---- v0.3: profil & akun ----
KV.ensureProfile = async () => {
  const user = await KV.getUser();
  if (!user) return null;
  let p = await KV.getProfile();
  if (!p) { const r = await sb.from("profiles").upsert({ id: user.id }).select().maybeSingle(); p = r.data; }
  // Login Google: isi nickname awal dari nama akun Google (sekali saja)
  const gn = user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name);
  if (p && !p.nickname && gn) { const r = await sb.from("profiles").update({ nickname: gn.slice(0, 30) }).eq("id", user.id).select().maybeSingle(); if (r.data) p = r.data; }
  return p;
};
// Hanya kolom yang boleh diubah user. role/tier tidak pernah dikirim dari sini.
KV.updateProfile = async (patch) => {
  const user = await KV.getUser();
  const ok = ["nickname", "bio", "pronoun", "avatar_url", "theme"];
  const row = { id: user.id };
  ok.forEach((k) => { if (k in patch) row[k] = patch[k]; });
  return sb.from("profiles").upsert(row).select().maybeSingle();
};
KV.uploadAvatar = async (file) => {
  if (!file.type.startsWith("image/") || file.size > 8e6) throw new Error("Pilih gambar maksimal 8 MB.");
  const user = await KV.getUser();
  const bmp = await createImageBitmap(file), s = 256, m = Math.min(bmp.width, bmp.height);
  const c = Object.assign(document.createElement("canvas"), { width: s, height: s });
  c.getContext("2d").drawImage(bmp, (bmp.width - m) / 2, (bmp.height - m) / 2, m, m, 0, 0, s, s);
  const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  const path = user.id + "/avatar.jpg";
  const { error } = await sb.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw error;
  return sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
};
KV.changePassword = (pw) => sb.auth.updateUser({ password: pw });
KV.exportData = async () => {
  const user = await KV.getUser(), profile = await KV.getProfile();
  const blob = new Blob([JSON.stringify({ email: user.email, created_at: user.created_at, profile }, null, 2)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "kazuverse-data.json" });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// Pesan galat yang ramah. Dipakai di toast.
KV.err = (e) => {
  const m = (e && e.message) || String(e || "");
  if (/schema cache|relation .*profiles|does not exist/i.test(m)) return "Database profil belum disiapkan. Jalankan SQL v0.4 di Supabase.";
  if (/permission denied/i.test(m)) return "Izin database kurang. Jalankan SQL v0.5 di Supabase.";
  if (/duplicate key|cards_set_number_uq/i.test(m)) return "Nomor kartu sudah dipakai di set ini.";
  if (/provider is not enabled|unsupported provider/i.test(m)) return "Login Google belum aktif di Supabase (Authentication → Providers → Google).";
  if (/could not find the function|function .* does not exist/i.test(m)) return "Fungsi draw belum ada. Jalankan docs/supabase_v0.7.sql di Supabase.";
  if (/packs_mechanic|mechanic.*(check|constraint)|invalid input value for enum/i.test(m)) return "Mekanik Campuran butuh SQL v0.7. Jalankan docs/supabase_v0.7.sql di Supabase.";
  if (/bucket not found/i.test(m)) return "Bucket foto belum dibuat. Jalankan SQL v0.4 di Supabase.";
  if (/row-level security|violates/i.test(m)) return "Akses ditolak. Cek kebijakan (RLS) di Supabase.";
  return m || "Terjadi kesalahan.";
};

// ---- v0.6: admin ----
KV.audit = async (action, target) => { try { await sb.from("audit_log").insert({ action, target: String(target || "").slice(0, 120) }); } catch (e) {} };
// ---- v0.7: pipeline gambar kartu ----
// Baca gambar sekuat mungkin: createImageBitmap bisa gagal di PNG transparan tertentu
// ("The source image could not be decoded"), jadi ada beberapa jalur cadangan.
KV.sniffImage = (u8) => {
  const h = (i, ...b) => b.every((v, k) => u8[i + k] === v);
  if (h(0, 0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (h(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (h(0, 0x47, 0x49, 0x46, 0x38)) return "image/gif";
  if (h(0, 0x52, 0x49, 0x46, 0x46) && h(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return "";
};
KV.loadImage = async (file) => {
  const buf = await file.arrayBuffer(), type = KV.sniffImage(new Uint8Array(buf, 0, 16)) || file.type;
  if (!/^image\//.test(type)) throw new Error("File bukan gambar.");
  const blob = new Blob([buf], { type });
  const tries = [
    async () => createImageBitmap(blob),
    async () => createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }),
    async () => {
      const url = URL.createObjectURL(blob);
      try {
        const im = new Image(); im.decoding = "async"; im.src = url;
        await (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; }));
        return im;
      } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    },
    async () => {
      const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
      const im = new Image(); im.src = url;
      await new Promise((ok, no) => { im.onload = ok; im.onerror = no; });
      return im;
    },
  ];
  for (const t of tries) { try { const img = await t(); if ((img.naturalWidth || img.width) > 0) return img; } catch (e) {} }
  throw new Error("Gambar tidak bisa dibaca. Simpan ulang sebagai PNG atau JPG lalu coba lagi.");
};
const kvCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const kvToBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
// Crop otomatis ke bagian yang berisi (buang area transparan), lalu rapikan ke rasio 3:4.
// Hasil: { blob, ocr (canvas hasil crop untuk OCR), w, h, trimmed }
KV.prepareCardImage = async (file) => {
  if (file.size > 25e6) throw new Error("Pilih gambar maksimal 25 MB.");
  const img = await KV.loadImage(file), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const k = Math.min(1, 1800 / Math.max(iw, ih));
  const base = kvCanvas(iw * k, ih * k), bx = base.getContext("2d", { willReadFrequently: true });
  bx.drawImage(img, 0, 0, base.width, base.height);
  if (img.close) img.close();
  // cari kotak isi (alpha > 24); skala kecil biar cepat
  const sm = Math.min(1, 400 / Math.max(base.width, base.height)), sc = kvCanvas(base.width * sm, base.height * sm);
  const sx = sc.getContext("2d", { willReadFrequently: true }); sx.drawImage(base, 0, 0, sc.width, sc.height);
  const d = sx.getImageData(0, 0, sc.width, sc.height).data;
  let x0 = sc.width, y0 = sc.height, x1 = -1, y1 = -1, clear = 0;
  for (let y = 0; y < sc.height; y++) for (let x = 0; x < sc.width; x++) {
    const a = d[(y * sc.width + x) * 4 + 3];
    if (a < 250) clear++;
    if (a > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  let crop = { x: 0, y: 0, w: base.width, h: base.height }, trimmed = false;
  if (x1 >= x0 && y1 >= y0 && clear > sc.width * sc.height * 0.002) {
    const pad = 0.004; // sedikit napas agar tepi tidak terpotong
    const cx = Math.max(0, Math.floor((x0 / sc.width - pad) * base.width)), cy = Math.max(0, Math.floor((y0 / sc.height - pad) * base.height));
    const ex = Math.min(base.width, Math.ceil(((x1 + 1) / sc.width + pad) * base.width)), ey = Math.min(base.height, Math.ceil(((y1 + 1) / sc.height + pad) * base.height));
    crop = { x: cx, y: cy, w: ex - cx, h: ey - cy }; trimmed = true;
  }
  const ocr = kvCanvas(crop.w, crop.h); ocr.getContext("2d").drawImage(base, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
  // rasio 3:4: hampir pas -> rapatkan; selisih besar -> tambah ruang transparan (tanpa distorsi)
  const R = 3 / 4, r = crop.w / crop.h;
  let ow, oh, dw, dh, dx, dy;
  if (Math.abs(r - R) / R < 0.03) { oh = Math.min(1000, crop.h); ow = oh * R; dw = ow; dh = oh; dx = dy = 0; }
  else if (r > R) { ow = Math.min(crop.w, 750); oh = ow / R; dw = ow; dh = ow / r; dx = 0; dy = (oh - dh) / 2; }
  else { oh = Math.min(crop.h, 1000); ow = oh * R; dh = oh; dw = oh * r; dy = 0; dx = (ow - dw) / 2; }
  const out = kvCanvas(ow, oh); out.getContext("2d").drawImage(ocr, 0, 0, ocr.width, ocr.height, dx, dy, dw, dh);
  let blob = await kvToBlob(out, "image/webp", 0.9);
  if (!blob || blob.type !== "image/webp") blob = await kvToBlob(out, "image/png");
  return { blob, ocr, w: out.width, h: out.height, trimmed };
};
KV.uploadCardBlob = async (blob) => {
  const ext = blob.type === "image/webp" ? "webp" : "png";
  const path = crypto.randomUUID() + "." + ext;
  const { error } = await sb.storage.from("cards").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw error;
  return sb.storage.from("cards").getPublicUrl(path).data.publicUrl;
};
// Kompatibel dengan kode lama: terima File atau hasil prepareCardImage.
KV.uploadCardImage = async (file) => KV.uploadCardBlob(file && file.blob ? file.blob : (await KV.prepareCardImage(file)).blob);

// ---- v0.7: baca teks desain kartu (OCR di browser, Tesseract.js) ----
KV.loadTesseract = () => window.Tesseract ? Promise.resolve(window.Tesseract) : (KV._tp = KV._tp || new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  s.onload = () => ok(window.Tesseract); s.onerror = () => { KV._tp = null; no(new Error("Pustaka OCR gagal dimuat. Cek koneksi.")); }; document.head.appendChild(s);
}));
// Format deskripsi dari teks kanan atas kartu. Ubah di sini bila mau format lain.
KV.descFromType = (t) => "Card Type: " + t;
KV.readCardMeta = async (canvas, rarities) => {
  const T = await KV.loadTesseract();
  const band = (y0, y1, invert) => {
    const h = Math.max(1, Math.round(canvas.height * (y1 - y0))), sc = Math.min(3, 1600 / canvas.width), c = kvCanvas(canvas.width * sc, h * sc), g = c.getContext("2d");
    g.filter = invert ? "grayscale(1) contrast(1.6) invert(1)" : "grayscale(1) contrast(1.6)";
    g.drawImage(canvas, 0, canvas.height * y0, canvas.width, h, 0, 0, c.width, c.height);
    return c;
  };
  const worker = await T.createWorker("eng");
  const words = [];
  try {
    const run = async (c, y0, y1, bandH) => {
      const { data } = await worker.recognize(c);
      (data.words || []).forEach((w) => { if (w.confidence >= 35 && /\S/.test(w.text)) words.push({ t: w.text.trim(), cx: (w.bbox.x0 + w.bbox.x1) / 2 / c.width, cy: y0 + ((w.bbox.y0 + w.bbox.y1) / 2 / c.height) * (y1 - y0), top: w.bbox.y0 / c.height }); });
    };
    await run(band(0, 0.3), 0, 0.3);
    if (words.length < 2) { words.length = 0; await run(band(0, 0.3, true), 0, 0.3); }
    const all0 = words.map((w) => w.t).join(" ");
    if (!/\d\s*[\/|]\s*\d/.test(all0) || !words.some((w) => /rare|common|uncommon|legend|myth|^(c|u|r|sr|ur|lgnd|myth)$/i.test(w.t))) await run(band(0.78, 1), 0.78, 1);
  } finally { await worker.terminate(); }
  const text = words.map((w) => w.t).join(" "), out = {};
  const m = text.match(/(\d{1,4})\s*[\/|]\s*(\d{1,4})/);
  if (m) { out.number = +m[1]; out.total = +m[2]; }
  const norm = text.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ");
  const names = [["ultra rare", "UR"], ["super rare", "SR"], ["uncommon", "U"], ["common", "C"], ["legendary", "LGND"], ["mythical", "MYTH"], ["mythic", "MYTH"], ["rare", "R"]];
  const hit = names.find(([n]) => norm.includes(n));
  if (hit) out.rarity = hit[1];
  else { const code = words.find((w) => /^(UR|SR|LGND|MYTH)$/.test(w.t.replace(/[^A-Za-z]/g, ""))); if (code) out.rarity = code.t.replace(/[^A-Za-z]/g, ""); }
  // nama = baris teratas sisi kiri; tipe = baris teratas sisi kanan. Token nomor/rarity dibuang.
  const skip = (t) => /\d\s*[\/|]\s*\d/.test(t) || /^[\d\/|#.\-]+$/.test(t) || /^(ultra|super|rare|common|uncommon|legendary|mythical|mythic|ur|sr|lgnd|myth)$/i.test(t.replace(/[^A-Za-z\/\d]/g, ""));
  const topWords = words.filter((w) => w.cy < 0.3 && !skip(w.t)).sort((a, b) => a.top - b.top);
  if (topWords.length) {
    const firstY = topWords[0].top, line = topWords.filter((w) => Math.abs(w.top - firstY) < 0.04);
    const left = line.filter((w) => w.cx < 0.55).sort((a, b) => a.cx - b.cx).map((w) => w.t).join(" ").replace(/[^\p{L}\p{N} '’.&-]/gu, "").trim();
    const right = line.filter((w) => w.cx >= 0.55).sort((a, b) => a.cx - b.cx).map((w) => w.t).join(" ").replace(/[^\p{L}\p{N} '’.&-]/gu, "").trim();
    if (left) out.name = left.slice(0, 80);
    if (right) out.type = right.slice(0, 40);
  }
  return out;
};
KV.removeCardImage = async (url) => {
  const m = url && url.match(/\/cards\/([^/?]+)$/);
  if (m) { try { await sb.storage.from("cards").remove([m[1]]); } catch (e) {} }
};
