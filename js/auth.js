// Auth + role. Cek role di UI hanya untuk tampilan; keamanan asli = RLS di database.
window.KV = window.KV || {};

// v1.9.7: baca sesi lokal (tanpa permintaan jaringan tiap halaman). Keamanan asli tetap RLS di database.
KV.getUser = async () => { try { const { data } = await sb.auth.getSession(); return (data.session && data.session.user) || null; } catch (e) { return null; } };

KV.getProfile = async () => {
  const user = await KV.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data;
};

KV.signUp = (email, password) => sb.auth.signUp({ email, password });
KV.signIn = (email, password) => sb.auth.signInWithPassword({ email, password });
KV.signInGoogle = () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/", queryParams: { prompt: "select_account" } } });
// v1.9.2: scope "local" = keluar hanya di perangkat ini. Default Supabase ("global") mencabut sesi di SEMUA perangkat,
// itu penyebab login HP ikut terlempar saat akun diganti/keluar di web lain.
KV.signOut = async () => { try { await sb.auth.signOut({ scope: "local" }); } catch (e) {} location.href = "login"; };
// v1.9.2: tab lain di browser yang sama berganti akun/keluar -> halaman ini ikut dimuat ulang, tidak lagi menampilkan akun lama.
(() => {
  if (!window.sb || KV.__authWatch) return; KV.__authWatch = 1;
  let uid; // undefined = belum diketahui
  sb.auth.onAuthStateChange((ev, session) => {
    const id = session && session.user ? session.user.id : null;
    if (uid === undefined) { uid = id; return; }
    if (ev === "TOKEN_REFRESHED" || ev === "USER_UPDATED") return;
    if (id !== uid) { uid = id; if (!/\/login$/.test(location.pathname)) location.reload(); }
  });
})();
KV.resetPassword = (email) =>
  sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/settings" });

// Pakai di halaman yang butuh login / admin.
KV.requireLogin = async () => {
  const user = await KV.getUser();
  if (!user) { location.href = "login"; return null; }
  return user;
};
// v0.7: admin hanya akun pemilik (role admin DAN email cocok). Keamanan asli tetap di RLS (is_admin()).
KV.OWNER_EMAIL = "juliandoniel777@gmail.com";
KV.isOwner = (user, profile) => !!(user && profile && profile.role === "admin" && String(user.email || "").toLowerCase() === KV.OWNER_EMAIL);
// v1.4: tier akun. Member (login biasa), Premium (sudah beli Pack Kazu), Legend (hak akses admin). Kolom profiles.tier hanya bisa diubah admin/server.
KV.TIERS = { member: "Member", premium: "Premium", legend: "Legend" };
KV.tierOf = (p) => {
  if (!p) return "member";
  const t = String(p.tier || "").toLowerCase();
  if (p.role === "admin") return "legend";
  // v1.7: tier berjangka. tier_until (diatur admin) habis = otomatis Member. Tanpa tier_until = tidak berakhir (data lama).
  const until = p.tier_until || (t === "premium" || t === "vip" ? p.vip_until : null);
  if (t === "legend" || t === "premium" || t === "vip") return until && new Date(until) < new Date() ? "member" : t === "legend" ? "legend" : "premium";
  return "member";
};
// v1.7: catat pemakaian fitur (server membatasi laju). Diam bila belum login atau SQL v1.7 belum dijalankan.
KV.track = (f) => { try { if (window.sb && /^[a-z0-9_.-]{1,40}$/.test(f)) sb.rpc("kv_track", { p_feature: f }).then(() => {}, () => {}); } catch (e) {} };
// v1.9.5: Legend/Premium memakai tekstur kristal/emas acak: tiap tag mendapat offset dan fase animasi sendiri (CSS --ox, --oy, --dl).
KV.tierTag = (p, cls) => { const k = KV.tierOf(p), r = (n) => Math.floor(Math.random() * n), st = k === "legend" || k === "premium" ? ` style="--ox:${r(256)}px;--oy:${r(256)}px;--dl:-${(Math.random() * 20).toFixed(1)}s"` : ""; return `<span class="tier t-${k}${cls ? " " + cls : ""}"${st}><i>${KV.TIERS[k]}</i></span>`; };
KV.requireAdmin = async () => {
  const user = await KV.getUser();
  const p = user ? await KV.getProfile() : null;
  if (!KV.isOwner(user, p)) { location.replace("/"); return null; }
  return p;
};

