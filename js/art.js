// Seni latar: splash cat, sparkle, squiggle. Dibuat dari kode (tanpa file gambar).
(function () {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function splat(n = 16, r = 90) {
    const P = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, k = i % 2 ? 0.55 + rnd() * 0.15 : 0.85 + rnd() * 0.5;
      P.push([150 + Math.cos(a) * r * k, 150 + Math.sin(a) * r * k]);
    }
    let d = `M${P[0]}`;
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      d += `C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2}`;
    }
    let drops = "";
    for (let i = 0; i < 6; i++) {
      const a = rnd() * 6.28, dist = r * (1.25 + rnd() * 0.45), rr = 5 + rnd() * 9;
      drops += `<circle cx="${150 + Math.cos(a) * dist}" cy="${150 + Math.sin(a) * dist}" r="${rr}"/>`;
    }
    return { d, drops };
  }
  const sparkle = "M0-22C3-8 8-3 22 0 8 3 3 8 0 22-3 8-8 3-22 0-8-3-3-8 0-22Z";
  function splatSvg(color, size, pos, delay) {
    const s = splat();
    return `<svg class="sp" viewBox="0 0 300 300" width="${size}" height="${size}" style="${pos};animation-delay:${delay}s">
      <g fill="#111" transform="translate(9 9)"><path d="${s.d}"/>${s.drops}</g>
      <g fill="${color}" stroke="#111" stroke-width="3"><path d="${s.d}"/>${s.drops}</g>
      <ellipse cx="120" cy="115" rx="26" ry="14" fill="#fff" opacity=".45" transform="rotate(-30 120 115)"/></svg>`;
  }
  const star = (c, size, pos, delay) =>
    `<svg class="sh" viewBox="-30 -30 60 60" width="${size}" height="${size}" style="${pos};animation-delay:${delay}s"><path d="${sparkle}" fill="${c}" stroke="#111" stroke-width="2.5" transform="translate(2.5 2.5)" fill-opacity="0" /><path d="${sparkle}" fill="${c}" stroke="#111" stroke-width="2.5"/></svg>`;
  const squig = (c, pos) =>
    `<svg class="sh" viewBox="0 0 160 40" width="150" style="${pos}"><path d="M4 22q10-20 20 0t20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#111" stroke-width="10" stroke-linecap="round" transform="translate(3 3)"/><path d="M4 22q10-20 20 0t20 0 20 0 20 0 20 0 20 0" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/></svg>`;
  const plus = (c, pos) =>
    `<svg class="sh" viewBox="0 0 40 40" width="38" style="${pos}"><path d="M20 4v32M4 20h32" stroke="#111" stroke-width="12" stroke-linecap="round" transform="translate(2 2)"/><path d="M20 4v32M4 20h32" stroke="${c}" stroke-width="8" stroke-linecap="round"/></svg>`;
  function mount() {
    const d = document.createElement("div");
    d.className = "bg-art";
    d.setAttribute("aria-hidden", "true");
    d.innerHTML =
      splatSvg("var(--pink)", 440, "top:-130px;right:-110px", 0) +
      splatSvg("var(--blue)", 380, "bottom:-110px;left:18%", -3) +
      splatSvg("var(--lime)", 230, "top:46%;right:5%", -5) +
      splatSvg("var(--accent)", 190, "top:12%;left:26%", -7) +
      splatSvg("var(--violet)", 170, "bottom:8%;right:30%", -2) +
      star("var(--accent)", 56, "top:30%;right:22%", -1) + star("var(--pink)", 40, "bottom:24%;left:30%", -4) +
      squig("var(--mint)", "top:62%;left:22%") + squig("var(--pink)", "top:8%;right:34%") +
      plus("var(--lime)", "top:20%;left:12%") + plus("var(--blue)", "bottom:12%;right:14%");
    document.body.prepend(d);
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mount) : mount();
})();
