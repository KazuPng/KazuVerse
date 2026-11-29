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
KV.signInGoogle = () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/index.html" } });
KV.signOut = async () => { await sb.auth.signOut(); location.href = "login.html"; };
KV.resetPassword = (email) =>
  sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/settings.html" });

// Pakai di halaman yang butuh login / admin.
KV.requireLogin = async () => {
  const user = await KV.getUser();
  if (!user) { location.href = "login.html"; return null; }
  return user;
};
KV.requireAdmin = async () => {
  const p = await KV.getProfile();
  if (!p || p.role !== "admin") { location.href = "index.html"; return null; }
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
  if (/bucket not found/i.test(m)) return "Bucket foto belum dibuat. Jalankan SQL v0.4 di Supabase.";
  if (/row-level security|violates/i.test(m)) return "Akses ditolak. Cek kebijakan (RLS) di Supabase.";
  return m || "Terjadi kesalahan.";
};

// ---- v0.6: admin ----
KV.audit = async (action, target) => { try { await sb.from("audit_log").insert({ action, target: String(target || "").slice(0, 120) }); } catch (e) {} };
// Kompres gambar kartu di browser (maks 1000px, WebP bila didukung) lalu unggah ke bucket "cards".
KV.uploadCardImage = async (file) => {
  if (!file.type.startsWith("image/") || file.size > 15e6) throw new Error("Pilih gambar maksimal 15 MB.");
  const bmp = await createImageBitmap(file), r = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * r), height: Math.round(bmp.height * r) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((res) => c.toBlob(res, "image/webp", 0.88));
  const ext = blob.type === "image/webp" ? "webp" : "png";
  const out = blob.type === "image/webp" ? blob : await new Promise((res) => c.toBlob(res, "image/png"));
  const path = crypto.randomUUID() + "." + ext;
  const { error } = await sb.storage.from("cards").upload(path, out, { contentType: out.type, cacheControl: "31536000" });
  if (error) throw error;
  return sb.storage.from("cards").getPublicUrl(path).data.publicUrl;
};
KV.removeCardImage = async (url) => {
  const m = url && url.match(/\/cards\/([^/?]+)$/);
  if (m) { try { await sb.storage.from("cards").remove([m[1]]); } catch (e) {} }
};
