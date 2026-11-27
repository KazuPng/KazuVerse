// Auth + role. Cek role di UI hanya untuk tampilan; keamanan asli = RLS di database.
window.KV = window.KV || {};

KV.getUser = async () => (await sb.auth.getUser()).data.user;

KV.getProfile = async () => {
  const user = await KV.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).single();
  return data;
};

KV.signUp = (email, password) => sb.auth.signUp({ email, password });
KV.signIn = (email, password) => sb.auth.signInWithPassword({ email, password });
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
