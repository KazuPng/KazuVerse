// draw.js v1.1 (latar foil cerah pelangi + sarang lebah, tanpa efek kaca, satu pack penuh di panel depan; tanpa tombol di ruang gacha: geser/scroll = putar, geser atas-bawah = balik pack, ketuk = pilih; pack flex berpegas; nomor produksi 001/005) — v1.0 (lebih ringan, panel + kapsul, gloss bergerak, desain belakang kartu per set) — v0.9: Gacha ala video referensi:
// pilih pack -> Draw 1x / Draw max -> pack bounce -> ruang glossy metalik -> pack melingkar 3D (putar, inspect depan/belakang)
// -> pilih pack -> garis sobekan warna-warni -> bungkus jatuh -> kartu keluar (ketuk / geser atas = berikutnya, geser kiri-kanan = lihat belakang).
// Peluang drop tetap ditentukan di SERVER (RPC open_packs / open_pack). Sisa draw & login harian ada di tombol token (tokens.js).
(function () {
  const root = document.getElementById("draw");
  if (!root) return;
  const wrap = document.getElementById("draw-wrap");
  const $ = (s, r = root) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const HI = ["SR", "UR", "LGND", "MYTH"];
  const reduced = () => localStorage.getItem("kv-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const sfx = (n, r, v, j) => (window.KVSfx ? KVSfx.play(n, r || 1, v || 1, j == null ? 0 : j) : null);
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced() ? Math.min(ms, 60) : ms));
  const total = () => (window.KVDraw ? KVDraw.total : 0);
  const label = () => (window.KVDraw ? KVDraw.label : "0");
  let S = { packs: [], sets: [], cur: 0, busy: false, last: 1, cardSet: new Map(), cardSetN: new Map(), ser: new Map(), serN: new Map() }, started = false;

  // ---------- data ----------
  async function load() {
    const [pk, se, cs] = await Promise.all([sb.from("packs").select("*").eq("is_active", true).order("created_at"), sb.from("sets").select("*").eq("is_active", true), sb.from("cards").select("id,number,set_id").eq("is_active", true)]);
    if (pk.error) { root.innerHTML = `<div class="card empty">${esc(KV.err(pk.error))}</div>`; return; }
    S.packs = pk.data || []; S.sets = se.data || []; (cs.data || []).forEach((c) => { S.cardSet.set(c.id, c.set_id); S.cardSetN.set(c.number, c.set_id); }); S.cur = Math.min(S.cur, Math.max(0, S.packs.length - 1));
    // nomor produksi: urutan kartu di dalam set / jumlah kartu set (001/005)
    const g3 = (n) => String(n).padStart(3, "0"), grp = new Map(); (cs.data || []).forEach((c) => { const k = c.set_id || ""; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(c); });
    grp.forEach((g) => { g.sort((a, b) => a.number - b.number); g.forEach((c, i) => { const v = g3(i + 1) + "/" + g3(g.length); S.ser.set(c.id, v); S.serN.set(c.number, v); }); });
    // rasio asli desain bungkus supaya bentuk pack tidak penyok
    await Promise.all(S.packs.map((p) => new Promise((ok) => { if (!p.wrapper_url) return ok(); const im = new Image(); im.onload = () => { p._ar = im.naturalWidth / im.naturalHeight; ok(); }; im.onerror = ok; im.src = p.wrapper_url; })));
    window.KVDraw && !KVDraw.state && KVDraw.refresh();
    render();
  }
  const setName = (id) => (S.sets.find((s) => s.id === id) || {}).name || "Semua set";
  const ar = (p) => p._ar || 3 / 4.4;
  // desain belakang kartu mengikuti set (kolom sets.back_url); kosong = belakang logam bawaan
  const backOf = (c) => { const sid = S.cardSet.has(c.id) ? S.cardSet.get(c.id) : S.cardSetN.get(c.number); const st = S.sets.find((x) => x.id === sid); return (st && st.back_url) || ""; };

  // ---------- bungkus pack 3D (dipakai carousel pilih pack + pack yang disobek) ----------
  const zig = (y, amp, n) => Array.from({ length: n + 1 }, (_, i) => [(i / n) * 100, y + (i % 2 ? amp : -amp)]);
  const TEAR = 17;
  const clipTop = () => `polygon(0 0,100% 0,${zig(TEAR, 1.1, 16).reverse().map(([x, y]) => `${x}% ${y}%`).join(",")})`;
  const clipMain = () => `polygon(${zig(TEAR, 1.1, 16).map(([x, y]) => `${x}% ${y}%`).join(",")},100% 100%,0 100%)`;
  function packHTML(p, split, extra, pw) {
    const art = p.wrapper_url ? `style="background-image:url('${esc(p.wrapper_url)}')"` : "";
    const layer = (cls, clip) => `<div class="pl ${cls}" ${clip ? `style="clip-path:${clip}"` : ""}><div class="pl-art${p.wrapper_url ? "" : " fb"}" ${art}>${p.wrapper_url ? "" : `<img src="assets/logo.png" alt=""><b>${esc(p.name)}</b>`}</div><i class="crimp t"></i><i class="crimp b"></i><i class="gloss"></i></div>`;
    return `<div class="p3d${extra ? " " + extra : ""}" style="--ar:${ar(p)};${pw ? `--pw:${pw}px` : ""}"><div class="p3d-in">${split ? layer("main", clipMain()) + layer("top", clipTop()) : layer("whole")}</div></div>`;
  }
  // kemiringan mengikuti jari/kursor + kilap bergerak
  function tilt(host, tgt) {
    const mv = (e) => { const tg = typeof tgt === "function" ? tgt() : tgt; if (!tg) return; const r = host.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; tg.classList.remove("idle"); tg.style.setProperty("--ry", x * 24 + "deg"); tg.style.setProperty("--rx", -y * 18 + "deg"); tg.style.setProperty("--gx", (x + 0.5) * 100 + "%"); };
    host.addEventListener("pointermove", mv); host.addEventListener("pointerleave", () => { const tg = typeof tgt === "function" ? tgt() : tgt; if (!tg) return; tg.style.setProperty("--ry", "0deg"); tg.style.setProperty("--rx", "0deg"); tg.classList.add("idle"); });
  }

  // ---------- langkah 1: pilih pack + tombol Draw ----------
  function render() {
    if (!S.packs.length) { root.innerHTML = `<div class="card empty">Belum ada pack aktif.</div>`; return; }
    root.innerHTML = `<div class="dr-panel">` +
      `<div class="dr-bar"><span class="cap">${S.packs.length} pack</span><button class="btn ghost sm" id="dr-tk"><span class="ico i-token"></span><span id="dr-n">Koin: ${label()}</span></button></div>` +
      `<div class="pcar" id="car" aria-roledescription="carousel">${S.packs.map((p, i) => `<div class="pi" data-i="${i}">${packHTML(p, false, "idle")}</div>`).join("")}</div>` +
      `<div class="pnav"><button class="ibtn" id="pv" aria-label="Pack sebelumnya"><span class="ico i-arrow r180"></span></button><div class="pinfo" id="pinfo"></div><button class="ibtn" id="nx" aria-label="Pack berikutnya"><span class="ico i-arrow"></span></button></div>` +
      `<div class="row dr-go" style="justify-content:center"><button class="btn lime" id="d1"></button><button class="btn blue" id="dn"></button></div></div>`;
    const car = $("#car"), items = [...car.querySelectorAll(".pi")];
    car.style.setProperty("--par", Math.min(...S.packs.map(ar))); // tinggi panel mengikuti pack tertinggi, supaya tidak terpotong
    const place = () => {
      items.forEach((it, i) => { const o = i - S.cur, a = Math.abs(o); it.style.setProperty("--o", o); it.style.setProperty("--a", Math.min(a, 3)); it.classList.toggle("c", o === 0); it.hidden = a > 2; });
      const p = S.packs[S.cur];
      $("#pinfo").innerHTML = `<h3 class="pill big ell">${esc(p.name)}</h3><div class="pill-row"><span class="pill blue mono">${p.cards_per_pack} kartu</span><span class="pill pink mono">${esc(p.set_id ? setName(p.set_id) : "Semua set")}</span></div>`;
      upd();
    };
    const go = (d) => { const n = Math.max(0, Math.min(S.packs.length - 1, S.cur + d)); if (n !== S.cur) { S.cur = n; sfx("cardslide", 1.4, 0.5, 0.05); place(); } };
    $("#pv").onclick = () => go(-1); $("#nx").onclick = () => go(1);
    $("#d1").onclick = () => startDraw(1); $("#dn").onclick = () => startDraw(Math.min(10, total()));
    $("#dr-tk").onclick = () => $("#tk-btn") && $("#tk-btn").click();
    let sx = 0, dx = 0, down = false;
    car.addEventListener("pointerdown", (e) => { down = true; sx = e.clientX; dx = 0; });
    car.addEventListener("pointermove", (e) => { if (down) dx = e.clientX - sx; });
    const end = (e) => { if (!down) return; down = false; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); else { const it = e.target.closest(".pi"); if (it && !it.classList.contains("c")) go(+it.dataset.i - S.cur); } };
    car.addEventListener("pointerup", end); car.addEventListener("pointercancel", () => (down = false));
    car.setAttribute("tabindex", "0"); car.onkeydown = (e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
    place(); tilt(car, () => car.querySelector(".pi.c .p3d-in"));
  }
  function upd() {
    const n = total(), N = Math.min(10, n), a = $("#d1"), b = $("#dn"); if (!a || !b) return;
    a.disabled = S.busy || n < 1; a.textContent = n < 1 ? "Koin habis" : "Buka 1x";
    b.disabled = S.busy || N < 2; b.textContent = n < 1 ? "Koin habis" : N < 2 ? "Buka maks (" + N + "x)" : "Buka " + N + "x (maks)";
    const d = $("#dr-n"); if (d) d.textContent = "Koin: " + label();
  }
  document.addEventListener("kv-draw", upd);

  // ---------- langkah 2: Draw ditekan -> pack bounce + tarik hasil dari server ----------
  async function pull(p, n) {
    const r = await sb.rpc("open_packs", { p_pack_id: p.id, p_count: n });
    if (!r.error) { KV.track("draw.open"); const d = r.data; KVDraw.apply(d.free_draws, d.bonus_draws); return d.packs.map((x) => x.cards); }
    if (!/could not find the function|does not exist|schema cache/i.test(r.error.message || "")) throw r.error;
    // cadangan (SQL v0.9 belum dijalankan): panggil open_pack berulang
    const out = []; let last = null;
    for (let i = 0; i < n; i++) {
      const q = await sb.rpc("open_pack", { p_pack_id: p.id });
      if (q.error) { if (!out.length) throw q.error; KV.toast(KV.err(q.error)); break; }
      out.push(q.data.cards); last = q.data;
    }
    if (last) KVDraw.apply(last.free_draws, last.bonus_draws);
    return out;
  }
  async function startDraw(count) {
    const p = S.packs[S.cur]; if (!p || S.busy) return;
    if (total() < 1) { KV.toast("Koin habis. Klaim hadiah harian atau tunggu isi ulang."); return; }
    count = Math.max(1, Math.min(10, count, total())); S.last = count; S.busy = true; upd();
    const el = $(".pi.c .p3d"); if (el) { el.classList.remove("bounce"); void el.offsetWidth; el.classList.add("bounce"); } sfx("pop", 1, 1);
    let lists;
    try { [lists] = await Promise.all([pull(p, count), wait(800)]); }
    catch (e) { KV.toast(KV.err(e)); S.busy = false; upd(); if (el) el.classList.remove("bounce"); return; }
    let again = false;
    try { again = (await stage(p, lists)) === "again"; } finally { S.busy = false; if (el) el.classList.remove("bounce"); upd(); }
    try { window.KVNotif && KVNotif.drawSummary(p.name, lists); } catch (e) {}
    if (again) startDraw(Math.min(S.last, total()));
  }

  // ---------- langkah 3-7: ruang gacha ----------
  function stage(p, lists) {
    return new Promise(async (done) => {
      const ov = document.createElement("div");
      ov.className = "gx"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
      ov.innerHTML = `<div class="gx-bg"></div><div class="gx-tint"></div><div class="gx-spark"></div><div class="gx-flash"></div><button class="ibtn gx-x" aria-label="Lewati ke hasil"><span class="xx"></span></button><div class="gx-hint"></div><div class="gx-main"></div><div class="gx-bar"></div>`;
      document.body.appendChild(ov); document.body.style.overflow = "hidden";
      const q = (s) => ov.querySelector(s), main = q(".gx-main"), bar = q(".gx-bar"), hint = (t) => (q(".gx-hint").textContent = t);
      let skipped = false, skipNow; const skipP = new Promise((r) => (skipNow = r)), gate = (pr) => Promise.race([pr, skipP]);
      const close = (r) => { ov.remove(); document.body.style.overflow = ""; done(r); };
      const flash = () => { const f = q(".gx-flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); };
      q(".gx-x").onclick = () => { if (!skipped) { skipped = true; skipNow(); summary(); } else close("close"); };
      lists.flat().forEach((c) => { if (c.image_url) new Image().src = c.image_url; const b = backOf(c); if (b) new Image().src = b; });
      const vw = () => innerWidth, vh = () => innerHeight;
      const many = lists.length > 1;

      // 4-5. ruang gelap berfoil + pack melingkar 3D. Tanpa tombol: geser/scroll = putar, geser atas-bawah = balik pack, ketuk pack = pilih.
      async function ringPhase() {
        const N = 10, STEP = 360 / N, a = ar(p), clamp = (v, m) => Math.max(-m, Math.min(m, v));
        const pw = Math.min(vw() * 0.36, vh() * 0.44 * a, 260), R = pw * 1.85;
        let resolve; const picked = new Promise((r) => (resolve = r));
        const art = p.wrapper_url ? `style="background-image:url('${esc(p.wrapper_url)}')"` : "";
        const gk = (i) => `<div class="gk" data-i="${i}" style="--i:${i}"><div class="gk-i"><div class="gk-f${p.wrapper_url ? "" : " fb"}" ${art}>${p.wrapper_url ? "" : `<img src="assets/logo.png" alt=""><b>${esc(p.name)}</b>`}<i class="crimp t"></i><i class="crimp b"></i><i class="gloss"></i></div><div class="gk-b"><img src="assets/logo.png" alt=""><i class="gloss"></i></div></div></div>`;
        main.innerHTML = `<div class="gx-scene" style="--pw:${pw}px;--ph:${pw / a}px;--R:${R}px"><div class="gring enter drag" id="ring" style="--ang:0">${Array.from({ length: N }, (_, i) => gk(i)).join("")}</div><div class="gx-floor"></div></div>`;
        bar.innerHTML = "";
        hint((many ? `Kamu membuka ${lists.length} pack sekaligus. ` : "") + "Geser / scroll: putar. Geser atas-bawah: balik pack. Ketuk pack: pilih."); sfx("packfly", 1, 0.9);
        const ring = q("#ring"), scene = q(".gx-scene"); setTimeout(() => ring.classList.remove("enter"), reduced() ? 0 : 1300);
        const gks = [...ring.querySelectorAll(".gk")], gis = [...ring.querySelectorAll(".gk-i")];
        // fisika: sudut ring & balik pack = pegas; kelenturan bungkus = pegas kurang redam (bergetar) yang dipicu kecepatan putar
        let cur = 0, tgt = 0, v = 0, drag = false, chosen = false, alive = true, flip = 0, flipT = 0, fv = 0, fi = 0, sk = 0, skv = 0, step = 0, last = performance.now(), wt;
        const front = () => (((-Math.round(cur / STEP)) % N) + N) % N;
        const tick = (t) => {
          if (!alive || !ov.isConnected) return;
          const dt = Math.min(0.04, (t - last) / 1000) || 0.016, prev = cur; last = t;
          if (drag) { cur += (tgt - cur) * Math.min(1, dt * 28); v = (cur - prev) / dt; } else { v += ((tgt - cur) * 85 - v * 15) * dt; cur += v * dt; }
          skv += ((clamp(v * 0.018, 16) - sk) * 260 - skv * 10) * dt; sk += skv * dt;
          fv += ((flipT - flip) * 140 - fv * 12) * dt; flip += fv * dt;
          const s = Math.round(cur / STEP); if (s !== step) { step = s; sfx("cardslide", 1.3, 0.35, 0.05); }
          ring.style.setProperty("--ang", cur.toFixed(2)); ring.style.setProperty("--sk", sk.toFixed(2) + "deg"); ring.style.setProperty("--tw", (sk * 0.9).toFixed(2) + "px");
          gks.forEach((g, i) => g.style.setProperty("--rel", ((((cur + i * STEP) % 360) + 540) % 360) - 180));
          gis[fi].style.setProperty("--fy", flip.toFixed(2) + "deg");
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        const spin = (to) => { tgt = to; flipT = 0; };
        const choose = (i) => { if (chosen) return; chosen = true; skv += 900; resolve(i); };
        let sx = 0, sy = 0, base = 0, fbase = 0, mode = "", tg = null, lx = 0, lt = 0, vel = 0;
        scene.addEventListener("pointerdown", (e) => { if (chosen) return; sx = lx = e.clientX; sy = e.clientY; mode = ""; vel = 0; lt = performance.now(); tg = e.target.closest && e.target.closest(".gk"); scene.setPointerCapture(e.pointerId); });
        scene.addEventListener("pointermove", (e) => {
          if (chosen || !scene.hasPointerCapture(e.pointerId)) return;
          if (!mode && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) {
            mode = Math.abs(e.clientY - sy) > Math.abs(e.clientX - sx) * 1.2 && tg && +tg.dataset.i === front() ? "flip" : "ring";
            if (mode === "flip") { if (fi !== front()) { gis[fi].style.setProperty("--fy", "0deg"); flip = flipT = fv = 0; fi = front(); } fbase = flipT; sy = e.clientY; }
            else { flipT = 0; drag = true; base = tgt; sx = e.clientX; }
          }
          if (mode === "ring") { tgt = base + (e.clientX - sx) * 0.32; const t = performance.now(); if (t > lt) vel = ((e.clientX - lx) / (t - lt)) * 38; lx = e.clientX; lt = t; }
          else if (mode === "flip") flipT = fbase - (e.clientY - sy) * 0.9;
        });
        const up = (e) => {
          if (!scene.hasPointerCapture(e.pointerId)) return; scene.releasePointerCapture(e.pointerId); if (chosen) return;
          if (!mode) { if (tg && e.type === "pointerup") choose(+tg.dataset.i); return; }
          if (mode === "ring") { drag = false; tgt = Math.round((tgt + clamp(vel, 90)) / STEP) * STEP; } else flipT = Math.round(flipT / 180) * 180;
          mode = "";
        };
        scene.addEventListener("pointerup", up); scene.addEventListener("pointercancel", up);
        scene.addEventListener("wheel", (e) => { e.preventDefault(); if (chosen) return; drag = false; spin(tgt + (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * 0.12); clearTimeout(wt); wt = setTimeout(() => (tgt = Math.round(tgt / STEP) * STEP), 140); }, { passive: false });
        document.addEventListener("keydown", function kd(e) {
          if (!ov.isConnected || chosen) return document.removeEventListener("keydown", kd);
          if (e.key === "ArrowLeft") spin(Math.round(tgt / STEP) * STEP + STEP); if (e.key === "ArrowRight") spin(Math.round(tgt / STEP) * STEP - STEP); if (e.key === "Enter") choose(front());
        });
        await gate(picked); if (skipped) { alive = false; return; }
        // 6. pack terpilih: efek ketika dipilih, lingkaran mengecil
        sfx("pop", 1, 1); ring.classList.add("out");
        const b = document.createElement("i"); b.className = "gx-burst"; main.appendChild(b); setTimeout(() => b.remove(), 1000);
        await gate(wait(650)); alive = false;
      }

      // 6-7. pack di tengah: garis sobekan glow -> sobek -> bungkus jatuh -> kartu keluar
      function hero(manual, first) {
        const hw = Math.min(vw() * 0.62, vh() * 0.54 * ar(p), 340);
        const h = document.createElement("div"); h.className = "gx-hero";
        h.innerHTML = packHTML(p, true, first ? "pick" : "fly", hw); main.appendChild(h);
        return h;
      }
      function tear(h, manual) {
        return new Promise((res) => {
          const pk = h.querySelector(".p3d"), inn = h.querySelector(".p3d-in"), top = h.querySelector(".pl.top");
          setTimeout(() => pk.classList.remove("pick", "fly"), 1100);
          pk.insertAdjacentHTML("beforeend", `<div class="tl"><b class="tl-line"><u></u></b><i class="tl-h"></i>${manual ? "<em>Geser untuk sobek</em>" : ""}</div>`);
          const tl = pk.querySelector(".tl"), fill = tl.querySelector("u"), hd = tl.querySelector(".tl-h");
          let down = false, pr = 0, done = false;
          const set = (v) => { pr = Math.max(0, Math.min(1, v)); pk.style.setProperty("--pr", pr); h.style.setProperty("--pr", pr); fill.style.width = pr * 100 + "%"; hd.style.left = 8 + pr * 84 + "%"; top.style.transform = `translate(${pr * 6}%,${-pr * 14}%) rotate(${pr * 16}deg)`; };
          const fin = () => { if (done) return; done = true; down = false; tl.remove(); top.style.transition = "transform .55s ease-in,opacity .55s"; top.style.transform = "translate(70%,-190%) rotate(55deg)"; top.style.opacity = 0; res(); };
          if (!manual) { hint(many ? "Membuka pack otomatis..." : ""); const t0 = performance.now(), dur = reduced() ? 80 : 900; (function f(n) { const t = Math.min(1, (n - t0) / dur); set(t); if (t < 1) requestAnimationFrame(f); else fin(); })(t0); return; }
          hint("Geser garis warna-warni ke kanan untuk menyobek pack."); tilt(pk, inn);
          const mv = (e) => { if (!down) return; const r = tl.getBoundingClientRect(); set((e.clientX - r.left - r.width * 0.08) / (r.width * 0.84)); if (pr > 0.96) fin(); };
          tl.addEventListener("pointerdown", (e) => { down = true; tl.setPointerCapture(e.pointerId); sfx("hand", 1, 0.8); mv(e); });
          tl.addEventListener("pointermove", mv);
          const up = () => { if (!down) return; down = false; top.style.transition = "transform .25s"; if (pr < 0.96) set(0); setTimeout(() => (top.style.transition = ""), 260); };
          tl.addEventListener("pointerup", up); tl.addEventListener("pointercancel", up);
        });
      }
      async function openOne(k) {
        const manual = k === 0;
        main.innerHTML = ""; bar.innerHTML = ""; if (k > 0) sfx("packfly", 1, 0.8); // sisa scene lingkaran dibuang supaya kartu tidak terdorong turun
        const h = hero(manual, k === 0);
        await gate(wait(k === 0 ? 700 : 1000)); if (skipped) return;
        await gate(tear(h, manual)); if (skipped) return;
        sfx("packopen", 1, 1); flash(); h.classList.add("fall");
        await gate(reveal(lists[k], k, h)); if (skipped) return;
      }

      // 7. kartu keluar: ketuk / geser atas = berikutnya, geser kiri-kanan = lihat belakang
      function reveal(cards, k, h) {
        return new Promise(async (res) => {
          const n = cards.length;
          const cd = (c, i) => `<div class="cd" data-r="${esc(c.rarity)}" style="--img:url('${esc(c.image_url || "")}')"><div class="cd-in"><div class="cd-f${c.image_url ? "" : " fb"}">${c.image_url ? "" : `<b>${esc(c.name)}</b>`}<i class="cd-sh"></i></div><div class="cd-b${backOf(c) ? " hb" : ""}"${backOf(c) ? ` style="--back:url('${esc(backOf(c))}')"` : ""}>${backOf(c) ? "" : `<img src="assets/logo.png" alt="">`}<i class="cd-sh"></i></div></div></div>`;
          const deck = document.createElement("div"); deck.className = "gx-deck emerge"; setTimeout(() => deck.classList.remove("emerge"), 1200);
          deck.innerHTML = cards.map(cd).join(""); main.appendChild(deck);
          const info = document.createElement("div"); info.className = "gx-info"; main.appendChild(info);
          ov.classList.add("rv"); sfx("cardraw", 1, 0.9);
          const els = [...deck.querySelectorAll(".cd")]; let i = 0, ry = 0, lock = true;
          const ryOf = (e) => e.querySelector(".cd-in");
          const setRy = (e, v, anim) => { const el = ryOf(e); el.classList.toggle("dg", !anim); el.style.setProperty("--ry", v + "deg"); el.style.setProperty("--g", Math.sin((v * Math.PI) / 180) * 100); };
          const pos = () => els.forEach((e, j) => { e.dataset.s = j < i ? "gone" : j === i ? "cur" : j === i + 1 ? "nxt" : "wait"; if (j > i) setRy(e, 180, false); });
          const show = () => {
            const c = cards[i]; ry = 0; ov.dataset.r = c.rarity; setRy(els[i], 0, true); sfx("cardreveal", 1, 1);
            if (c.is_new) setTimeout(() => sfx("newcard", 1, 1), 350);
            if (HI.includes(c.rarity)) confetti(c.rarity === "MYTH" || c.rarity === "LGND" ? 120 : 60);
            info.style.animation = "none"; void info.offsetWidth; info.style.animation = "";
            info.innerHTML = `<div class="pill-row"><b class="pill ell">#${String(c.number).padStart(3, "0")} ${esc(c.name)}</b><span class="pill mono r-${esc(c.rarity)}">${esc(c.rarity)}</span>${S.ser.get(c.id) || S.serN.get(c.number) ? `<span class="pill mono ser">${S.ser.get(c.id) || S.serN.get(c.number)}</span>` : ""}${c.is_new ? `<span class="pill lime mono">BARU</span>` : `<span class="pill vio mono">x${c.quantity}</span>`}</div><small class="pill ghost mono">Kartu ${i + 1}/${n}${many ? " · Pack " + (k + 1) + "/" + lists.length : ""}</small>`;
            hint("Ketuk / geser ke atas: kartu berikutnya. Geser kiri-kanan: lihat belakang.");
          };
          pos(); setRy(els[0], 180, false);
          await wait(450); if (h) { h.remove(); } await wait(350); lock = false; show();
          const next = () => {
            if (lock) return; lock = true; const e = els[i]; e.dataset.s = "fly"; sfx("cardslide", 1, 0.9); i++;
            if (i >= n) { setTimeout(res, reduced() ? 0 : 450); return; }
            pos(); setTimeout(() => { lock = false; show(); }, reduced() ? 0 : 280);
          };
          let sx = 0, sy = 0, t0 = 0, mode = "", base = 0;
          deck.addEventListener("pointerdown", (e) => { if (lock) return; sx = e.clientX; sy = e.clientY; t0 = performance.now(); mode = ""; base = ry; deck.setPointerCapture(e.pointerId); });
          deck.addEventListener("pointermove", (e) => { if (lock || !deck.hasPointerCapture(e.pointerId)) return;
            const dx = e.clientX - sx, dy = e.clientY - sy;
            if (!mode && Math.hypot(dx, dy) > 9) mode = Math.abs(dx) > Math.abs(dy) ? "rot" : "sw";
            if (mode === "rot") { ry = base + dx * 0.6; setRy(els[i], ry, false); } else if (mode === "sw") els[i].style.setProperty("--dy", Math.min(0, dy) + "px"); });
          const end = (e) => { if (!deck.hasPointerCapture(e.pointerId)) return; deck.releasePointerCapture(e.pointerId); if (lock) return;
            const dy = e.clientY - sy;
            els[i].style.removeProperty("--dy");
            if (mode === "rot") { ry = Math.round(ry / 180) * 180; setRy(els[i], ry, true); sfx("tap", 1, 0.5, 0.05); }
            else if (mode === "sw") { if (dy < -60) next(); }
            else if (performance.now() - t0 < 500) next(); };
          deck.addEventListener("pointerup", end); deck.addEventListener("pointercancel", end);
          document.addEventListener("keydown", function kd(e) { if (!ov.isConnected) return document.removeEventListener("keydown", kd); if (e.key === "Enter" || e.key === " " || e.key === "ArrowUp") { e.preventDefault(); next(); } });
        });
      }

      // hasil akhir
      function summary() {
        skipped = true; ov.classList.remove("rv"); ov.dataset.r = ""; const all = lists.flat(), left = total();
        main.innerHTML = `<div class="gx-sum"><div class="pill-row"><h3 class="pill lime big">Hasil buka pack</h3></div><div class="pill-row"><span class="pill">${all.length} kartu</span><span class="pill blue">${lists.length} pack</span><span class="pill yel">Sisa koin: ${label()}</span></div><div class="sgrid">` +
          all.map((c, n) => `<figure class="sm" style="--k:${Math.min(n, 12)}"><div class="sm-i" style="--img:url('${esc(c.image_url || "")}')">${c.image_url ? "" : `<b>${esc(c.name)}</b>`}</div><figcaption><span class="pill mono r-${esc(c.rarity)}">${esc(c.rarity)}</span>${c.is_new ? `<span class="pill lime mono">BARU</span>` : `<span class="pill vio mono">x${c.quantity}</span>`}</figcaption></figure>`).join("") + `</div></div>`;
        bar.innerHTML = `<button class="btn lime" id="again"${left ? "" : " disabled"}>Buka lagi</button><a class="btn blue" href="book">Lihat Binder</a><button class="btn ghost" id="shut">Tutup</button>`; hint("");
        q("#again").onclick = () => close("again"); q("#shut").onclick = () => close("close");
      }

      for (let k = 0; k < lists.length && !skipped; k++) { if (k === 0) await ringPhase(); if (skipped) break; await openOne(k); }
      if (!skipped) summary();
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

  // ---------- mulai: Draw Pack tidak tampil sampai tile "Draw Pack" ditekan ----------
  function start(user) {
    if (started) return; started = true;
    if (!user) { root.innerHTML = `<div class="card empty"><p>Masuk dulu untuk membuka pack. Kamu dapat 2 koin gratis per hari.</p><a class="btn lime" href="login">Masuk / Daftar</a></div>`; return; }
    load();
  }
  let ready = false, who = null;
  const boot = () => { if (!ready || !wrap || wrap.hidden) return; start(who); };
  document.addEventListener("kv-auth", (e) => { ready = true; who = e.detail && e.detail.user; boot(); });
  if (window.KVLayout && KVLayout.me) { ready = true; who = KVLayout.me.user; }
  function openDraw(scroll) {
    if (!wrap) { start(who); return; }
    wrap.hidden = false; if (!started) boot(); const t = document.getElementById("open-draw"); if (t) t.setAttribute("aria-expanded", "true");
    if (scroll) wrap.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }
  function closeDraw() { if (S.busy) return; wrap.hidden = true; const t = document.getElementById("open-draw"); if (t) t.setAttribute("aria-expanded", "false"); }
  const tile = document.getElementById("open-draw");
  if (tile) tile.addEventListener("click", (e) => { e.preventDefault(); if (wrap.hidden) { sfx("pop", 1, 0.8); openDraw(true); } else closeDraw(); });
  const cx = document.getElementById("draw-close"); if (cx) cx.onclick = closeDraw;
  window.addEventListener("hashchange", () => { if (location.hash === "#draw") openDraw(true); });
  if (location.hash === "#draw") openDraw(false);
})();