// v1.6: pelindung XSS untuk semua data yang berasal dari pengguna lain.
KV.esc = (t) => String(t == null ? "" : t).replace(/[&<>"'`]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]));
// URL gambar hanya boleh https dari bucket avatars/cards proyek ini; selain itu dibuang. Aman ditaruh di atribut dan url('...').
KV.safeUrl = (u) => {
  if (typeof u !== "string" || u.length > 600) return "";
  let x; try { x = new URL(u); } catch (e) { return ""; }
  if (x.protocol !== "https:" || x.hostname !== new URL(SUPABASE_URL).hostname || !/^\/storage\/v1\/object\/public\/(avatars|cards|gallery)\//.test(x.pathname)) return "";
  return x.href.replace(/['"()\\<>\s]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
};
// RPC dengan pesan galat ramah. Mengembalikan data, atau melempar Error berpesan Indonesia.
KV.rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args || {}); if (error) throw new Error(KV.err(error)); return data; };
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
  const ok = ["nickname", "bio", "pronoun", "avatar_url", "banner_url", "card_style", "theme", "show_online", "show_binder"];
  const row = {};
  ok.forEach((k) => { if (k in patch) row[k] = patch[k]; });
  // v1.9.4: UPDATE biasa dulu (upsert dengan kolom sebagian gagal di kolom wajib isi saat toggle privasi). Upsert hanya bila baris profil belum ada.
  const r = await sb.from("profiles").update(row).eq("id", user.id).select().maybeSingle();
  if (r.error || r.data) return r;
  return sb.from("profiles").upsert({ id: user.id, ...row }).select().maybeSingle();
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
  if (/admin_grant_tier|admin_users|admin_stats|admin_user_detail/i.test(m) && /(function|schema cache|does not exist)/i.test(m)) return "Fitur v1.7 belum aktif. Jalankan docs/supabase_v1.7.sql di Supabase.";
  if (/until_invalid/i.test(m)) return "Tanggal berakhir tidak valid (harus di masa depan, maks 5 tahun).";
  if (/admin_account/i.test(m)) return "Akun admin selalu Legend, tidak perlu diatur.";
  if (/user_not_found/i.test(m)) return "Pengguna tidak ditemukan.";
  if (/rate_limited/i.test(m)) return "Terlalu sering. Tunggu sebentar lalu coba lagi.";
  if (/not_authenticated/i.test(m)) return "Masuk dulu untuk memakai fitur ini.";
  if (/kv_search_users|kv_profile_card|kv_user_binder|kv_online_list|kv_heartbeat|show_online|show_binder/i.test(m) && /(function|schema cache|does not exist|column)/i.test(m)) return "Fitur v1.6 belum aktif. Jalankan docs/supabase_v1.6.sql di Supabase.";
  if (/profiles_(nick|bio|pron|avatar)_chk/i.test(m)) return "Isi profil tidak valid (panjang berlebih atau memuat karakter < >).";
  if (/null value in column|violates (not-null|check|foreign)/i.test(m)) return "Gagal menyimpan profil: " + m;
  if (/schema cache|relation .*profiles|does not exist/i.test(m)) return "Database profil belum disiapkan. Jalankan SQL v0.4 di Supabase.";
  if (/permission denied/i.test(m)) return "Izin database kurang. Jalankan SQL v0.5 di Supabase.";
  if (/duplicate key|cards_set_number_uq/i.test(m)) return "Nomor kartu sudah dipakai di set ini.";
  if (/provider is not enabled|unsupported provider/i.test(m)) return "Login Google belum aktif di Supabase (Authentication → Providers → Google).";
  if (/could not find the function|function .* does not exist/i.test(m)) return "Fungsi koin belum ada. Jalankan docs/supabase_v0.7.sql di Supabase.";
  if (/packs_mechanic|mechanic.*(check|constraint)|invalid input value for enum/i.test(m)) return "Mekanik Campuran butuh SQL v0.7. Jalankan docs/supabase_v0.7.sql di Supabase.";
  if (/back_url/i.test(m)) return "Kolom desain belakang kartu belum ada. Jalankan docs/supabase_v1.0.sql di Supabase.";
  if (/wrapper_url/i.test(m)) return "Kolom desain pack belum ada. Jalankan docs/supabase_v0.8.sql di Supabase.";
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
  // rasio kartu 1050x1610: isi penuh (cover) di tengah, kelebihan dipotong, tanpa distorsi dan tanpa ruang kosong
  const R = 1050 / 1610, r = crop.w / crop.h;
  let sx0 = 0, sy0 = 0, sw = ocr.width, sh = ocr.height;
  if (Math.abs(r - R) / R >= 0.03) { if (r > R) { sw = ocr.height * R; sx0 = (ocr.width - sw) / 2; } else { sh = ocr.width / R; sy0 = (ocr.height - sh) / 2; } }
  const oh = Math.min(1610, Math.round(sh)), ow = Math.round(oh * R);
  const out = kvCanvas(ow, oh); out.getContext("2d").drawImage(ocr, sx0, sy0, sw, sh, 0, 0, ow, oh);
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

// ---- v0.8: baca label slab kartu (OCR di browser, Tesseract.js) ----
// Label kartu dipotong, dibinerkan (Otsu) lalu dibaca per kolom: kiri = nama, kanan = tipe / nomor / rarity.
KV.loadTesseract = () => window.Tesseract ? Promise.resolve(window.Tesseract) : (KV._tp = KV._tp || new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  s.onload = () => ok(window.Tesseract); s.onerror = () => { KV._tp = null; no(new Error("Pustaka OCR gagal dimuat. Cek koneksi.")); }; document.head.appendChild(s);
}));
// Format deskripsi dari teks kanan atas kartu. Ubah di sini bila mau format lain.
KV.descFromType = (t) => "Card Type: " + t;
// Potong area (pecahan 0..1), komposit ke putih, ubah ke hitam-putih dengan ambang Otsu, perbesar 3x.
KV.ocrRegion = (src, x0, y0, x1, y1) => {
  const sx = Math.round(x0 * src.width), sy = Math.round(y0 * src.height), sw = Math.max(8, Math.round((x1 - x0) * src.width)), sh = Math.max(8, Math.round((y1 - y0) * src.height));
  const k = Math.min(3, 1500 / sw), c = kvCanvas(sw * k, sh * k), g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Array(256).fill(0);
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0; d[i] = l; hist[l]++; }
  let tot = c.width * c.height, sum = 0, sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = t; } }
  for (let i = 0; i < d.length; i += 4) { const v = d[i] > th ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
};
KV.RARITY_NAMES = [["ultra rare", "UR"], ["super rare", "SR"], ["uncommon", "U"], ["common", "C"], ["legendary", "LGND"], ["mythical", "MYTH"], ["mythic", "MYTH"], ["rare", "R"]];
KV.parseCardLabel = (leftTxt, rightTxt) => {
  const clean = (t) => (t || "").split(/\n+/).map((x) => x.replace(/[^\p{L}\p{N} '’.&\/|-]/gu, " ").replace(/\s+/g, " ").trim()).filter((x) => x.replace(/[^\p{L}\p{N}]/gu, "").length >= 2);
  const L = clean(leftTxt), R = clean(rightTxt), all = L.concat(R), out = {};
  const num = (t) => t.match(/(\d{1,4})\s*[\/|]\s*(\d{1,4})/);
  const isRar = (t) => KV.RARITY_NAMES.some(([n]) => t.toLowerCase().includes(n)) || /^(rarity|ur|sr|lgnd|myth)$/i.test(t);
  for (const t of all) { const m = num(t); if (m) { out.number = +m[1]; out.total = +m[2]; break; } }
  const joined = all.join(" ").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ");
  const hit = KV.RARITY_NAMES.find(([n]) => joined.includes(n)); if (hit) out.rarity = hit[1];
  const letters = (t) => (t.match(/\p{L}/gu) || []).length / Math.max(1, t.replace(/\s/g, "").length);
  const ok = (t) => !num(t) && !isRar(t) && letters(t) > 0.7 && t.replace(/[^\p{L}]/gu, "").length >= 3;
  const tc = (t) => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s'’.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t);
  const nm = L.find(ok); if (nm) out.name = tc(nm).slice(0, 80);
  const al = L.filter(ok).filter((t) => t !== nm)[0]; if (al) out.alias = tc(al).slice(0, 60);
  const ty = R.find(ok); if (ty) out.type = tc(ty).slice(0, 40);
  return out;
};
KV.readCardMeta = async (canvas) => {
  const T = await KV.loadTesseract();
  const worker = await T.createWorker("eng", 1, { langPath: "https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int" });
  const read = async (box) => { const { data } = await worker.recognize(KV.ocrRegion(canvas, ...box)); return data.text || ""; };
  try {
    await worker.setParameters({ tessedit_pageseg_mode: "6" });
    // Label slab ada di bagian atas kartu; kolom kiri (nama) dan kanan (tipe, nomor, rarity).
    let out = KV.parseCardLabel(await read([0.12, 0.07, 0.52, 0.23]), await read([0.48, 0.07, 0.88, 0.23]));
    if (!out.name || !out.number || !out.rarity) {
      // cadangan: band atas lebih lebar, sisi kiri/kanan dibaca terpisah
      const o2 = KV.parseCardLabel(await read([0.05, 0.03, 0.55, 0.32]), await read([0.45, 0.03, 0.95, 0.32]));
      out = Object.assign({}, o2, out.name ? { name: out.name } : {}, out.number ? { number: out.number, total: out.total } : {}, out.rarity ? { rarity: out.rarity } : {}, out.type ? { type: out.type } : {});
    }
    return out;
  } finally { await worker.terminate(); }
};

// ---- v0.8: gambar bungkus pack (tanpa paksa 3:4, transparansi dipertahankan) ----
KV.preparePackImage = async (file) => {
  if (file.size > 25e6) throw new Error("Pilih gambar maksimal 25 MB.");
  const img = await KV.loadImage(file), iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, 1000 / Math.max(iw, ih));
  const c = kvCanvas(iw * k, ih * k), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  let out = c; if (x1 >= x0 && (x0 > 1 || y0 > 1 || x1 < c.width - 2 || y1 < c.height - 2)) { out = kvCanvas(x1 - x0 + 1, y1 - y0 + 1); out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height); }
  let blob = await kvToBlob(out, "image/webp", 0.9); if (!blob || blob.type !== "image/webp") blob = await kvToBlob(out, "image/png");
  return { blob, w: out.width, h: out.height };
};
KV.removeCardImage = async (url) => {
  const m = url && url.match(/\/cards\/([^/?]+)$/);
  if (m) { try { await sb.storage.from("cards").remove([m[1]]); } catch (e) {} }
};

// v1.9.1: waktu langganan (tanggal + jam, zona waktu perangkat). fdt(v, true) = ringkas.
// v1.9.3: langganan Permanen = tier_until diisi tanggal sentinel (tahun 2999). Admin tetap bisa menghentikan lewat Cabut tier.
KV.PERM_ISO = "2999-12-31T23:59:00.000Z";
KV.isPerm = (v) => { if (!v) return false; const d = new Date(v); return !isNaN(d) && d.getUTCFullYear() >= 2999; };
KV.fdt = (v, short) => {
  if (KV.isPerm(v)) return "Permanen";
  const d = new Date(v); if (isNaN(d)) return "-";
  let tz = ""; try { tz = new Intl.DateTimeFormat("id-ID", { timeZoneName: "short" }).formatToParts(d).find((x) => x.type === "timeZoneName").value; } catch (e) {}
  const p2 = (x) => String(x).padStart(2, "0"), dt = d.toLocaleDateString("id-ID", { day: "numeric", month: short ? "short" : "long", year: "numeric" }), hm = p2(d.getHours()) + ":" + p2(d.getMinutes());
  return short ? dt + " " + hm : dt + " pukul " + hm + (tz ? " " + tz : "");
};
KV.leftText = (iso) => {
  if (KV.isPerm(iso)) return "Permanen · tanpa batas waktu";
  const ms = new Date(iso) - Date.now(); if (isNaN(ms) || ms <= 0) return "Berakhir";
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  return "Berakhir " + KV.fdt(iso) + " · sisa " + (d ? d + " hari " + h + " jam" : h ? h + " jam " + m + " mnt" : Math.max(1, m) + " mnt");
};
KV.tierLeft = (p) => {
  if (!p || p.role === "admin" || !p.tier_until || KV.tierOf(p) === "member") return "";
  if (KV.isPerm(p.tier_until)) return `<small class="muted tier-left">Permanen · tanpa batas waktu</small>`;
  const ms = new Date(p.tier_until) - Date.now(); if (!(ms > 0)) return "";
  return `<small class="muted tier-left${ms < 3 * 864e5 ? " warn" : ""}" data-until="${KV.esc(new Date(p.tier_until).toISOString())}">${KV.esc(KV.leftText(p.tier_until))}</small>`;
};
setInterval(() => document.querySelectorAll("[data-until]").forEach((e) => { const u = e.dataset.until; e.textContent = KV.leftText(u); e.classList.toggle("warn", new Date(u) - Date.now() < 3 * 864e5); }), 30000);
  // banner sudah dipotong 1500x500 di banner.js, tinggal diunggah ke folder milik sendiri
  KV.uploadBanner = async (blob) => {
    const user = await KV.getUser(); if (!user) throw new Error("Masuk dulu.");
    const path = user.id + "/banner.jpg";
    const { error } = await sb.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
    if (error) throw error;
    return sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
  };
