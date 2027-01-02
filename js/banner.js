// banner.js v1.9.9: pilih, geser, perbesar, lalu potong banner profil 3:1 (1500x500). Dipakai di Settings.
(function () {
  const box = document.getElementById("bn"); if (!box) return;
  const $ = (i) => document.getElementById(i), W = 1500, H = 500;
  const msg = (e) => /banner|schema cache|does not exist|function/i.test((e && e.message) || "") ? "Jalankan docs/supabase_v1.9.9_banner.sql di Supabase dulu." : KV.err(e);
  const show = (u) => { u = KV.safeUrl(u); box.style.backgroundImage = u ? "url('" + u + "')" : ""; box.classList.toggle("has", !!u); $("bn-del").hidden = !u; };
  document.addEventListener("kv-auth", async (e) => {
    const me = e.detail; if (!me.user) return;
    try { show(await KV.rpc("kv_profile_banner", { p_id: me.user.id })); } catch (x) { show(""); }
  });
  const save = async (url, done) => { const { error } = await KV.updateProfile({ banner_url: url }); if (error) throw error; show(url); KV.toast(done); };
  $("bn-btn").onclick = () => $("bn-file").click();
  $("bn-del").onclick = () => save(null, "Banner dihapus.").catch((x) => KV.toast(msg(x)));
  $("bn-file").onchange = () => {
    const f = $("bn-file").files[0]; $("bn-file").value = "";
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 8e6) return KV.toast("Pakai JPG, PNG, atau WebP maksimal 8 MB.");
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => crop(img, url); img.onerror = () => KV.toast("Gambar tidak bisa dibaca."); img.src = url;
  };
  function crop(img, url) {
    const d = document.createElement("dialog"); d.className = "bn-dlg"; d.setAttribute("aria-label", "Atur banner");
    d.innerHTML = '<h3>Atur banner</h3><canvas width="1500" height="500" aria-label="Geser untuk mengatur posisi"></canvas><label>Perbesar<input type="range" min="1" max="4" step="0.01" value="1"></label><small class="muted">Geser gambar untuk mengatur posisi. Ukuran hasil 1500 &times; 500.</small><div class="row"><button type="button" class="btn lime" data-ok>Simpan banner</button><button type="button" class="btn ghost" data-no>Batal</button></div>';
    document.body.appendChild(d); d.showModal();
    const cv = d.querySelector("canvas"), g = cv.getContext("2d"), z = d.querySelector("input"), base = Math.max(W / img.width, H / img.height);
    let x = 0.5, y = 0.5, last = null;
    const draw = () => { const k = base * z.value, w = img.width * k, h = img.height * k; g.drawImage(img, (W - w) * x, (H - h) * y, w, h); };
    const clamp = (v) => Math.min(1, Math.max(0, v));
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); last = e; };
    cv.onpointermove = (e) => {
      if (!last || !cv.hasPointerCapture(e.pointerId)) return;
      const r = W / cv.clientWidth, k = base * z.value, ex = img.width * k - W, ey = img.height * k - H;
      if (ex > 0) x = clamp(x - (e.clientX - last.clientX) * r / ex); if (ey > 0) y = clamp(y - (e.clientY - last.clientY) * r / ey);
      last = e; draw();
    };
    cv.onpointerup = cv.onpointercancel = () => (last = null);
    z.oninput = draw; draw();
    d.onclose = () => { URL.revokeObjectURL(url); d.remove(); };
    d.querySelector("[data-no]").onclick = () => d.close();
    d.querySelector("[data-ok]").onclick = (e) => {
      e.target.disabled = true;
      cv.toBlob(async (blob) => {
        try { await save(await KV.uploadBanner(blob), "Banner tersimpan."); d.close(); }
        catch (x) { KV.toast(msg(x)); e.target.disabled = false; }
      }, "image/jpeg", 0.88);
    };
  }
})();
