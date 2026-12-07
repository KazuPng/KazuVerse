// v1.9.3: Gallery publik. Grid poster murni (tanpa teks), klik poster membuka lightbox dengan kapsul info berwarna.
// Fitur: cari, album, urut (Pilihan Kazu, Terpopuler, Terbaru, Terlama, A-Z), suka (butuh login, 1 akun = 1 suka per karya).
// Kelola karya (upload, edit, hapus, publish) kini di Admin Dashboard > Gallery (js/gal-admin.js). Gambar lewat canvas (js/gal-core.js).
(function () {
  const $ = (s, r = document) => r.querySelector(s), esc = (t) => KV.esc(t), G = window.KVGal;
  let items = [], liked = new Set(), me = null, isOwner = false, album = "";
  const busy = new Set();

  G.shield(document.body);
  document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && /^[sp]$/i.test(e.key) && $(".gl-lb")) e.preventDefault(); });

  // ---------- muat ----------
  async function load() {
    $("#gl-grid").innerHTML = KV.skel("card", 4);
    const { data, error } = await sb.from("gallery_items").select("*").eq("status", "published").order("sort_order").order("created_at", { ascending: false }).limit(600);
    if (error) { $("#gl-grid").innerHTML = `<div class="card empty"><p>${esc(G.sqlHint(error, "supabase_v1.9.2.sql"))}</p></div>`; return; }
    items = data || [];
    if (me) { const r = await sb.from("gallery_likes").select("item_id"); liked = new Set(r.error ? [] : (r.data || []).map((x) => x.item_id)); } else liked = new Set();
    render();
  }
  const likes = (i) => i.like_count | 0;
  function view() {
    const q = $("#gl-q").value.trim().toLowerCase(), s = $("#gl-sort").value;
    const l = items.filter((i) => (!album || i.album === album) && (!q || [i.title, i.description, i.album, ...(i.tags || [])].join(" ").toLowerCase().includes(q)));
    const byNew = (a, b) => b.created_at.localeCompare(a.created_at);
    if (s === "pop") l.sort((a, b) => likes(b) - likes(a) || byNew(a, b));
    else if (s === "new") l.sort(byNew);
    else if (s === "old") l.sort((a, b) => a.created_at.localeCompare(b.created_at));
    else if (s === "az") l.sort((a, b) => a.title.localeCompare(b.title));
    else l.sort((a, b) => (b.featured - a.featured) || (a.sort_order - b.sort_order) || byNew(a, b));
    return l;
  }
  function render() {
    const l = view(), albums = [...new Set(items.map((i) => i.album).filter(Boolean))].sort();
    $("#gl-albums").innerHTML = albums.length ? `<button data-a="" class="${album ? "" : "on"}">Semua</button>` + albums.map((a) => `<button data-a="${esc(a)}" class="${album === a ? "on" : ""}">${esc(a)}</button>`).join("") : "";
    $("#gl-count").textContent = l.length + " karya";
    $("#gl-grid").innerHTML = l.map((i) => `<figure class="gl-it" data-id="${i.id}" tabindex="0" role="button" aria-label="Buka ${esc(i.title)}">${i.featured ? '<i class="gl-star" aria-hidden="true"><span class="ico i-rank"></span></i>' : ""}${G.canvas(i)}</figure>`).join("");
    G.watch($("#gl-grid"));
    $("#gl-empty").classList.toggle("hidden", !!l.length);
  }

  // ---------- suka ----------
  async function toggleLike(id) {
    if (!me) { KV.toast("Masuk dulu untuk menyukai karya."); setTimeout(() => { location.href = "login"; }, 1100); return; }
    const i = items.find((x) => x.id === id); if (!i || busy.has(id)) return;
    busy.add(id); const was = liked.has(id), n0 = likes(i);
    was ? liked.delete(id) : liked.add(id); i.like_count = Math.max(0, n0 + (was ? -1 : 1)); syncLike(id, true);
    const { data, error } = await sb.rpc("gal_toggle_like", { p_id: id });
    busy.delete(id);
    if (error) { was ? liked.add(id) : liked.delete(id); i.like_count = n0; syncLike(id); KV.toast(G.sqlHint(error, "supabase_v1.9.3.sql", "fitur suka")); return; }
    if (data) { data.liked ? liked.add(id) : liked.delete(id); i.like_count = data.count | 0; }
    syncLike(id);
  }
  function syncLike(id, pop) {
    const i = items.find((x) => x.id === id), b = $(`.gl-lb .gl-like[data-id="${id}"]`); if (!i || !b) return;
    b.classList.toggle("on", liked.has(id)); b.setAttribute("aria-pressed", liked.has(id)); $("b", b).textContent = G.fmtN(likes(i));
    if (pop) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
  }

  // ---------- lightbox ----------
  function open(id) {
    const l = view(); let k = l.findIndex((i) => i.id === id); if (k < 0) return;
    const ov = document.createElement("div"); ov.className = "gl-lb gl-prot"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    G.shield(ov); document.body.appendChild(ov); document.documentElement.classList.add("gm-lock");
    let tx = 0;
    const fit = () => { const c = $("canvas", ov); if (c) ov.style.setProperty("--iw", Math.round(c.getBoundingClientRect().width) + "px"); };
    window.addEventListener("resize", fit);
    const show = () => {
      const i = l[k], sw = (i.colors || []).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).map((c) => `<button type="button" class="lb-sw" data-hex="${esc(c)}" style="background:${esc(c)}" title="Salin ${esc(c)}" aria-label="Salin warna ${esc(c)}"></button>`).join("");
      ov.innerHTML = `<div class="lb-top"><span class="lb-pos">${k + 1} / ${l.length}</span><button class="ibtn x" type="button" aria-label="Tutup"><span class="xx"></span></button></div>` +
        `<button class="ibtn nv p" type="button" aria-label="Sebelumnya"><span class="ico i-arrow r180"></span></button><button class="ibtn nv n" type="button" aria-label="Berikutnya"><span class="ico i-arrow"></span></button>` +
        `<span class="gl-img"><canvas></canvas></span>` +
        `<div class="lb-dock"><div class="lb-row"><h3>${esc(i.title)}</h3><button class="gl-like${liked.has(i.id) ? " on" : ""}" data-id="${i.id}" type="button" aria-pressed="${liked.has(i.id)}" aria-label="Suka"><span class="ico i-like"></span><b>${G.fmtN(likes(i))}</b></button></div>` +
        (i.description ? `<p class="lb-desc">${esc(i.description)}</p>` : "") +
        `<div class="lb-tags">${i.album ? `<span class="lb-pill alb">${esc(i.album)}</span>` : ""}${(i.tags || []).map((t) => `<span class="lb-pill" style="--c:${G.colorOf(t)}">#${esc(t)}</span>`).join("")}</div>` +
        `<div class="lb-meta">${sw ? `<span class="lb-pal">${sw}</span>` : ""}<span class="lb-dim">${i.width || "?"} × ${i.height || "?"}</span></div></div>`;
      const cvs = $("canvas", ov); G.paint(cvs, i.image_path, true).then(fit);
    };
    const go = (d) => { k = (k + d + l.length) % l.length; show(); };
    const close = () => { ov.remove(); document.documentElement.classList.remove("gm-lock"); document.removeEventListener("keydown", key); window.removeEventListener("resize", fit); if ($("#gl-sort").value === "pop") render(); };
    const key = (e) => { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1); };
    document.addEventListener("keydown", key);
    ov.onclick = (e) => {
      const lk = e.target.closest(".gl-like"), sw = e.target.closest(".lb-sw");
      if (lk) toggleLike(lk.dataset.id);
      else if (sw) { try { navigator.clipboard.writeText(sw.dataset.hex).then(() => KV.toast("Warna " + sw.dataset.hex + " disalin."), () => KV.toast(sw.dataset.hex)); } catch (x) { KV.toast(sw.dataset.hex); } }
      else if (e.target.closest(".x") || e.target === ov) close();
      else if (e.target.closest(".p")) go(-1);
      else if (e.target.closest(".n")) go(1);
    };
    ov.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener("touchend", (e) => { if (e.target.closest(".lb-dock,.ibtn")) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 60) go(d > 0 ? -1 : 1); });
    show();
  }

  // ---------- event ----------
  const act = (e) => { const f = e.target.closest(".gl-it"); if (f) open(f.dataset.id); };
  $("#gl-grid").addEventListener("click", act);
  $("#gl-grid").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); } });
  $("#gl-albums").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { album = b.dataset.a; render(); } });
  let qt = 0; $("#gl-q").oninput = () => { clearTimeout(qt); qt = setTimeout(render, 160); }; $("#gl-sort").onchange = render;
  $("#gl-admin").onclick = () => { try { sessionStorage.setItem("kv-adm", JSON.stringify(["gallery", "gallery", "items"])); } catch (e) {} location.href = "admin"; };
  document.addEventListener("kv-auth", (e) => {
    me = e.detail && e.detail.user; isOwner = !!(e.detail && KV.isOwner(e.detail.user, e.detail.profile));
    $("#gl-admin").classList.toggle("hidden", !isOwner);
    load();
  }, { once: true });
})();
