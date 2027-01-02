// content.js v1.9.7: teks/ikon/kapsul kartu dan changelog yang bisa diedit dari Admin > Konten (tabel site_content).
(function () {
  window.KV = window.KV || {};
  if (KV.content) return;
  const C = (key, name, desc, icon, tag) => ({ key, name, desc, icon, tag });
  const DEF = [
    C("gallery", "Gallery", "Etalase karya desain Kazu.", "gallery", "Designer"),
    C("draw-pack", "Draw Pack", "Buka pack, kumpulkan kartu.", "cards", "Gacha"),
    C("book", "Book", "Binder koleksi kartumu.", "book", "Koleksi"),
    C("remove-bg", "Remove BG", "Hapus background gambar.", "tools", "IMAGE"),
    C("pose-prompt", "Pose Prompt", "Generator prompt pose karakter.", "tools", "PROMPT"),
    C("kazu-portfolio", "Kazu Portfolio", "", "gallery", "Portfolio"),
    C("hollow-night-camp", "Hollow Night Camp", "", "compass", "Komunitas"),
    C("kazu-profiles", "Kazu Profiles", "", "user", "Profil"),
  ];
  const ICONS = "home gallery games tools about settings user globe compass cards book discord youtube tiktok instagram x cart heart portal rank clock bell friend token dollar help search like triquetra laptop phone".split(" ");
  const slug = (t) => String(t).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const CK = "kv-content";
  let data = {}; try { data = JSON.parse(localStorage.getItem(CK) || "{}") || {}; } catch (e) {}
  const TOOL_DEF = [{ key: "remove-bg", href: "remove-bg", status: "on", color: "blue" }, { key: "pose-prompt", href: "", status: "soon", color: "mint" }];
  const tools = () => {
    const t = (data.cards || {})._tools || {};
    return { menu: Object.assign({ name: "Tools", icon: "tools", desc: "Mini-tools desain" }, t.menu), cats: t.cats || ["IMAGE", "VIDEO", "SOUND", "FILES", "PROMPT"], items: t.items || TOOL_DEF };
  };
  // kartu bawaan + tool tambahan dari admin
  const defs = () => DEF.concat(tools().items.filter((t) => !DEF.some((d) => d.key === t.key)).map((t) => C(t.key, t.key, "", "tools", "")));
  const href = (h) => (/^[a-z0-9-]+(#[\w-]*)?$/i.test(h || "") ? h : /^https:\/\//i.test(h || "") ? h : "");
  const node = (html) => { const t = document.createElement("template"); t.innerHTML = html; return t.content.firstChild; };
  const set = (el, k, v) => { if (el && el[k] !== v) el[k] = v; };
  const lum = (h) => [1, 3, 5].reduce((a, i, n) => a + (parseInt(h.slice(i, i + 2), 16) / 255) * [0.299, 0.587, 0.114][n], 0);
  // sidebar, bar bawah, topbar, dan halaman Tools mengikuti Tools Menu
  const applyNav = () => {
    const t = tools(), m = t.menu, icon = "ico i-" + (ICONS.includes(m.icon) ? m.icon : "tools");
    document.querySelectorAll('.sidebar a.nav-link[href="tools"], .bottombar a[href="tools"]').forEach((a) => {
      const span = a.querySelector("span:not(.ico)"), last = a.lastChild;
      if (span) set(span, "textContent", m.name); else if (last && last.nodeType === 3) set(last, "textContent", m.name);
      set(a.querySelector(".ico"), "className", icon);
    });
    if (/\/tools(\.html)?$/.test(location.pathname)) {
      set(document.querySelector(".tb-t b"), "textContent", m.name); set(document.querySelector(".tb-t small"), "textContent", m.desc); set(document.querySelector(".tb-ico .ico"), "className", icon);
    }
    const links = t.cats.map((c) => [c, "tools#" + slug(c)]), sig = JSON.stringify(links);
    if (window.KV_SUB) KV_SUB["tools.html"].splice(0, 99, ...links);
    const box = document.querySelector('.nav-grp[data-g="tools.html"] .nav-sub > div');
    if (box && box.dataset.sig !== sig) {
      box.dataset.sig = sig; box.textContent = "";
      links.forEach(([l, h]) => { const a = document.createElement("a"); a.href = a.dataset.h = h; a.textContent = l; box.appendChild(a); });
    }
  };
  const applyTools = () => {
    const t = tools(), onTools = /\/tools(\.html)?$/.test(location.pathname), home = document.getElementById("cards");
    const grid = onTools ? document.querySelector("main .grid") : home;
    if (!grid) return;
    t.items.forEach((it) => {
      let el = [...grid.querySelectorAll(".fcard")].find((x) => (x.dataset.kv || slug((x.querySelector("h3") || {}).textContent || "")) === it.key);
      if (!el) {
        el = node('<a class="fcard" data-c="tools"><span class="fc-ico"><span class="ico i-tools"></span></span><h3></h3><p></p><div class="fc-foot"><span>Buka</span><span class="go"><span class="ico i-arrow"></span></span></div></a>');
        el.dataset.kv = it.key; el.querySelector("h3").textContent = (merged(defs().find((d) => d.key === it.key))).name; grid.appendChild(el);
      }
      el.dataset.kv = it.key; el.dataset.tool = it.status;
      const hex = /^#[0-9a-f]{6}$/i.test(it.color) ? it.color : "";
      el.style.setProperty("--c", hex || "var(--" + (/^(blue|mint|pink|violet|accent|lime)$/.test(it.color) ? it.color : "blue") + ")");
      el.classList.toggle("kv-dark", !!hex && lum(hex) < 0.36);
      const h = href(it.href); el.setAttribute("href", h || "#"); if (/^https:/.test(h)) { el.target = "_blank"; el.rel = "noopener noreferrer"; }
      tierMark(el, it);
    });
    // tool tambahan yang sudah dihapus
    grid.querySelectorAll(".fcard[data-tool]").forEach((el) => { if (!t.items.some((i) => i.key === el.dataset.kv)) el.remove(); });
    onTools ? filterTools(grid, t) : filterHome(grid, t);
  };
  // baris sub-menu bergaya tab Home (bisa digeser), dengan jumlah tool per sub-menu
  const counts = (t) => {
    const live = t.items.filter((i) => i.status !== "off").map((i) => { const d = defs().find((x) => x.key === i.key); return slug((d && merged(d).tag) || ""); });
    return [["", "Semua", live.length], ...t.cats.map((c) => [slug(c), c, live.filter((x) => x === slug(c)).length])];
  };
  const subBar = (bar, t, now, asLink) => {
    const list = counts(t), sig = JSON.stringify([list, now]);
    if (bar.dataset.sig === sig) return;
    bar.dataset.sig = sig; const x = bar.scrollLeft; bar.textContent = "";
    list.forEach(([k, l]) => {
      const a = document.createElement(asLink ? "a" : "button");
      asLink ? (a.href = "tools#" + k) : (a.type = "button");
      a.dataset.k = k; a.className = k === now ? "on" : ""; a.append(l);
      bar.appendChild(a);
    });
    bar.scrollLeft = x; const on = bar.querySelector(".on");
    if (on && (on.offsetLeft < bar.scrollLeft || on.offsetLeft + on.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = on.offsetLeft - 12;
  };
  const inCat = (el, now) => { const d = defs().find((x) => x.key === el.dataset.kv); return !now || !!(d && slug(merged(d).tag || "") === now); };
  const filterTools = (grid, t) => {
    let bar = document.getElementById("kv-cats");
    if (!bar) {
      const head = node('<div class="sec-h"><h2>Menu <small id="kv-mn">&bull; Semua</small></h2><span class="cap" id="kv-cap"></span></div>');
      bar = node('<div class="seg tabs kv-sub" id="kv-cats"></div>'); grid.before(head, bar);
      bar.after(node('<div class="card empty" id="kv-none" hidden>Belum ada tool di sub-menu ini.</div>'));
    }
    // urutan mengikuti Tools Menu (hanya dipindah bila berbeda, agar observer tidak berputar)
    const want = t.items.map((i) => i.key).join(), have = [...grid.querySelectorAll(".fcard[data-tool]")];
    if (have.map((e) => e.dataset.kv).join() !== want) t.items.forEach((i) => { const e = have.find((x) => x.dataset.kv === i.key); if (e) grid.appendChild(e); });
    const now = decodeURIComponent(location.hash.slice(1));
    subBar(bar, t, now, true);
    let n = 0;
    grid.querySelectorAll(".fcard").forEach((el) => { const show = inCat(el, now); el.classList.toggle("kv-cat-off", !show); if (show && el.dataset.tool !== "off") n++; });
    const c = t.cats.find((x) => slug(x) === now);
    set(document.getElementById("kv-mn"), "textContent", "\u2022 " + (c || "Semua")); set(document.getElementById("kv-cap"), "textContent", n + " item");
    set(document.getElementById("kv-none"), "hidden", n > 0);
  };
  // Home: sub-menu muncul di bawah tab saat tab Tools dipilih
  let homeCat = "";
  const filterHome = (grid, t) => {
    const tabs = document.getElementById("tabs"); if (!tabs) return;
    let bar = document.getElementById("kv-home-sub");
    if (!bar) {
      bar = node('<div class="seg tabs kv-sub" id="kv-home-sub" hidden></div>'); tabs.after(bar);
      bar.onclick = (e) => { const b = e.target.closest("button"); if (b) { homeCat = b.dataset.k; apply(); } };
      tabs.addEventListener("click", () => { homeCat = ""; apply(); });
    }
    const open = !!tabs.querySelector('button.on[data-c="tools"]');
    set(bar, "hidden", !open);
    grid.querySelectorAll('.fcard[data-c="tools"]').forEach((el) => el.classList.toggle("kv-cat-off", open && !inCat(el, homeCat)));
    const all = [...grid.querySelectorAll(".fcard")].filter((el) => !el.hidden && el.dataset.tool !== "off" && !el.classList.contains("kv-cat-off"));
    set(document.getElementById("mn-cap"), "textContent", all.length + " item");
    if (!open) return;
    subBar(bar, t, homeCat, false);
    const act = tabs.querySelector("button.on"); if (act && act.offsetLeft + act.offsetWidth > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = act.offsetLeft;
    const c = t.cats.find((x) => slug(x) === homeCat);
    set(document.getElementById("mn-sub"), "textContent", "\u2022 Tools" + (c ? " \u00b7 " + c : ""));
  };
  const NEED = { premium: 1, legend: 2 }, TIER = ["", "Premium", "Legend"];
  // null = akun belum selesai diperiksa
  const rank = () => {
    const me = window.KVLayout && KVLayout.me; if (!me) return null;
    const p = me.profile; if (!me.user || !p) return 0;
    if (p.role === "admin") return 2;
    const t = KV.tierOf ? KV.tierOf(p) : p.tier; return t === "legend" ? 2 : t === "premium" || t === "vip" ? 1 : 0;
  };
  const upsell = (need, page) => {
    if (document.getElementById("kv-lock")) return;
    const o = node(`<div id="kv-lock" role="dialog" aria-modal="true" aria-labelledby="kv-lock-h"><div class="card kv-lock ${need === 2 ? "l" : "p"}"><span class="kv-lock-i" aria-hidden="true"><i></i></span><h3 id="kv-lock-h">Khusus Tier ${TIER[need]}</h3><p>Upgrade ke Tier ${TIER[need]} dulu untuk memakai tool ini.</p><a class="btn lime" href="tierlist#${TIER[need].toLowerCase()}">Upgrade ke ${TIER[need]}</a>${window.KVLayout && KVLayout.me && !KVLayout.me.user ? '<a class="btn" href="login">Sudah punya? Masuk</a>' : ""}<button type="button" class="btn ghost">${page ? "Kembali ke Tools" : "Nanti saja"}</button></div></div>`);
    const close = () => { if (page) location.href = "tools"; else o.remove(); };
    o.onclick = (e) => { if ((!page && e.target === o) || e.target.closest("button")) close(); };
    o.onkeydown = (e) => { if (e.key === "Escape") close(); };
    document.body.appendChild(o); o.querySelector("a").focus();
    const m = document.querySelector("main"); if (page && m) m.inert = true;
  };
  // halaman tool yang dibuka langsung lewat alamat juga dijaga
  const gate = () => {
    const here = location.pathname.split("/").pop().replace(/\.html$/, ""), r = rank(); if (!here || here === "tools" || r === null) return;
    const it = tools().items.find((i) => i.href === here); if (it && (NEED[it.tier] || 0) > r) upsell(NEED[it.tier], true);
  };
  const tierMark = (el, it) => {
    const need = NEED[it.tier] || 0, label = el.querySelector(".fc-foot > span"), r = rank();
    if (need) el.dataset.need = need; else delete el.dataset.need;
    label.className = need ? "kv-tier " + (need === 2 ? "l" : "p") + (r !== null && r < need ? " locked" : "") : "";
    set(label, "textContent", need ? TIER[need] : it.status === "soon" ? "Segera" : "Buka");
  };
  const merged = (d) => Object.assign({}, d, (data.cards || {})[d.key]);
  const vnum = (v) => String(v).replace(/^v/, "").split(".").reduce((a, n, i) => a + (+n || 0) / Math.pow(1000, i), 0);
  // bawaan dari js/changelog.js + tambahan/ubahan admin - yang dihapus admin
  const changelog = () => {
    const o = data.changelog || {}, m = new Map((window.KV_CHANGELOG || []).map((x) => [x.v, x]));
    (o.items || []).forEach((x) => m.set(x.v, x));
    (o.del || []).forEach((v) => m.delete(v));
    return [...m.values()].sort((a, b) => vnum(b.v) - vnum(a.v));
  };
  const apply = () => {
    applyNav(); applyTools();
    document.querySelectorAll("main .fcard, main .pt").forEach((el) => {
      const h = el.querySelector("h3, div>b"); if (!h) return;
      if (!el.dataset.kv) el.dataset.kv = slug(h.textContent);
      const def = defs().find((d) => d.key === el.dataset.kv); if (!def) return;
      const c = merged(def), sig = JSON.stringify(c); if (el.dataset.kvs === sig) return; el.dataset.kvs = sig;
      h.textContent = c.name;
      const p = el.querySelector("p"); if (p) p.textContent = c.desc;
      const i = el.querySelector(".fc-ico .ico, .pt-i .ico"); if (i && ICONS.includes(c.icon)) i.className = "ico i-" + c.icon;
      let t = el.querySelector(".kv-tag");
      if (!t) { t = document.createElement("span"); t.className = "kv-tag"; (el.classList.contains("pt") ? h.parentNode : el).appendChild(t); }
      t.textContent = c.tag || ""; t.hidden = !c.tag;
    });
  };
  const load = async () => {
    if (!window.sb) return false;
    const { data: rows, error } = await window.sb.from("site_content").select("key,data");
    if (error) return error;
    data = {}; rows.forEach((r) => (data[r.key] = r.data));
    try { localStorage.setItem(CK, JSON.stringify(data)); } catch (e) {}
    apply(); document.dispatchEvent(new Event("kv-content"));
    return null;
  };
  const save = async (key, value) => {
    const { error } = await window.sb.from("site_content").upsert({ key, data: value, updated_at: new Date().toISOString() });
    if (error) throw error;
    data[key] = value; try { localStorage.setItem(CK, JSON.stringify(data)); } catch (e) {}
  };
  KV.content = { DEF, ICONS, tools, defs, slug, merged, changelog, load, save, raw: (k) => data[k] || {} };
  const boot = () => {
    apply(); const main = document.querySelector("main");
    if (main) new MutationObserver(apply).observe(main, { childList: true, subtree: true });
    addEventListener("hashchange", apply); setTimeout(apply, 0); addEventListener("load", apply);
    document.addEventListener("click", (e) => {
      const c = e.target.closest(".fcard[data-need]"); if (!c || e.target.closest(".kv-fav")) return;
      const r = rank(); if (r !== null && r >= +c.dataset.need) return;
      e.preventDefault(); e.stopPropagation(); r === null ? KV.toast("Memeriksa akun, coba lagi sebentar.") : upsell(+c.dataset.need);
    }, true);
    const recheck = () => { apply(); gate(); };
    document.addEventListener("kv-auth", recheck); document.addEventListener("kv-content", recheck); recheck();
    document.addEventListener("click", (e) => { if (e.target.closest('.fcard[data-tool="soon"]')) { e.preventDefault(); KV.toast("Segera hadir."); } });
    KV.content.ready = load().catch((e) => e);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
