// Jam kertas retro (flip clock) yang menggantung di bawah topbar. Waktu mengikuti perangkat.
(function () {
  let el, btn, cells = [], timer, on = false, inited = false;
  const ls = localStorage;
  const reduce = () => ls.getItem("kv-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;
  const tf = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const df = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });
  const zf = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" });

  function cell(cls) {
    const d = document.createElement("div");
    d.className = "d " + cls; d._v = null;
    d.innerHTML = '<div class="u"><b></b></div><div class="l"><b></b></div><div class="fu"><b></b></div><div class="fl"><b></b></div>';
    return d;
  }
  function put(d, v, anim) {
    if (d._v === v) return;
    const old = d._v, [u, l, fu, fl] = d.children, t = (e, x) => (e.firstChild.textContent = x);
    d._v = v;
    if (old == null || !anim) { [u, l, fu, fl].forEach((e) => t(e, v)); return; }
    t(u, v); t(fu, old); t(fl, v);
    d.classList.remove("flip"); void d.offsetWidth; d.classList.add("flip");
    setTimeout(() => { t(l, v); t(fu, v); d.classList.remove("flip"); }, 400);
  }
  function build() {
    el.innerHTML =
      '<div class="swg"><svg class="ropes" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M50 0L13 34M50 0L87 34" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<path d="M50 0L13 34M50 0L87 34" fill="none" stroke="#d9b36c" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="board"><i class="eye l"></i><i class="eye r"></i>' +
      '<div class="clk-top"><span id="clk-tz"></span><span id="clk-per"></span></div><div class="clk-row"></div><div class="clk-date" id="clk-date"></div></div></div>';
    const row = el.querySelector(".clk-row");
    cells = ["h", "h", "m", "m", "s", "s"].map((c) => cell(c));
    cells.forEach((c, i) => { if (i && i % 2 === 0) row.insertAdjacentHTML("beforeend", '<span class="colon"></span>'); row.appendChild(c); });
  }
  function tick(first) {
    const now = new Date(), P = {};
    tf.formatToParts(now).forEach((p) => (P[p.type] = p.value));
    const v = [P.hour, P.minute, P.second].join("").split("");
    const anim = !first && !reduce();
    cells.forEach((c, i) => put(c, v[i] || "0", anim));
    el.querySelector("#clk-per").textContent = P.dayPeriod || "24H";
    el.querySelector("#clk-date").textContent = df.format(now);
    el.querySelector("#clk-tz").textContent = (zf.formatToParts(now).find((p) => p.type === "timeZoneName") || {}).value || "";
    clearTimeout(timer);
    if (on && !document.hidden) timer = setTimeout(() => tick(false), 1000 - (Date.now() % 1000) + 8);
  }
  function show(drop) {
    on = true; el.hidden = false;
    el.className = "clock " + (drop && !reduce() ? "in" : "static");
    tick(true); sync();
  }
  function hide() {
    on = false; clearTimeout(timer);
    el.className = "clock out";
    setTimeout(() => { if (!on) el.hidden = true; }, reduce() ? 0 : 720);
    sync();
  }
  function sync() { btn.setAttribute("aria-pressed", on); btn.setAttribute("aria-label", on ? "Sembunyikan jam" : "Tampilkan jam"); btn.classList.toggle("on", on); }
  function init() {
    if (inited) return; el = document.getElementById("clock"); btn = document.getElementById("clk-btn");
    if (!el || !btn) return; inited = true; build();
    btn.onclick = () => { const v = !on; ls.setItem("kv-clock", v ? "on" : "off"); v ? show(true) : hide(); };
    document.addEventListener("visibilitychange", () => { if (on && !document.hidden) tick(false); });
    const pref = ls.getItem("kv-clock");
    if (pref === "off") sync(); else show(pref === null); // pertama kali: jatuh dari topbar
  }
  window.KVClock = { init };
  if (window.KVLayout && KVLayout.mounted) init();
})();
