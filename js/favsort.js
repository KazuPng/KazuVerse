// favsort.js v1.9.9: favorit (bintang) dan urutan kartu menu di Home, Tools, dan Games. Tersimpan di perangkat ini.
(function () {
  window.KV = window.KV || {};
  if (KV.favsort) return; KV.favsort = 1;
  const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
  const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const favs = () => { try { const a = JSON.parse(get("kv-fav", "[]")); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const SORT = [["", "Bawaan"], ["az", "Nama A–Z"], ["za", "Nama Z–A"], ["tag", "Per tag"], ["ready", "Siap dipakai dulu"], ["free", "Hanya Free"], ["premium", "Hanya Premium"], ["legend", "Hanya Legend"]];
  const slug = (t) => String(t).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const name = (el) => ((el.querySelector("h3") || {}).textContent || "").trim();
  const key = (el) => el.dataset.kv || (el.dataset.kv = slug(name(el)));
  const grid = () => (page === "index" ? document.getElementById("cards") : page === "tools" || page === "games" ? document.querySelector("main .grid") : null);
  const calm = () => document.documentElement.getAttribute("data-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;

  function filter() {
    const g = grid(), inp = document.querySelector("#kv-find input"); if (!g || !inp) return;
    const s = inp.value.trim().toLowerCase(), only = { free: 0, premium: 1, legend: 2 }[get("kv-sort", "")]; let n = 0;
    g.querySelectorAll(":scope > .fcard").forEach((el) => {
      const text = [name(el), (el.querySelector("p") || {}).textContent, (el.querySelector(".kv-tag") || {}).textContent].join(" ").toLowerCase(), hit = (!s || text.includes(s)) && (only === undefined || +(el.dataset.need || 0) === only);
      el.classList.toggle("kv-q-off", !hit);
      if (hit && !el.hidden && !el.classList.contains("kv-cat-off") && el.dataset.tool !== "off") n++;
    });
    const none = document.getElementById("kv-noq"); if (none) none.hidden = (!s && only === undefined) || n > 0;
  }
  function arrange(anim) {
    const g = grid(); if (!g) return;
    const cards = [...g.querySelectorAll(":scope > .fcard")], on = get("kv-favon") === "1", mode = get("kv-sort", ""), f = favs();
    const tag = (el) => ((el.querySelector(".kv-tag") || {}).textContent || "~");
    const cmp = { az: (a, b) => name(a).localeCompare(name(b)), za: (a, b) => name(b).localeCompare(name(a)), tag: (a, b) => tag(a).localeCompare(tag(b)), ready: (a, b) => (a.dataset.tool === "soon") - (b.dataset.tool === "soon") }[mode];
    const sorted = cards.slice().sort((a, b) => (on ? f.includes(key(b)) - f.includes(key(a)) : 0) || (cmp ? cmp(a, b) : 0) || cards.indexOf(a) - cards.indexOf(b));
    // FLIP: catat posisi lama, ubah urutan, lalu geser halus ke posisi baru
    const old = anim && !calm() ? cards.map((el) => el.getBoundingClientRect()) : null;
    sorted.forEach((el, i) => { if (el.style.order !== String(i)) el.style.order = i; });
    if (old) cards.forEach((el, i) => { const n = el.getBoundingClientRect(), dx = old[i].left - n.left, dy = old[i].top - n.top; if ((dx || dy) && n.width) el.animate([{ translate: dx + "px " + dy + "px" }, { translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.3,1.15,.4,1)" }); });
    cards.forEach((el) => {
      const b = el.querySelector(".kv-fav"); if (!b) return;
      const is = f.includes(key(el)), label = (is ? "Hapus " : "Tambah ") + name(el) + (is ? " dari favorit" : " ke favorit");
      b.classList.toggle("on", is); if (b.title !== label) { b.title = label; b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", is); }
    });
    const t = document.getElementById("kv-favon");
    if (t) { t.setAttribute("aria-pressed", on); t.classList.toggle("on", on); }
    const s = document.getElementById("kv-sort");
    if (s) { s.classList.toggle("on", !!mode); const lb = s.querySelector(".kv-sb span"), txt = mode ? (SORT.find((x) => x[0] === mode) || SORT[0])[1] : "Urutkan"; if (lb.textContent !== txt) lb.textContent = txt; /* ubah hanya bila beda, agar observer tidak berputar */ s.querySelectorAll("[data-s]").forEach((x) => x.classList.toggle("on", x.dataset.s === mode)); }
  }
  function stars() {
    const g = grid(); if (!g) return;
    g.querySelectorAll(":scope > .fcard").forEach((el) => {
      if (el.querySelector(".kv-fav")) return;
      const go = el.querySelector(".fc-foot .go"); if (!go) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "kv-fav"; b.innerHTML = '<i></i><i></i>'; go.before(b);
      b.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        const a = favs(), k = key(el), add = !a.includes(k);
        put("kv-fav", JSON.stringify(add ? [...a, k] : a.filter((x) => x !== k)));
        arrange(true);
        if (add && !calm()) b.animate([{ scale: 1 }, { scale: 1.45 }, { scale: 1 }], { duration: 320 });
      };
    });
  }
  // tombol di samping jumlah item
  function tools() {
    if (document.getElementById("kv-favon")) return;
    const g = grid(); if (!g) return;
    if (page === "tools" && !document.getElementById("kv-cats")) return; // tunggu sub-menu terpasang
    const box = document.createElement("div"); box.className = "kv-tools";
    box.innerHTML = '<div class="kv-find" id="kv-find"><button type="button" class="kv-fb" aria-label="Cari menu" title="Cari menu" aria-expanded="false"><span class="ico i-search" aria-hidden="true"></span></button><input type="search" maxlength="30" placeholder="Cari menu..." aria-label="Cari menu" tabindex="-1" autocomplete="off"><button type="button" class="kv-fx" aria-label="Tutup pencarian" tabindex="-1">&times;</button></div>' +
      '<button type="button" id="kv-favon" aria-label="Dahulukan favorit" title="Dahulukan favorit"><i></i><i></i></button>' +
      '<div class="kv-sort" id="kv-sort"><button type="button" class="kv-sb" aria-label="Urutkan" title="Urutkan" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16m0 0-4-4m4 4 4-4M17 20V4m0 0-4 4m4-4 4 4"/></svg><span>Urutkan</span></button><div class="kv-sm" hidden><b>Urutkan</b>' +
      SORT.map(([v, l]) => `<button type="button" data-s="${v}">${l}</button>`).join("") + "</div></div>";
    g.before(box);
    const none = document.createElement("div"); none.className = "card empty"; none.id = "kv-noq"; none.hidden = true; none.textContent = "Menu tidak ditemukan."; g.after(none);
    const find = box.querySelector("#kv-find"), fb = find.querySelector(".kv-fb"), q = find.querySelector("input"), fx = find.querySelector(".kv-fx");
    const open = (v) => {
      const from = find.getBoundingClientRect().width;
      find.classList.toggle("open", v); box.classList.toggle("finding", v); fb.setAttribute("aria-expanded", v); q.tabIndex = fx.tabIndex = v ? 0 : -1;
      if (v) q.focus(); else { q.value = ""; filter(); q.blur(); }
      const to = find.getBoundingClientRect().width;
      if (!calm() && from !== to) find.animate([{ width: from + "px", flexBasis: from + "px", flexGrow: 0 }, { width: to + "px", flexBasis: to + "px", flexGrow: 0 }], { duration: 620, easing: "cubic-bezier(.34,1.56,.64,1)" });
    };
    fb.onclick = () => (find.classList.contains("open") ? q.focus() : open(true));
    fx.onclick = () => open(false);
    q.oninput = () => filter();
    q.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); open(false); fb.focus(); } };
    q.onblur = (e) => { if (!q.value && !find.contains(e.relatedTarget)) open(false); };
    const menu = box.querySelector(".kv-sm"), sb = box.querySelector(".kv-sb");
    const show = (v) => { menu.hidden = !v; sb.setAttribute("aria-expanded", v); };
    box.querySelector("#kv-favon").onclick = () => {
      const on = get("kv-favon") !== "1"; put("kv-favon", on ? "1" : "0"); arrange(true);
      if (on && !favs().length && KV.toast) KV.toast("Tekan bintang di kartu untuk menambah favorit.");
    };
    sb.onclick = () => show(menu.hidden);
    menu.onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) { put("kv-sort", b.dataset.s); show(false); arrange(true); filter(); } };
    document.addEventListener("click", (e) => { if (!e.composedPath().includes(box)) show(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") show(false); });
  }
  const run = () => { stars(); tools(); arrange(false); filter(); };
  const boot = () => { const m = document.querySelector("main"); if (!m) return; m.addEventListener("click", () => setTimeout(filter, 0)); run(); new MutationObserver(run).observe(m, { childList: true, subtree: true }); addEventListener("load", run); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
