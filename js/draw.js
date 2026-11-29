// draw.js v0.7 — Draw Pack: status draw, daily login 7 hari, 4 mekanik + campuran, reveal kartu.
// Peluang drop dan stok kartu ditentukan di SERVER (RPC open_pack). Mekanik di sini hanya animasi/interaksi.
(function () {
  const root = document.getElementById("draw");
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MECH = { swipe: "Swipe Pack", spin: "Spin Wheel", tap: "Tap Rush", hold: "Hold Charge", mix: "Campuran" };
  const HI = ["SR", "UR", "LGND", "MYTH"], COLORS = ["var(--accent)", "var(--pink)", "var(--blue)", "var(--mint)", "var(--violet)", "var(--lime)"];
  const reduced = () => localStorage.getItem("kv-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const sfx = (n, r, v) => window.KVSfx && KVSfx.play(n, r || 1, v || 1);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let S = { user: null, st: null, packs: [], sets: [], busy: false, tick: null }, started = false;

  // ---------- data ----------
  async function load() {
    const [st, pk, se] = await Promise.all([
      sb.rpc("get_draw_state"),
      sb.from("packs").select("*").eq("is_active", true).order("created_at"),
      sb.from("sets").select("id,name").eq("is_active", true),
    ]);
    if (st.error) { root.innerHTML = `<div class="card empty">${esc(KV.err(st.error))}</div>`; return false; }
    S.st = st.data; S.packs = pk.data || []; S.sets = se.data || [];
    render(); return true;
  }
  const draws = () => (S.st ? S.st.free_draws + S.st.bonus_draws : 0);
  const setName = (id) => (S.sets.find((s) => s.id === id) || {}).name || "Semua set";

  // ---------- tampilan utama ----------
  function render() {
    const st = S.st, left = draws();
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = i + 1, done = d <= st.stamped, now = st.can_claim && d === st.next_day;
      return `<div class="dr-day${done ? " done" : ""}${now ? " now" : ""}${d === 7 ? " big" : ""}"><small>Hari</small>${d}<small>+${d === 7 ? 2 : 1} draw</small></div>`;
    }).join("");
    const pips = Array.from({ length: 2 }, (_, i) => `<i class="${i < st.free_draws ? "on" : ""}"></i>`).join("") + Array.from({ length: Math.min(st.bonus_draws, 8) }, () => `<i class="bn"></i>`).join("");
    root.innerHTML =
      `<div class="dr-top"><div class="card dr-stat"><span class="eyebrow">Draw tersisa</span>` +
      `<div class="dr-big">${left}<small>${st.free_draws} gratis · ${st.bonus_draws} bonus</small></div><div class="dr-pips">${pips}</div>` +
      `<small class="muted" id="dr-cd">${st.next_refill_at ? "" : "Draw gratis penuh."}</small></div>` +
      `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:.6rem"><b>Login harian 7 hari</b>` +
      `<button class="btn lime sm" id="claim"${st.can_claim ? "" : " disabled"}>${st.can_claim ? "Klaim hari ini" : "Sudah diklaim"}</button></div><div class="dr-week">${days}</div></div></div>` +
      `<div class="sec-h"><h2>Pilih pack</h2><span class="cap">${S.packs.length}</span></div>` +
      (S.packs.length ? `<div class="dr-packs">${S.packs.map((p, i) =>
        `<div class="card dr-pack"><div class="dr-art" style="--c:${COLORS[i % COLORS.length]}">${esc(p.name)}</div><h3>${esc(p.name)}</h3>` +
        `<span class="cap">${esc(MECH[p.mechanic] || p.mechanic)}</span><small class="muted">${p.cards_per_pack} kartu · ${esc(p.set_id ? setName(p.set_id) : "Semua set")}</small>` +
        `<button class="btn" data-open="${p.id}"${left ? "" : " disabled"}>Buka · 1 draw</button></div>`).join("")}</div>` : `<div class="card empty">Belum ada pack aktif.</div>`);
    if ($("#claim")) $("#claim").onclick = claim;
    root.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openPack(S.packs.find((p) => p.id === b.dataset.open))));
    clearInterval(S.tick);
    if (st.next_refill_at) {
      const t = new Date(st.next_refill_at).getTime(), el = $("#dr-cd"), pad = (n) => String(n).padStart(2, "0");
      const upd = () => {
        const ms = t - Date.now();
        if (ms <= 0) { clearInterval(S.tick); load(); return; }
        const s = Math.floor(ms / 1000); el.textContent = `Isi ulang 1 draw dalam ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
      };
      upd(); S.tick = setInterval(upd, 1000);
    }
  }

  async function claim() {
    const b = $("#claim"); b.disabled = true;
    const { data, error } = await sb.rpc("claim_daily_login");
    if (error) { KV.toast(KV.err(error)); return load(); }
    KV.toast(`Hari ${data.day}: +${data.reward} draw`); confetti(40); await load();
  }

  // ---------- overlay ----------
  function overlay(title) {
    const ov = document.createElement("div");
    ov.className = "ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = `<button class="ibtn ov-x" aria-label="Lewati"><span class="xx"></span></button><h3>${esc(title)}</h3><p class="ov-sub"></p><div class="ov-stage"></div>`;
    document.body.appendChild(ov); document.body.style.overflow = "hidden";
    return { ov, stage: $(".ov-stage", ov), sub: (t) => ($(".ov-sub", ov).textContent = t), skip: $(".ov-x", ov), close() { ov.remove(); document.body.style.overflow = ""; } };
  }

  async function openPack(p) {
    if (!p || S.busy) return; S.busy = true;
    let again = false;
    try {
      const { data, error } = await sb.rpc("open_pack", { p_pack_id: p.id });
      if (error) { KV.toast(KV.err(error)); return; }
      const mech = p.mechanic === "mix" ? ["swipe", "spin", "tap", "hold"][Math.floor(Math.random() * 4)] : p.mechanic;
      const O = overlay(p.name);
      await playMech(O, mech, p);
      again = (await reveal(O, data.cards, p, data)) === "again";
      O.close();
    } finally { S.busy = false; await load(); }
    if (again) openPack(p);
  }

  // ---------- mekanik ----------
  function packEl(name) { return `<div class="pk" id="pk"><div class="pk-top" id="pkt"></div><div class="pk-body">${esc(name)}</div></div>`; }
  // Tiap mekanik mengembalikan fungsi batal. fin() dipanggil saat berhasil.
  const MECHS = {
    swipe(O, p, fin) {
      O.sub("Geser tombol hijau ke kanan untuk merobek pack");
      O.stage.innerHTML = packEl(p.name) + `<div class="trk" id="trk"><span>Geser untuk merobek</span><i id="hd"></i></div>`;
      const trk = $("#trk", O.stage), hd = $("#hd", O.stage), top = $("#pkt", O.stage);
      let down = false, pr = 0;
      const max = () => trk.clientWidth - hd.clientWidth - 6;
      const set = (v) => { pr = Math.max(0, Math.min(1, v)); hd.style.transform = `translateX(${pr * max()}px)`; top.style.transform = `rotate(${-pr * 22}deg) translateY(${-pr * 8}px)`; };
      const up = () => { if (!down) return; down = false; hd.style.transition = top.style.transition = "transform .2s"; if (pr < 0.93) set(0); };
      const mv = (e) => { if (!down) return; const r = trk.getBoundingClientRect(); set((e.clientX - r.left - hd.clientWidth / 2) / max()); if (pr > 0.93) { up(); sfx("pop", 1.2); fin(); } };
      hd.addEventListener("pointerdown", (e) => { down = true; hd.style.transition = top.style.transition = "none"; hd.setPointerCapture(e.pointerId); sfx("tap"); });
      hd.addEventListener("pointermove", mv); hd.addEventListener("pointerup", up); hd.addEventListener("pointercancel", up);
    },
    spin(O, p, fin) {
      O.sub("Ketuk atau sentil roda untuk memutar");
      O.stage.innerHTML = `<div style="position:relative"><div class="whl-p"></div><div class="whl" id="w"></div></div><button class="btn lime" id="go">Putar</button>`;
      const w = $("#w", O.stage), go = $("#go", O.stage); let spun = false, sx = 0, sy = 0;
      const spin = () => {
        if (spun) return; spun = true; go.disabled = true; sfx("bubble", 0.8);
        const turn = 1800 + Math.random() * 360; w.style.transition = reduced() ? "transform .3s" : "transform 3.4s cubic-bezier(.08,.7,.12,1)"; w.style.transform = `rotate(${turn}deg)`;
        let k = 0; const iv = setInterval(() => sfx("tap", Math.max(0.6, 1.6 - k++ * 0.04), 0.5), 140); setTimeout(() => clearInterval(iv), 3200);
        setTimeout(() => { sfx("pop", 1); fin(); }, reduced() ? 400 : 3600);
      };
      go.onclick = spin; w.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
      w.addEventListener("pointerup", (e) => { const d = Math.hypot(e.clientX - sx, e.clientY - sy); if (d > 10 || d < 4) spin(); });
    },
    tap(O, p, fin) {
      O.sub("Ketuk secepat mungkin sampai bar penuh");
      O.stage.innerHTML = packEl(p.name) + `<div class="bar2"><i id="b"></i></div><button class="bigbtn" id="t">TAP!</button>`;
      const b = $("#b", O.stage), t = $("#t", O.stage), pk = $("#pk", O.stage); let v = 0, last = performance.now(), raf, done = false;
      t.addEventListener("pointerdown", (e) => { e.preventDefault(); if (done) return; v = Math.min(100, v + 8); sfx("tap", 1 + v / 120, 0.8); pk.style.transform = `scale(${1 + Math.random() * 0.05}) rotate(${(Math.random() - 0.5) * 6}deg)`; });
      const loop = (n) => { const dt = (n - last) / 1000; last = n; v = Math.max(0, v - 16 * dt); b.style.width = v + "%"; if (v >= 100 && !done) { done = true; sfx("pop", 1.2); fin(); return; } raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
    },
    hold(O, p, fin) {
      O.sub("Tahan tombol sampai cincin penuh, jangan dilepas");
      O.stage.innerHTML = packEl(p.name) + `<div class="ring" id="r"><button class="bigbtn" id="h">TAHAN</button></div>`;
      const r = $("#r", O.stage), h = $("#h", O.stage), pk = $("#pk", O.stage); let v = 0, on = false, last = performance.now(), raf, done = false;
      const dn = (e) => { e.preventDefault(); on = true; h.classList.add("dn"); sfx("bubble", 0.9); }, up = () => { on = false; h.classList.remove("dn"); };
      h.addEventListener("pointerdown", dn); ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => h.addEventListener(ev, up)); h.oncontextmenu = (e) => e.preventDefault();
      const loop = (n) => { const dt = (n - last) / 1000; last = n; v = on ? Math.min(1, v + dt / 1.6) : Math.max(0, v - dt / 0.6); r.style.setProperty("--p", v * 360 + "deg"); pk.style.transform = on ? `translate(${(Math.random() - 0.5) * v * 6}px,${(Math.random() - 0.5) * v * 6}px)` : ""; if (v >= 1 && !done) { done = true; sfx("pop", 1.3); fin(); return; } raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
    },
  };
  function playMech(O, mech, p) {
    return new Promise((res) => {
      let cancel = () => {}, ended = false;
      const end = async () => { if (ended) return; ended = true; cancel(); if (!reduced()) { O.stage.classList.add("burst"); await wait(430); } res(); };
      O.skip.onclick = end;
      cancel = MECHS[mech](O, p, end) || cancel;
    });
  }

  // ---------- reveal ----------
  const face = (c) => (c.image_url ? `style="background-image:url('${esc(c.image_url)}')"` : "");
  const tag = (c) => `<span class="rc-tag${c.is_new ? "" : " dup"}">${c.is_new ? "BARU" : "x" + c.quantity}</span>`;
  // Resolve "again" bila pemain minta buka lagi, selain itu "close".
  function reveal(O, cards, p, info) {
    return new Promise((res) => {
      const n = cards.length, left = info.free_draws + info.bonus_draws; let i = 0, flipped = false;
      O.ov.querySelector("h3").textContent = "Buka kartu";
      O.stage.className = "ov-stage";
      O.stage.innerHTML = `<div class="rv-stack">` + cards.map((c, k) =>
        `<div class="rc" data-r="${esc(c.rarity)}" style="z-index:${n - k}"><div class="rc-in"><div class="rc-b"><img src="assets/logo.png" alt=""></div>` +
        `<div class="rc-f" ${face(c)}>${c.image_url ? "" : `<b style="margin:auto">${esc(c.name)}</b>`}<span class="rc-foil"></span>${tag(c)}` +
        `<div class="rc-t"><b>#${String(c.number).padStart(3, "0")} ${esc(c.name)}</b><span class="rar r-${esc(c.rarity)}">${esc(c.rarity)}</span></div></div></div></div>`).join("") + `</div>`;
      const els = [...O.stage.querySelectorAll(".rc")];
      const hint = () => O.sub(flipped ? (i < n - 1 ? "Ketuk untuk kartu berikutnya" : "Ketuk untuk melihat semua") : `Ketuk untuk membuka kartu ${i + 1}/${n}`);
      hint();
      const step = () => {
        if (!flipped) {
          const c = cards[i]; els[i].classList.add("flip"); flipped = true; hint();
          sfx(HI.includes(c.rarity) ? "pop" : "bubble", HI.includes(c.rarity) ? 0.8 : 1.1);
          if (HI.includes(c.rarity)) confetti(c.rarity === "MYTH" || c.rarity === "LGND" ? 120 : 60);
        } else {
          els[i].classList.add("gone"); i++; flipped = false; sfx("tap", 1.3, 0.8);
          if (i >= n) return summary(); hint();
        }
      };
      els.forEach((e) => (e.onclick = () => { if (e === els[i]) step(); }));
      O.skip.onclick = () => summary();
      function summary() {
        O.skip.hidden = true; O.ov.querySelector("h3").textContent = "Hasil draw"; O.sub(`Sisa draw: ${left}`);
        O.stage.innerHTML = `<div class="rv-sum">` + cards.map((c) => `<div class="mini" ${face(c)}>${tag(c)}<span class="rar r-${esc(c.rarity)}">${esc(c.rarity)}</span></div>`).join("") + `</div>` +
          `<div class="rv-act"><button class="btn lime" id="again"${left ? "" : " disabled"}>Buka lagi</button><button class="btn ghost" id="shut">Tutup</button></div>`;
        $("#again", O.stage).onclick = () => res("again");
        $("#shut", O.stage).onclick = () => res("close");
      }
    });
  }

  // ---------- confetti kecil (canvas sendiri, tanpa pustaka) ----------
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
    if (started) return; started = true; S.user = user;
    if (!user) { root.innerHTML = `<div class="card empty"><p>Masuk dulu untuk membuka pack. Kamu dapat 2 draw gratis per hari.</p><a class="btn lime" href="login.html">Masuk / Daftar</a></div>`; return; }
    load();
  }
  document.addEventListener("kv-auth", (e) => start(e.detail && e.detail.user));
  if (window.KVLayout && KVLayout.me) start(KVLayout.me.user);
})();
