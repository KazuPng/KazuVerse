// colorpicker.js v1.9.9: roda warna HSV, kecerahan, hex, RGB, preset, dan pipet. Dipakai ID Card dan Tools Menu.
(function () {
  window.KV = window.KV || {};
  if (KV.colorPicker) return;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (c) => "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("");
  const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
  const toHsv = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const v = Math.max(r, g, b), d = v - Math.min(r, g, b), h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, v ? d / v : 0, v]; };
  const toRgb = (h, s, v) => [5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); });
  const PRESET = ["#ffffff", "#141414", "#ff8fb1", "#ff4d6d", "#ff9f1c", "#ffd93d", "#9cff00", "#7ce8b5", "#4de3ff", "#7ac7ff", "#b79cff", "#1b2a6b"];
  KV.isHex = isHex;
  KV.colorPicker = (host, start, change) => {
    host.innerHTML = '<div class="cp"><div class="cp-wheel"><canvas width="200" height="200" aria-label="Roda warna"></canvas><span class="cp-dot"></span></div><div class="cp-side"><label>Kecerahan<input type="range" class="cp-v" min="0" max="100"></label><label>Kode hex<span class="cp-code"><span class="cp-prev"></span><input class="cp-hex" maxlength="7" spellcheck="false" autocapitalize="off">' +
      (window.EyeDropper ? '<button type="button" class="btn sm cp-eye">Pipet</button>' : "") + '</span></label><div class="cp-rgb"><label>R<input type="number" min="0" max="255"></label><label>G<input type="number" min="0" max="255"></label><label>B<input type="number" min="0" max="255"></label></div></div><div class="cp-pre">' +
      PRESET.map((c) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Warna ${c}"></button>`).join("") + "</div></div>";
    const q = (s) => host.querySelector(s), cv = q("canvas"), dot = q(".cp-dot"), val = q(".cp-v"), txt = q(".cp-hex"), prev = q(".cp-prev"), nums = [...host.querySelectorAll(".cp-rgb input")];
    const g = cv.getContext("2d"), N = cv.width, R = N / 2;
    let [h, s, v] = toHsv(rgb(isHex(start) ? start : "#7ac7ff"));
    const wheel = () => {
      const img = g.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x - R + 0.5, dy = y - R + 0.5, d = Math.hypot(dx, dy); if (d > R) continue;
        const c = toRgb((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, d / R, v);
        img.data.set([c[0], c[1], c[2], Math.min(1, R - d) * 255], (y * N + x) * 4);
      }
      g.putImageData(img, 0, 0);
    };
    const show = (skip) => {
      const c = toRgb(h, s, v), x = hex(c), a = h * Math.PI / 180;
      dot.style.left = 50 + Math.cos(a) * s * 50 + "%"; dot.style.top = 50 + Math.sin(a) * s * 50 + "%"; dot.style.background = prev.style.background = x;
      val.value = Math.round(v * 100); val.style.setProperty("--full", hex(toRgb(h, s, 1)));
      if (skip !== "hex") txt.value = x.toUpperCase(); if (skip !== "rgb") nums.forEach((n, i) => (n.value = c[i]));
    };
    const commit = (skip) => { show(skip); change(hex(toRgb(h, s, v))); };
    const use = (x, skip) => { [h, s, v] = toHsv(rgb(x)); wheel(); commit(skip); };
    const at = (e) => { const r = cv.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1; h = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; s = Math.min(1, Math.hypot(dx, dy)); commit(); };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); at(e); };
    cv.onpointermove = (e) => { if (cv.hasPointerCapture(e.pointerId)) at(e); };
    val.oninput = () => { v = val.value / 100; wheel(); commit(); };
    txt.oninput = () => { let t = txt.value.trim(); if (t[0] !== "#") t = "#" + t; if (isHex(t)) use(t, "hex"); };
    nums.forEach((n) => (n.oninput = () => use(hex(nums.map((m) => Math.min(255, Math.max(0, Math.round(+m.value || 0))))), "rgb")));
    q(".cp-pre").onclick = (e) => { const b = e.target.closest("[data-c]"); if (b) use(b.dataset.c); };
    const eye = q(".cp-eye"); if (eye) eye.onclick = () => new EyeDropper().open().then((r) => use(r.sRGBHex)).catch(() => {});
    wheel(); show();
  };
})();
