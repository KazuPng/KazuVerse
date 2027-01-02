// cardstyle.js v1.9.9: pemilik menghias ID Card (latar, bingkai foto, tekstur). Data dibersihkan sebelum dipakai.
(function () {
  if (window.KVStyle) return;
  const TEX = [["", "Polos"], ["dots", "Titik"], ["stripes", "Garis"], ["grid", "Kotak"], ["zig", "Zigzag"], ["rings", "Riak"], ["stars", "Bintang"], ["paper", "Kertas"], ["holo", "Holo"]];
  const THEME = [["Bawaan", {}], ["Malam", { bg: "#171a2e", f1: "#7ac7ff", f2: "#b79cff", grad: 1 }], ["Sakura", { bg: "#ffe3ec", f1: "#ff4d6d", f2: "#ffb3c6", grad: 1, tex: "dots" }], ["Neon", { bg: "#101010", f1: "#9cff00", f2: "#4de3ff", grad: 1, tex: "grid", spin: 1 }], ["Senja", { bg: "#fff0d6", f1: "#ff9f1c", f2: "#ff4d6d", grad: 1, tex: "stripes" }], ["Laut", { bg: "#dff6ff", f1: "#1b6ca8", f2: "#7ce8b5", grad: 1, tex: "rings" }], ["Galaksi", { bg: "#1d1040", f1: "#ff8fb1", f2: "#4de3ff", grad: 1, tex: "stars", spin: 1 }], ["Holo", { bg: "#f4efff", f1: "#b79cff", f2: "#4de3ff", grad: 1, tex: "holo", spin: 1 }]];
  const hx = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "");
  const RANK = { member: 0, premium: 1, legend: 2 }, NEED = { "": 0, color: 1, gold: 1, crystal: 2 };
  const fxOk = (v, list) => (list.includes(v) ? v : "");
  // efek berbayar hanya tampil selama tier pemiliknya masih mencukupi
  const allow = (v, tier) => (v && NEED[v] <= (RANK[tier] || 0) ? v : "");
  const clean = (s) => { s = s || {}; return { a1: hx(s.a1), a2: hx(s.a2), agrad: s.agrad ? 1 : 0, nm: hx(s.nm), fx: fxOk(s.fx, ["gold", "crystal"]), nfx: fxOk(s.nfx, ["color", "gold", "crystal"]), bg: hx(s.bg), f1: hx(s.f1), f2: hx(s.f2), grad: s.grad ? 1 : 0, spin: s.spin ? 1 : 0, angle: Math.min(360, Math.max(0, Math.round(+s.angle || 135))), tex: TEX.some((t) => t[0] === s.tex) ? s.tex || "" : "" }; };
  const lum = (h) => [1, 3, 5].reduce((a, i, n) => a + (parseInt(h.slice(i, i + 2), 16) / 255) * [0.299, 0.587, 0.114][n], 0);
  function apply(card, raw, tier) {
    if (!card) return;
    const s = clean(raw), set = (k, v) => (v ? card.style.setProperty(k, v) : card.style.removeProperty(k));
    const dark = s.bg && lum(s.bg) < 0.5;
    set("--surface", s.bg); set("--bg", s.bg && `color-mix(in srgb,${s.bg} 88%,${dark ? "#fff" : "#000"})`);
    set("--ink", s.bg && (dark ? "#f6f6f8" : "#141414")); set("--muted", s.bg && (dark ? "#c3c4d0" : "#55555f")); set("--line", s.bg && (dark ? "#f6f6f8" : "#141414"));
    card.style.color = s.bg ? "var(--ink)" : "";
    set("--tint", s.f1);
    const ring = card.querySelector(".idc-ring");
    if (ring) {
      const a = s.f1 || "var(--surface)", b = s.grad ? s.f2 || a : a;
      ring.style.background = s.f1 ? (s.spin ? `conic-gradient(from var(--kva,0deg),${a},${b},${a})` : `linear-gradient(${s.angle}deg,${a},${b})`) : "";
      ring.classList.toggle("spin", !!(s.spin && s.f1));
    }
    card.dataset.tex = s.tex;
    const fx = allow(s.fx, tier), nfx = allow(s.nfx, tier);
    const b1 = s.a1 || s.f1 || "#b79cff", band = s.a1 ? `linear-gradient(100deg,${s.a1},${s.agrad ? s.a2 || s.a1 : s.a1})` : "";
    set("--band", band); set("--bandink", s.a1 && (lum(b1) < 0.5 ? "#f6f6f8" : "#141414"));
    card.classList.toggle("band", !!band); card.dataset.fx = fx; card.dataset.nfx = nfx;
    set("--nm", nfx === "color" ? s.nm || "" : "");
  }
  const msg = (e) => /card_style|schema cache|does not exist|function/i.test((e && e.message) || "") ? "Jalankan docs/supabase_v1.9.9_idcard.sql di Supabase dulu." : KV.err(e);
  function edit(card, current, tier, done) {
    let s = clean(current), part = "bg";
    const rank = RANK[tier] || 0, lock = (n) => (n > rank ? ` disabled data-lock="${n}"` : ""), badge = (n) => (n > rank ? `<em>🔒 ${n === 2 ? "Legend" : "Premium"}</em>` : "");
    const d = document.createElement("dialog"); d.className = "cs-dlg"; d.setAttribute("aria-label", "Hias ID Card");
    const av = card.querySelector(".idc-ring .avatar"), nm = card.querySelector(".idc-who h3"), cover = card.querySelector(".idc-cover");
    d.innerHTML = '<div class="cs-head"><h3>Hias ID Card</h3><button type="button" class="ibtn" data-x aria-label="Tutup"><span class="xx"></span></button></div>' +
      '<article class="idc cs-prev t-' + (RANK[tier] !== undefined ? tier : "member") + '"><div class="tkt-edge top"></div><section class="tkt tkt-a"><div class="idc-cover"></div><div class="idc-main"><span class="idc-ring"></span><b class="cs-name"></b></div></section><div class="tkt tkt-b idc-meta"><div><span class="eyebrow">Nomor ID</span><b class="mono">KV-PREVIEW</b></div></div><div class="tkt-edge bottom"></div></article>' +
      '<div class="cs-tabs" role="tablist"><button type="button" data-t="theme" class="on">Tema</button><button type="button" data-t="color">Warna</button><button type="button" data-t="tex">Tekstur</button><button type="button" data-t="name">Nama</button><button type="button" data-t="vip">Spesial</button></div>' +
      `<div class="cs-pane" data-p="theme"><div class="cs-chips">${THEME.map(([n, t], i) => `<button type="button" data-th="${i}"><i style="background:linear-gradient(135deg,${t.f1 || "#7ac7ff"},${t.bg || "#fff"} 70%)"></i>${n}</button>`).join("")}</div></div>` +
      '<div class="cs-pane" data-p="color" hidden><div class="cs-parts"><button type="button" data-c="bg" class="on">Latar</button><button type="button" data-c="f1">Bingkai 1</button><button type="button" data-c="f2">Bingkai 2</button><button type="button" data-c="a1">Aksen 1</button><button type="button" data-c="a2">Aksen 2</button></div><small class="muted">Aksen mewarnai tepi atas, tepi bawah, dan pita tengah tiket.</small><label class="cs-row"><input type="checkbox" data-k="agrad"> Aksen gradasi</label><div id="cs-pick"></div><label class="cs-row"><input type="checkbox" data-k="grad"> Bingkai gradasi</label><label class="cs-row"><input type="checkbox" data-k="spin"> Bingkai berputar</label><label class="cs-row">Arah gradasi<input type="range" data-k="angle" min="0" max="360"></label></div>' +
      `<div class="cs-pane" data-p="tex" hidden><div class="cs-chips">${TEX.map(([v, n]) => `<button type="button" data-tx="${v}"><i class="tkt" data-sw="${v}"></i>${n}</button>`).join("")}</div></div>` +
      `<div class="cs-pane" data-p="name" hidden><div class="cs-chips">${[["", "Biasa", 0], ["color", "Warna sendiri", 1], ["gold", "Gold Metallic", 1], ["crystal", "Crystal Holo", 2]].map(([v, n, r]) => `<button type="button" data-nfx="${v}"${lock(r)}><b class="cs-aa" data-a="${v}">Aa</b>${n}${badge(r)}</button>`).join("")}</div><div id="cs-npick"></div>${rank ? "" : '<small class="muted">Warna nama khusus pelanggan Premium dan Legend.</small>'}</div>` +
      `<div class="cs-pane" data-p="vip" hidden><div class="cs-chips">${[["", "Tanpa efek", 0], ["gold", "Gold Metallic", 1], ["crystal", "Crystal Iridescent", 2]].map(([v, n, r]) => `<button type="button" data-fx="${v}"${lock(r)}><i data-a="${v}"></i>${n}${badge(r)}</button>`).join("")}</div><small class="muted">Tepi, pita, bingkai, dan tekstur berkilau. Aktif selama langganan berlaku.</small></div>` +
      '<div class="cs-foot"><button type="button" class="btn lime" data-ok>Simpan</button><button type="button" class="btn ghost" data-reset>Bawaan</button></div>';
    document.body.appendChild(d);
    const p = d.querySelector(".cs-prev");
    if (av) p.querySelector(".idc-ring").appendChild(av.cloneNode(true));
    p.querySelector(".cs-name").textContent = nm ? nm.textContent : "Kamu";
    if (cover) p.querySelector(".idc-cover").style.backgroundImage = cover.style.backgroundImage;
    const paint = () => {
      apply(p, s, tier);
      d.querySelectorAll("[data-fx]:not(article)").forEach((b) => b.matches("button") && b.classList.toggle("on", b.dataset.fx === s.fx));
      d.querySelectorAll("button[data-nfx]").forEach((b) => b.classList.toggle("on", b.dataset.nfx === s.nfx));
      d.querySelectorAll("[data-tx]").forEach((b) => b.classList.toggle("on", b.dataset.tx === s.tex));
      d.querySelectorAll("[data-k]").forEach((x) => (x.type === "checkbox" ? (x.checked = !!s[x.dataset.k]) : (x.value = s.angle)));
    };
    const pick = () => KV.colorPicker(d.querySelector("#cs-pick"), s[part] || { bg: "#ffffff", f1: "#b79cff", f2: "#4de3ff", a1: "#ff8fb1", a2: "#ffd93d" }[part], (c) => { s[part] = c; if (part === "f2") s.grad = 1; if (part === "a2") s.agrad = 1; paint(); });
    const npick = () => { const h = d.querySelector("#cs-npick"); if (s.nfx === "color" && rank) KV.colorPicker(h, s.nm || "#ff4d6d", (c) => { s.nm = c; paint(); }); else h.textContent = ""; };
    d.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.t) { d.querySelectorAll("[data-t]").forEach((x) => x.classList.toggle("on", x === b)); d.querySelectorAll("[data-p]").forEach((x) => (x.hidden = x.dataset.p !== b.dataset.t)); if (b.dataset.t === "color") pick(); if (b.dataset.t === "name") npick(); }
      else if (b.dataset.th) { s = clean(Object.assign({ nm: s.nm, nfx: s.nfx }, THEME[+b.dataset.th][1])); paint(); }
      else if (b.dataset.nfx !== undefined) { s.nfx = b.dataset.nfx; if (s.nfx === "color") s.nm = s.nm || "#ff4d6d"; paint(); npick(); }
      else if (b.dataset.fx !== undefined) { s.fx = b.dataset.fx; paint(); }
      else if (b.dataset.tx !== undefined) { s.tex = b.dataset.tx; paint(); }
      else if (b.matches(".cs-parts button")) { part = b.dataset.c; d.querySelectorAll(".cs-parts button").forEach((x) => x.classList.toggle("on", x === b)); pick(); }
      else if (b.hasAttribute("data-reset")) { s = clean({}); paint(); }
      else if (b.hasAttribute("data-x")) d.close();
      else if (b.hasAttribute("data-ok")) {
        b.disabled = true;
        (async () => {
          try { const { error } = await KV.updateProfile({ card_style: s }); if (error) throw error; done(s); KV.toast("ID Card tersimpan."); d.close(); }
          catch (x) { KV.toast(msg(x)); b.disabled = false; }
        })();
      }
    };
    d.oninput = (e) => { const k = e.target.dataset.k; if (!k) return; s[k] = e.target.type === "checkbox" ? (e.target.checked ? 1 : 0) : +e.target.value; paint(); };
    d.addEventListener("keydown", (e) => { if (e.key === "Escape") e.stopPropagation(); });
    d.onclose = () => d.remove();
    paint(); d.showModal();
  }
  window.KVStyle = { apply, edit, clean };
})();
