// SFX UI: pop / tap / bubble. WebAudio, variasi pitch acak, bisa dimatikan di Settings.
(function () {
  const files = { pop: "assets/sfx/pop.mp3", tap: "assets/sfx/tap.mp3", bubble: "assets/sfx/bubble.mp3",
    // v0.8: suara buka pack
    packfly: "assets/sfx/packfly.mp3", hand: "assets/sfx/hand.mp3", packopen: "assets/sfx/packopen.mp3", newcard: "assets/sfx/newcard.mp3", cardraw: "assets/sfx/cardraw.mp3", cardslide: "assets/sfx/cardslide.mp3", cardreveal: "assets/sfx/cardreveal.mp3" };
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  let ctx, bufs = {}, last = 0, unlocked = false;
  const on = () => localStorage.getItem("kv-sfx") !== "off";
  const vol = () => (parseFloat(localStorage.getItem("kv-sfx-vol")) || 0.6);

  async function load() {
    ctx = ctx || new AC();
    await Promise.all(Object.entries(files).map(async ([k, u]) => {
      if (bufs[k]) return;
      try { bufs[k] = await ctx.decodeAudioData(await (await fetch(u)).arrayBuffer()); } catch (e) {}
    }));
  }
  // rate = basis pitch, jitter = variasi acak, v = volume relatif
  function play(name, rate = 1, v = 1, jitter = 0.07) {
    if (!on() || !unlocked || !ctx || !bufs[name]) return;
    if (ctx.state === "suspended") ctx.resume();
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = bufs[name];
    s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jitter);
    g.gain.value = Math.min(1, vol() * v);
    s.connect(g).connect(ctx.destination);
    s.start();
    return s;
  }
  const rules = [ // urutan = prioritas
    [".seg button,.mi[data-side]", "bubble", 1.15, 1],
    [".btn,.go,.fcard,button", "pop", 1, 1],
    [".nav-link,.bottombar a,.ibtn,.brand,.site-footer a,.mi", "tap", 1, 0.9],
  ];
  function hit(e) {
    const t = e.target.closest && e.target.closest("a,button,.tab,.fcard,select,summary,[role=button]");
    if (!t) return;
    if (t.matches("select")) return play("bubble", 0.95, 0.8);
    for (const [sel, n, r, v] of rules) if (t.matches(sel) || t.closest(sel)) return play(n, r, v);
    play("tap");
  }
    document.addEventListener("pointerdown", (e) => { unlocked = true; if (!ctx || ctx.state === "suspended") load().then(() => { ctx.resume(); hit(e); }); else hit(e); }, true);
  document.addEventListener("click", (e) => { if (e.detail === 0) hit(e); }, true); // keyboard
  document.addEventListener("change", (e) => { if (e.target.matches("select,input[type=checkbox]")) play("bubble", 1.2, 0.8); });
  // hover halus di desktop
  if (matchMedia("(hover:hover)").matches)
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest && e.target.closest(".fcard,.nav-link,.btn");
      const now = performance.now();
      if (t && !t.contains(e.relatedTarget) && now - last > 90) { last = now; play("tap", 1.5, 0.22, 0.12); }
    });
  // toast muncul -> bubble
  new MutationObserver((m) => m.forEach((r) => r.addedNodes.forEach((n) => n.classList && n.classList.contains("toast") && play("bubble", 1, 1))))
    .observe(document.documentElement, { childList: true, subtree: true });
  window.KVSfx = { play, enabled: on };
  if (on()) load();
})();
