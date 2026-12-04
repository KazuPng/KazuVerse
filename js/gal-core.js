// v1.9.3: Gallery inti bersama (dipakai halaman Gallery publik dan Admin Dashboard > Gallery).
// Gambar digambar lewat <canvas> (tanpa <img>): klik kanan, seret, dan tekan-lama diblokir; lightbox publik memakai watermark.
// Catatan jujur: browser tidak bisa mencegah tangkapan layar/DevTools sepenuhnya; ini menghalangi simpan biasa dan hanya versi tampilan (maks 1800px) yang tersimpan.
(function () {
  const BUCKET = "gallery", G = (window.KVGal = {});
  G.BUCKET = BUCKET;
  G.pub = (p) => sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl;
  G.fmtB = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.round((n || 0) / 1e3) + " KB");
  G.fmtN = (n) => { n = n | 0; return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + " jt" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + " rb" : String(n); };
  G.tagsOf = (s) => [...new Set(String(s || "").split(",").map((x) => x.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 20);
  G.COLORS = ["var(--pink)", "var(--blue)", "var(--mint)", "var(--violet)", "var(--lime)", "var(--accent)"];
  G.colorOf = (t) => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return G.COLORS[h % G.COLORS.length]; };
  G.sqlHint = (error, file, what) => (/relation|schema cache|does not exist|could not find|column/i.test((error && error.message) || "") ? "Jalankan docs/" + file + " di Supabase SQL Editor" + (what ? " (" + what + ")" : "") + "." : KV.err(error));

  const cache = new Map();
  G.forget = (path) => cache.delete(path);
  async function bmp(path) {
    if (!cache.has(path)) cache.set(path, fetch(G.pub(path)).then((r) => { if (!r.ok) throw new Error("x"); return r.blob(); }).then((b) => createImageBitmap(b)));
    return cache.get(path);
  }
  G.paint = async (cv, path, wm) => {
    try {
      const b = await bmp(path); cv.width = b.width; cv.height = b.height; const x = cv.getContext("2d"); x.drawImage(b, 0, 0);
      if (wm) {
        x.save(); x.globalAlpha = 0.1; x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 2; const f = Math.max(18, b.width / 18); x.font = "800 " + f + "px sans-serif"; x.rotate(-Math.PI / 7);
        for (let yy = -b.width; yy < b.height * 1.5; yy += f * 3.2) for (let xx = -b.width; xx < b.width * 1.5; xx += f * 7) { x.strokeText("KazuVerse", xx, yy); x.fillText("KazuVerse", xx, yy); }
        x.restore();
      }
      cv.classList.add("ready");
    } catch (e) { cv.width = 4; cv.height = 3; cache.delete(path); }
  };
  const lazy = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; lazy.unobserve(e.target); G.paint(e.target, e.target.dataset.p); }), { rootMargin: "300px" });
  G.watch = (root) => root.querySelectorAll("canvas[data-p]").forEach((c) => lazy.observe(c));
  G.shield = (el) => { ["contextmenu", "dragstart", "copy"].forEach((ev) => el.addEventListener(ev, (e) => e.preventDefault())); };
  G.canvas = (i) => `<span class="gl-img"><canvas data-p="${KV.esc(i.thumb_path)}" width="${i.width || 4}" height="${i.height || 3}" role="img" aria-label="${KV.esc(i.alt || i.title)}"></canvas></span>`;
})();
