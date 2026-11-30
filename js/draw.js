// draw.js v0.8 — Pilih pack (carousel 3D), buka pack (Swipe / Spin / Tap Rush / Hold Charge / Campuran), reveal kartu.
// Peluang drop ditentukan di SERVER (RPC open_pack). Sisa draw & login harian ada di tombol token (tokens.js).
(function () {
  const root = document.getElementById("draw");
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MECH = { swipe: "Swipe Pack", spin: "Spin Reel", tap: "Tap Rush", hold: "Hold Charge", mix: "Campuran" };
  const HOW = { swipe: "Geser garis sobekan ke kanan", spin: "Tekan OPEN untuk memutar", tap: "Ketuk pack berulang kali", hold: "Tahan pack sampai penuh" };
  const HI = ["SR", "UR", "LGND", "MYTH"];
  const reduced = () => localStorage.getItem("kv-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const sfx = (n, r, v, j) => (window.KVSfx ? KVSfx.play(n, r || 1, v || 1, j == null ? 0 : j) : null);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const total = () => (window.KVDraw ? KVDraw.total : 0);
  let S = { packs: [], sets: [], cur: 0, busy: false }, started = false;

  // ---------- data ----------
  async function load() {
    const [pk, se] = await Promise.all([sb.from("packs").select("*").eq("is_active", true).order("created_at"), sb.from("sets").select("id,name").eq("is_active", true)]);
    if (pk.error) { root.innerHTML = `<div class="card empty">${esc(KV.err(pk.error))}</div>`; return; }
    S.packs = pk.data || []; S.sets = se.data || []; S.cur = Math.min(S.cur, Math.max(0, S.packs.length - 1));
    // rasio asli desain bungkus supaya bentuk pack tidak penyok
    await Promise.all(S.packs.map((p) => new Promise((ok) => { if (!p.wrapper_url) return ok(); const im = new Image(); im.onload = () => { p._ar = im.naturalWidth / im.naturalHeight; ok(); }; im.onerror = ok; im.src = p.wrapper_url; })));
    window.KVDraw && !KVDraw.state && KVDraw.refresh();
    render();
  }
  const setName = (id) => (S.sets.find((s) => s.id === id) || {}).name || "Semua set";

  // ---------- bungkus pack 3D (logam, glossy, glow) ----------
  const zig = (y, amp, n) => Array.from({ length: n + 1 }, (_, i) => [(i / n) * 100, y + (i % 2 ? amp : -amp)]);
  const TEAR = 17;
  const clipTop = () => `polygon(0 0,100% 0,${zig(TEAR, 1.1, 16).reverse().map(([x, y]) => `${x}% ${y}%`).join(",")})`;
  const clipMain = () => `polygon(${zig(TEAR, 1.1, 16).map(([x, y]) => `${x}% ${y}%`).join(",")},100% 100%,0 100%)`;
  function packHTML(p, split, extra) {
    const art = p.wrapper_url ? `style="background-image:url('${esc(p.wrapper_url)}')"` : "";
    const layer = (cls, clip) => `<div class="pl ${cls}" ${clip ? `style="clip-path:${clip}"` : ""}><div class="pl-art${p.wrapper_url ? "" : " fb"}" ${art}>${p.wrapper_url ? "" : `<img src="assets/logo.png" alt=""><b>${esc(p.name)}</b>`}</div><i class="crimp t"></i><i class="crimp b"></i><i class="gloss"></i></div>`;
    return `<div class="p3d${extra ? " " + extra : ""}" style="--ar:${p._ar || 3 / 4.4}"><div class="p3d-in">${split ? layer("main", clipMain()) + layer("top", clipTop()) : layer("whole")}</div></div>`;
  }
  // kemiringan mengikuti jari/kursor + kilap bergerak
  function tilt(host, tgt) {
    const mv = (e) => { const tg = typeof tgt === "function" ? tgt() : tgt; if (!tg) return; const r = host.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; tg.classList.remove("idle"); tg.style.setProperty("--ry", x * 24 + "deg"); tg.style.setProperty("--rx", -y * 18 + "deg"); tg.style.setProperty("--gx", (x + 0.5) * 100 + "%"); };
    host.addEventListener("pointermove", mv); host.addEventListener("pointerleave", () => { const tg = typeof tgt === "function" ? tgt() : tgt; if (!tg) return; tg.style.setProperty("--ry", "0deg"); tg.style.setProperty("--rx", "0deg"); tg.classList.add("idle"); });
  }

  // ---------- halaman pilih pack ----------
  function render() {
    if (!S.packs.length) { root.innerHTML = `<div class="card empty">Belum ada pack aktif.</div>`; return; }
    const left = total();
    root.innerHTML =
      `<div class="dr-bar"><span class="cap">${S.packs.length} pack</span><button class="btn ghost sm" id="dr-tk"><span class="ico i-token"></span><span id="dr-n">Draw: ${left}</span></button></div>` +
      `<div class="pcar" id="car" aria-roledescription="carousel">${S.packs.map((p, i) => `<div class="pi" data-i="${i}">${packHTML(p, false, "idle")}</div>`).join("")}<div class="pfloor"></div></div>` +
      `<div class="pnav"><button class="ibtn" id="pv" aria-label="Pack sebelumnya"><span class="ico i-arrow r180"></span></button><div class="pinfo" id="pinfo"></div><button class="ibtn" id="nx" aria-label="Pack berikutnya"><span class="ico i-arrow"></span></button></div>` +
      `<div class="row" style="justify-content:center"><button class="btn lime" id="go"></button></div>`;
    const car = $("#car"), items = [...car.querySelectorAll(".pi")];
    const place = () => {
      items.forEach((it, i) => { const o = i - S.cur, a = Math.abs(o); it.style.setProperty("--o", o); it.style.setProperty("--a", Math.min(a, 3)); it.classList.toggle("c", o === 0); it.hidden = a > 2; });
      const p = S.packs[S.cur], n = total();
      $("#pinfo").innerHTML = `<h3>${esc(p.name)}</h3><span class="cap">${esc(MECH[p.mechanic] || p.mechanic)}</span><small class="muted">${p.cards_per_pack} kartu · ${esc(p.set_id ? setName(p.set_id) : "Semua set")}</small>`;
      const b = $("#go"); b.disabled = n < 1; b.textContent = n < 1 ? "Draw habis" : "Buka · 1 draw";
    };
    const go = (d) => { const n = Math.max(0, Math.min(S.packs.length - 1, S.cur + d)); if (n !== S.cur) { S.cur = n; sfx("cardslide", 1.4, 0.5, 0.05); place(); } };
    $("#pv").onclick = () => go(-1); $("#nx").onclick = () => go(1); $("#go").onclick = () => openPack(S.packs[S.cur]);
    $("#dr-tk").onclick = () => $("#tk-btn") && $("#tk-btn").click();
    let sx = 0, dx = 0, down = false;
    car.addEventListener("pointerdown", (e) => { down = true; sx = e.clientX; dx = 0; });
    car.addEventListener("pointermove", (e) => { if (down) dx = e.clientX - sx; });
    const end = (e) => { if (!down) return; down = false; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); else if (e.target.closest(".pi.c")) openPack(S.packs[S.cur]); else { const it = e.target.closest(".pi"); if (it) go(+it.dataset.i - S.cur); } };
    car.addEventListener("pointerup", end); car.addEventListener("pointercancel", () => (down = false));
    car.setAttribute("tabindex", "0"); car.onkeydown = (e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); if (e.key === "Enter") openPack(S.packs[S.cur]); };
    place(); tilt(car, () => car.querySelector(".pi.c .p3d-in"));
  }
  document.addEventListener("kv-draw", () => { const n = $("#dr-n"); if (n) n.textContent = "Draw: " + total(); const b = $("#go"); if (b && !S.busy) { b.disabled = total() < 1; b.textContent = total() < 1 ? "Draw habis" : "Buka · 1 draw"; } });

  // ---------- overlay buka pack ----------
  function overlay(title) {
    const ov = document.createElement("div");
    ov.className = "ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = `<div class="ov-bg"></div><button class="ibtn ov-x" aria-label="Lewati"><span class="xx"></span></button><h3>${esc(title)}</h3><p class="ov-sub"></p><div class="ov-stage"></div><div class="ov-flash"></div>`;
    document.body.appendChild(ov); document.body.style.overflow = "hidden";
    return { ov, stage: $(".ov-stage", ov), sub: (t) => ($(".ov-sub", ov).textContent = t), skip: $(".ov-x", ov), flash() { const f = $(".ov-flash", ov); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }, close() { ov.remove(); document.body.style.overflow = ""; } };
  }

  async function openPack(p) {
    if (!p || S.busy) return;
    if (total() < 1) { KV.toast("Draw habis. Klaim hadiah harian atau tunggu isi ulang."); return; }
    S.busy = true; let again = false;
    try {
      const { data, error } = await sb.rpc("open_pack", { p_pack_id: p.id });
      if (error) { KV.toast(KV.err(error)); return; }
      KVDraw.apply(data.free_draws, data.bonus_draws); // angka server langsung dipakai semua tampilan
      const mech = p.mechanic === "mix" ? ["swipe", "spin", "tap", "hold"][Math.floor(Math.random() * 4)] : p.mechanic;
      const O = overlay(p.name);
      O.stage.innerHTML = packHTML(p, mech !== "spin", "fly"); sfx("packfly", 1, 0.9); O.sub("");
      await wait(reduced() ? 100 : 1100);
      await playMech(O, mech, p);
      again = (await reveal(O, data.cards, p, data)) === "again";
      O.close();
    } finally { S.busy = false; }
    if (again) openPack(p);
  }

  // ---------- mekanik ----------
  const MECHS = {
    swipe(O, p, fin) {
      O.sub(HOW.swipe);
      const pk = $(".p3d", O.stage), inn = $(".p3d-in", O.stage), top = $(".pl.top", O.stage);
      pk.classList.remove("fly"); pk.insertAdjacentHTML("beforeend", `<div class="tearzone" id="tz"><span></span><i></i></div>`);
      tilt(pk, inn);
      const tz = $("#tz", pk); let down = false, pr = 0;
      const set = (v) => { pr = Math.max(0, Math.min(1, v)); pk.style.setProperty("--pr", pr); tz.querySelector("i").style.left = pr * 100 + "%"; top.style.transform = `translate(${pr * 6}%,${-pr * 14}%) rotate(${pr * 16}deg)`; };
      const mv = (e) => { if (!down) return; const r = tz.getBoundingClientRect(); set((e.clientX - r.left) / r.width); if (pr > 0.96) { down = false; top.style.transition = "transform .5s ease-in,opacity .5s"; top.style.transform = "translate(60%,-160%) rotate(50deg)"; top.style.opacity = 0; fin(); } };
      tz.addEventListener("pointerdown", (e) => { down = true; tz.setPointerCapture(e.pointerId); sfx("hand", 1, 0.8); mv(e); });
      tz.addEventListener("pointermove", mv);
      const up = () => { if (!down) return; down = false; top.style.transition = "transform .25s"; if (pr < 0.96) set(0); setTimeout(() => (top.style.transition = ""), 260); };
      tz.addEventListener("pointerup", up); tz.addEventListener("pointercancel", up);
    },
    spin(O, p, fin) {
      O.sub(HOW.spin);
      const N = 16, WIN = 12, items = Array.from({ length: N }, () => `<div class="rl-i">${packHTML(p, false)}</div>`).join("");
      O.stage.innerHTML = `<div class="reel"><div class="rl-view"><div class="rl-mark"></div><div class="rl-track" id="rt">${items}</div></div></div><button class="openbtn" id="op">OPEN</button>`;
      const tr = $("#rt", O.stage), view = $(".rl-view", O.stage), btn = $("#op", O.stage); let spun = false;
      btn.onclick = () => {
        if (spun) return; spun = true; btn.disabled = true; sfx("hand", 1, 0.8);
        const it = tr.children[0], step = it.offsetWidth + parseFloat(getComputedStyle(tr).columnGap || 0), target = WIN * step - (view.clientWidth - it.offsetWidth) / 2, dur = reduced() ? 400 : 3400, t0 = performance.now();
        let lastIdx = -1, prev = 0; sfx("cardslide", 1, 0.9);
        const ease = (t) => 1 - Math.pow(1 - t, 4);
        (function f(n) {
          const t = Math.min(1, (n - t0) / dur), x = target * ease(t), v = Math.abs(x - prev); prev = x;
          tr.style.transform = `translateX(${-x}px)`; tr.style.filter = `blur(${Math.min(7, v * 0.35).toFixed(1)}px)`;
          const idx = Math.round(x / step); if (idx !== lastIdx) { lastIdx = idx; if (t < 0.97) sfx("tap", 1.2 + t * 0.4, 0.4, 0.05); }
          if (t < 1) requestAnimationFrame(f); else { tr.style.filter = ""; tr.children[WIN].classList.add("win"); setTimeout(fin, 500); }
        })(t0);
      };
    },
    tap(O, p, fin) {
      O.sub(HOW.tap);
      const pk = $(".p3d", O.stage), inn = $(".p3d-in", O.stage); pk.classList.remove("fly"); tilt(pk, inn);
      let n = 0; const NEED = 14, hit = (e) => { e.preventDefault(); if (n >= NEED) return; n++; const k = n / NEED; pk.style.setProperty("--pr", k); sfx(n === 1 ? "hand" : "tap", 1 + k * 0.6, 0.7, 0.04);
        pk.style.transform = `translate(${(Math.random() - 0.5) * 12 * (0.4 + k)}px,${(Math.random() - 0.5) * 8 * k}px) rotate(${(Math.random() - 0.5) * 5 * (0.4 + k)}deg) scale(${1 + k * 0.08})`; setTimeout(() => (pk.style.transform = ""), 80);
        O.sub(`${n}/${NEED}`); if (n >= NEED) fin(); };
      pk.addEventListener("pointerdown", hit);
    },
    hold(O, p, fin) {
      O.sub(HOW.hold);
      const pk = $(".p3d", O.stage), inn = $(".p3d-in", O.stage); pk.classList.remove("fly"); tilt(pk, inn);
      let v = 0, on = false, last = performance.now(), raf, done = false;
      const dn = (e) => { e.preventDefault(); on = true; sfx("hand", 1, 0.8); }, up = () => (on = false);
      pk.addEventListener("pointerdown", dn); ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => pk.addEventListener(ev, up)); pk.oncontextmenu = (e) => e.preventDefault();
      const loop = (n) => { const dt = (n - last) / 1000; last = n; v = on ? Math.min(1, v + dt / 1.6) : Math.max(0, v - dt / 0.7);
        pk.style.setProperty("--pr", v); pk.style.transform = on ? `translate(${(Math.random() - 0.5) * v * 10}px,${(Math.random() - 0.5) * v * 8}px) scale(${1 + v * 0.1})` : "";
        if (v >= 1 && !done) { done = true; pk.style.transform = ""; fin(); return; } raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    },
  };
  // Setelah mekanik selesai: kilatan + sleeve melayang (suara packopen) lalu kartu keluar.
  function playMech(O, mech, p) {
    return new Promise((res) => {
      let ended = false;
      const end = async () => {
        if (ended) return; ended = true;
        sfx("packopen", 1, 1);
        if (!reduced()) { O.ov.classList.add("opening"); await wait(500); O.flash(); await wait(650); O.ov.classList.remove("opening"); }
        res();
      };
      O.skip.onclick = end;
      MECHS[mech](O, p, end);
    });
  }

  // ---------- reveal ----------
  const face = (c) => (c.image_url ? `style="background-image:url('${esc(c.image_url)}')"` : "");
  const tag = (c) => `<span class="rc-tag${c.is_new ? "" : " dup"}">${c.is_new ? "BARU" : "x" + c.quantity}</span>`;
  // Resolve "again" bila pemain minta buka lagi, selain itu "close".
  function reveal(O, cards, p, info) {
    return new Promise((res) => {
      const n = cards.length, left = info.free_draws + info.bonus_draws; let i = 0, flipped = false;
      O.ov.querySelector("h3").textContent = "Buka kartu"; O.stage.className = "ov-stage";
      O.stage.innerHTML = `<div class="rv-stack deal">` + cards.map((c, k) =>
        `<div class="rc" data-r="${esc(c.rarity)}" style="z-index:${n - k};--k:${k}"><div class="rc-in"><div class="rc-b"><img src="assets/logo.png" alt=""><i class="gloss"></i></div>` +
        `<div class="rc-f" ${face(c)}>${c.image_url ? "" : `<b style="margin:auto">${esc(c.name)}</b>`}<span class="rc-foil"></span>${tag(c)}` +
        `<div class="rc-t"><b>#${String(c.number).padStart(3, "0")} ${esc(c.name)}</b><span class="rar r-${esc(c.rarity)}">${esc(c.rarity)}</span></div></div></div></div>`).join("") + `</div>`;
      sfx("cardraw", 1, 0.9);
      const stack = $(".rv-stack", O.stage), els = [...O.stage.querySelectorAll(".rc")];
      stack.addEventListener("pointermove", (e) => { const r = stack.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; stack.style.setProperty("--ry", x * 22 + "deg"); stack.style.setProperty("--rx", -y * 16 + "deg"); });
      stack.addEventListener("pointerleave", () => { stack.style.setProperty("--ry", "0deg"); stack.style.setProperty("--rx", "0deg"); });
      const hint = () => O.sub(flipped ? (i < n - 1 ? "Ketuk untuk kartu berikutnya" : "Ketuk untuk melihat semua") : `Ketuk untuk membuka kartu ${i + 1}/${n}`);
      setTimeout(() => stack.classList.remove("deal"), 900); hint();
      const step = () => {
        if (!flipped) {
          const c = cards[i]; els[i].classList.add("flip"); flipped = true; hint(); sfx("cardreveal", 1, 1);
          if (c.is_new) setTimeout(() => sfx("newcard", 1, 1), 350);
          if (HI.includes(c.rarity)) confetti(c.rarity === "MYTH" || c.rarity === "LGND" ? 120 : 60);
        } else {
          els[i].classList.add("gone"); i++; flipped = false; sfx("cardslide", 1, 0.9);
          if (i >= n) return summary(); hint();
        }
      };
      els.forEach((e) => (e.onclick = () => { if (e === els[i]) step(); }));
      O.skip.onclick = () => summary();
      function summary() {
        O.skip.hidden = true; O.ov.querySelector("h3").textContent = "Hasil draw"; O.sub(`Sisa draw: ${left}`);
        O.stage.innerHTML = `<div class="rv-sum">` + cards.map((c) => `<div class="mini" ${face(c)}>${tag(c)}<span class="rar r-${esc(c.rarity)}">${esc(c.rarity)}</span></div>`).join("") + `</div>` +
          `<div class="rv-act"><button class="btn lime" id="again"${left ? "" : " disabled"}>Buka lagi</button><a class="btn blue" href="book">Lihat Binder</a><button class="btn ghost" id="shut">Tutup</button></div>`;
        $("#again", O.stage).onclick = () => res("again"); $("#shut", O.stage).onclick = () => res("close");
      }
    });
  }

  // ---------- confetti kecil ----------
  function confetti(count) {
    if (reduced()) return;
    const c = document.createElement("canvas"); c.className = "cfx"; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const g = c.getContext("2d"), cols = ["#FFD93D", "#FF8FB1", "#7CC6FE", "#7EE8B5", "#B69CFF", "#9BFF00"];
    const ps = Array.from({ length: count }, () => ({ x: c.width / 2, y: c.height * 0.45, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 3, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: cols[Math.floor(Math.random() * cols.length)] }));
    const t0 = performance.now();
    (function f(n) {
      g.clearRect(0, 0, c.width, c.height);
      ps.forEach((p) => { p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); g.restore(); });
      if (n - t0 < 1900) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  // ---------- mulai ----------
  function start(user) {
    if (started) return; started = true;
    if (!user) { root.innerHTML = `<div class="card empty"><p>Masuk dulu untuk membuka pack. Kamu dapat 2 draw gratis per hari.</p><a class="btn lime" href="login">Masuk / Daftar</a></div>`; return; }
    load();
  }
  document.addEventListener("kv-auth", (e) => start(e.detail && e.detail.user));
  if (window.KVLayout && KVLayout.me) start(KVLayout.me.user);
})();
