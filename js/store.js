// store.js v1.3 (kode diskon di keranjang) / v1.2 — Store: kartu barang, detail, diskon, keranjang (localStorage), checkout ke DM Discord. Dipakai di store.html dan beranda (index.html).
// Data dari tabel store_items (SQL: docs/supabase_v1.1.sql + docs/supabase_v1.2.sql untuk kolom discount_pct), diisi admin lewat panel admin > Store.
// Tidak ada pembayaran otomatis: Checkout menyalin ringkasan pesanan lalu membuka DM Discord admin.
(function () {
  const $ = (s) => document.getElementById(s);
  if (!$("store") && !$("hstore-grid")) return;
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Discord tidak punya tautan DM lewat username. Isi DISCORD_ID dengan ID angka akun @kazu.alther
  // (Discord > Settings > Advanced > Developer Mode ON, lalu klik kanan profil > Copy User ID).
  // Kosong = membuka server Discord Kazu; pesanan tetap tersalin ke clipboard.
  const DISCORD_USER = "@kazu.alther", DISCORD_ID = "1013407289044119613", DISCORD_FALLBACK = "https://discord.gg/WdCn2dzGGP";
  const IG = "https://www.instagram.com/kazu.png_";
  const KEY = "kv-cart";
  const safe = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const rp = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(n);
  const disc = (i) => (i.discount_pct > 0 && i.discount_pct < 100 && i.price > 0 ? i.discount_pct : 0);
  const fin = (i) => (i.price == null ? null : disc(i) ? Math.round((i.price * (100 - disc(i))) / 100) : i.price);
  const S = { items: [], cat: "", err: "", code: null };
  try { S.code = JSON.parse(localStorage.getItem("kv-code") || "null"); } catch (e) {}
  const setCode = (c) => { S.code = c; try { c ? localStorage.setItem("kv-code", JSON.stringify(c)) : localStorage.removeItem("kv-code"); } catch (e) {} };

  // ---- keranjang ----
  const getCart = () => { try { const c = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(c) ? c.filter((x) => x && x.id && x.q > 0) : []; } catch (e) { return []; } };
  const putCart = (c) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} badge(); };
  const maxQ = (i) => (i.stock == null ? 99 : i.stock);
  function cartRows() { return getCart().map((c) => ({ it: S.items.find((x) => x.id === c.id), q: c.q })).filter((r) => r.it && r.it.stock !== 0).map((r) => ({ it: r.it, q: Math.min(r.q, maxQ(r.it)) })); }
  function badge() {
    const n = S.items.length ? cartRows().reduce((a, r) => a + r.q, 0) : getCart().reduce((a, c) => a + c.q, 0);
    document.querySelectorAll(".cartbtn .badge").forEach((b) => { b.textContent = n > 99 ? "99+" : n; b.hidden = !n; });
  }
  function add(id) {
    const it = S.items.find((x) => x.id === id); if (!it || it.stock === 0) return;
    const c = getCart(), r = c.find((x) => x.id === id);
    if (r) { if (r.q >= maxQ(it)) return KV.toast("Mentok, stok hanya " + maxQ(it)); r.q++; } else c.push({ id, q: 1 });
    putCart(c); KV.toast("Masuk keranjang: " + it.name);
    document.querySelectorAll(".cartbtn").forEach((b) => { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); });
  }

  // ---- data ----
  async function load() {
    const r = await sb.from("store_items").select("*").eq("is_active", true).order("sort_order").order("created_at", { ascending: false });
    if (r.error) {
      S.err = /relation|does not exist|schema cache/i.test(r.error.message || "") ? "Store belum aktif. Admin perlu menjalankan docs/supabase_v1.1.sql di Supabase." : KV.err(r.error);
    } else S.items = r.data || [];
    render(); badge();
  }

  // ---- tampilan ----
  function priceHtml(i) {
    if (i.price == null) return `<span class="pill ghost mono">Tanya harga</span>`;
    if (i.price === 0) return `<span class="pill yel mono">Gratis</span>`;
    return disc(i) ? `<span class="pr"><s class="pr-old mono">${rp(i.price)}</s><span class="pill yel mono pr-new">${rp(fin(i))}</span></span>` : `<span class="pill yel mono">${rp(i.price)}</span>`;
  }
  function card(i) {
    const out = i.stock === 0, d = disc(i);
    const stock = i.stock != null && i.stock > 0 ? `<span class="pill vio mono">Sisa ${i.stock}</span>` : "";
    return `<article class="si${out ? " out" : ""}" data-id="${esc(i.id)}"><div class="si-im" role="button" tabindex="0" aria-label="Lihat detail ${esc(i.name)}"${i.image_url ? ` style="background-image:url('${esc(i.image_url)}')"` : ""}>${i.image_url ? "" : "Tanpa gambar"}${i.category ? `<span class="pill mono">${esc(i.category)}</span>` : ""}${d ? `<span class="si-off mono">-${d}%</span>` : ""}</div>` +
      `<div class="si-b"><h3 role="button" tabindex="0">${esc(i.name)}</h3>${i.description ? `<p>${esc(i.description)}</p>` : ""}` +
      `<div class="si-f"><div class="pill-row">${priceHtml(i)}${stock}${out ? `<span class="pill pink mono">Habis</span>` : ""}</div>` +
      (out ? `<button class="btn ghost sm" disabled>Stok habis</button>` : `<button class="btn lime sm" data-add><span class="ico i-cart"></span>Tambah Ke Keranjang</button>`) + `</div></div></article>`;
  }
  function renderOne(host, catsEl, nEl, subEl) {
    if (!host) return;
    if (S.err) { host.innerHTML = `<div class="card empty">${esc(S.err)}</div>`; if (nEl) nEl.textContent = "-"; if (catsEl) catsEl.hidden = true; return; }
    const cats = [...new Set(S.items.map((i) => (i.category || "").trim()).filter(Boolean))];
    if (S.cat && !cats.includes(S.cat)) S.cat = "";
    if (catsEl) {
      if (cats.length) {
        catsEl.hidden = false;
        catsEl.innerHTML = `<button class="${S.cat ? "" : "on"}" data-c="">Semua</button>` + cats.map((c) => `<button class="${S.cat === c ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
        catsEl.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; S.cat = b.dataset.c; render(); };
      } else catsEl.hidden = true;
    }
    if (subEl) subEl.innerHTML = "&bull; " + esc(S.cat || "Semua");
    const list = S.items.filter((i) => !S.cat || (i.category || "").trim() === S.cat);
    if (nEl) nEl.textContent = list.length + " barang";
    host.innerHTML = list.length ? list.map(card).join("") : `<div class="card empty">${S.items.length ? "Tidak ada barang di kategori ini." : "Belum ada barang. Admin belum mengisi Store."}</div>`;
  }
  function render() { renderOne($("store"), $("st-cats"), $("st-n"), $("st-sub")); renderOne($("hstore-grid"), $("hs-cats"), $("hs-n"), $("hs-sub")); }

  // ---- modal (detail + keranjang) ----
  let lastFocus = null;
  function modal(html, cls) {
    closeModal(); lastFocus = document.activeElement;
    const m = document.createElement("div"); m.className = "sm-ov"; m.id = "sm-ov";
    m.innerHTML = `<div class="sm-box ${cls || ""}" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(m); document.documentElement.classList.add("sm-lock");
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-x]")) closeModal(); });
    return m;
  }
  function closeModal() { const m = $("sm-ov"); if (m) m.remove(); document.documentElement.classList.remove("sm-lock"); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} lastFocus = null; }
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeModal());

  function detail(id) {
    const i = S.items.find((x) => x.id === id); if (!i) return;
    const out = i.stock === 0, d = disc(i);
    const m = modal(
      `<button class="ibtn sm-x" data-x aria-label="Tutup"><span class="xx"></span></button>` +
      `<div class="sm-im${i.image_url ? "" : " noimg"}">${i.image_url ? `<img src="${esc(i.image_url)}" alt="${esc(i.name)}">` : `<span class="muted">Tanpa gambar</span>`}${d ? `<span class="si-off mono">-${d}%</span>` : ""}</div>` +
      `<div class="sm-b"><div class="pill-row">${i.category ? `<span class="pill mono">${esc(i.category)}</span>` : ""}${i.stock != null && i.stock > 0 ? `<span class="pill vio mono">Sisa ${i.stock}</span>` : ""}${out ? `<span class="pill pink mono">Habis</span>` : ""}</div>` +
      `<h2>${esc(i.name)}</h2><div class="sm-pr">${priceHtml(i)}${d ? `<span class="pill pink mono">Hemat ${rp(i.price - fin(i))}</span>` : ""}</div>` +
      `<p class="sm-d">${i.description ? esc(i.description) : "Belum ada deskripsi."}</p>` +
      (out ? `<button class="btn ghost" disabled>Stok habis</button>` : `<button class="btn lime" data-add><span class="ico i-cart"></span>Tambah Ke Keranjang</button>`) + `</div>`, "det");
    const b = m.querySelector("[data-add]"); if (b) b.onclick = () => add(id);
  }

  function cartView() {
    const rows = cartRows();
    const known = rows.filter((r) => fin(r.it) != null), ask = rows.filter((r) => fin(r.it) == null);
    const sub = known.reduce((a, r) => a + fin(r.it) * r.q, 0), elig = known.filter((r) => !S.code || S.code.stack !== false || !disc(r.it)).reduce((a, r) => a + fin(r.it) * r.q, 0), cd = S.code && S.code.pct ? Math.round((elig * S.code.pct) / 100) : 0, total = sub - cd, save = known.reduce((a, r) => a + (r.it.price - fin(r.it)) * r.q, 0) + cd;
    const m = modal(
      `<button class="ibtn sm-x" data-x aria-label="Tutup"><span class="xx"></span></button><div class="sm-b"><h2>Keranjang</h2>` +
      (rows.length ? `<div class="ct-list">${rows.map((r) => `<div class="ct-i" data-id="${esc(r.it.id)}"><span class="ct-im"${r.it.image_url ? ` style="background-image:url('${esc(r.it.image_url)}')"` : ""}></span><div class="ct-t"><b>${esc(r.it.name)}</b><span>${fin(r.it) == null ? "Tanya harga" : fin(r.it) === 0 ? "Gratis" : (disc(r.it) ? `<s class="mono">${rp(r.it.price)}</s> ` : "") + rp(fin(r.it))}</span></div>` +
        `<div class="ct-q"><button class="ibtn" data-q="-1" aria-label="Kurangi">&minus;</button><b>${r.q}</b><button class="ibtn" data-q="1" aria-label="Tambah"${r.q >= maxQ(r.it) ? " disabled" : ""}>+</button></div></div>`).join("")}</div>` +
        `<div class="ct-code">${S.code ? `<div class="ct-ok"><span>Kode <b class="mono">${esc(S.code.code)}</b> aktif (-${S.code.pct}%)</span><button class="btn ghost sm" id="cc-x">Hapus</button></div>` : `<div class="ct-cin"><input id="cc-in" name="kode" type="text" inputmode="text" enterkeyhint="done" maxlength="30" placeholder="Kode diskon" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"><button class="btn blue sm" id="cc-go">Pakai</button></div>`}<small class="muted" id="cc-m">${S.code && S.code.stack === false && elig < sub ? "Kode ini tidak berlaku untuk barang yang sudah diskon." : ""}</small></div>` +
        `<div class="ct-sum">${cd ? `<div><span>Subtotal</span><b class="mono">${rp(sub)}</b></div><div><span>Kode ${esc(S.code.code)}</span><b class="mono">-${rp(cd)}</b></div>` : ""}<div><span>Total</span><b class="mono">${rp(total)}</b></div>${save ? `<div><span>Total hemat</span><b class="mono">${rp(save)}</b></div>` : ""}${ask.length ? `<small class="muted">+ ${ask.length} barang tanya harga ke admin</small>` : ""}</div>` +
        `<button class="btn lime" id="ct-go"><span class="ico i-discord"></span>Checkout &bull; DM ADMIN</button><button class="btn ghost sm" id="ct-clr">Kosongkan keranjang</button>` +
        `<p class="muted ct-n">Checkout menyalin pesananmu lalu membuka Discord ${DISCORD_USER}. Tempel pesanan di DM. Belum ada pembayaran otomatis.</p>`
        : `<div class="card empty">Keranjang kosong. Pilih barang dulu.</div>`) + `</div>`, "cart");
    m.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => {
      const id = b.closest(".ct-i").dataset.id, c = getCart(), r = c.find((x) => x.id === id), it = S.items.find((x) => x.id === id); if (!r || !it) return;
      r.q = Math.min(maxQ(it), r.q + +b.dataset.q); putCart(c.filter((x) => x.q > 0)); cartView();
    }));
    const ccx = m.querySelector("#cc-x"); if (ccx) ccx.onclick = () => { setCode(null); cartView(); };
    const ccg = m.querySelector("#cc-go"), cci = m.querySelector("#cc-in");
    if (ccg) {
      const apply = async () => {
        const v = cci.value.trim(); if (!v) return; ccg.disabled = true; const msg = m.querySelector("#cc-m"); msg.textContent = "Memeriksa...";
        const r = await sb.rpc("check_store_code", { p_code: v });
        ccg.disabled = false;
        if (r.error) { msg.textContent = /could not find the function|does not exist|schema cache/i.test(r.error.message || "") ? "Kode diskon belum aktif (admin perlu menjalankan docs/supabase_v1.3.1.sql)." : KV.err(r.error); return; }
        const d = r.data && typeof r.data === "object" ? r.data : r.data ? { pct: r.data, stack: true } : null;
        if (!d || !d.pct) { msg.textContent = "Kode tidak valid atau sudah nonaktif."; return; }
        setCode({ code: v.toUpperCase(), pct: d.pct, stack: d.stack !== false }); cartView();
      };
      ccg.onclick = apply;
      // keyboard fisik/Bluetooth: fokus eksplisit, tahan event tombol agar tidak dicegat handler lain, huruf besar lewat JS
      ["keydown", "keyup", "keypress"].forEach((t) => cci.addEventListener(t, (e) => { e.stopPropagation(); if (t === "keydown" && e.key === "Enter") { e.preventDefault(); apply(); } }));
      cci.addEventListener("input", () => { const a = cci.selectionStart, u = cci.value.toUpperCase(); if (u !== cci.value) { cci.value = u; try { cci.setSelectionRange(a, a); } catch (er) {} } });
      ["pointerdown", "click"].forEach((t) => cci.addEventListener(t, (e) => { e.stopPropagation(); if (document.activeElement !== cci) cci.focus(); }));
    }
    const clr = m.querySelector("#ct-clr"); if (clr) clr.onclick = () => { putCart([]); cartView(); };
    const go = m.querySelector("#ct-go"); if (go) go.onclick = () => checkout(rows, total, ask.length);
  }
  function checkout(rows, total, askN) {
    KV.track("store.checkout");
    const code = S.code && S.code.pct ? `\nKode diskon: ${S.code.code} (-${S.code.pct}%)` : "";
    const lines = rows.map((r, n) => `${n + 1}. ${r.it.name} x${r.q} - ${fin(r.it) == null ? "tanya harga" : rp(fin(r.it) * r.q)}`);
    const txt = "Halo Kazu, aku mau pesan dari KazuVerse Store:\n" + lines.join("\n") + `${code}\nTotal: ${rp(total)}${askN ? " + barang tanya harga" : ""}`;
    try { navigator.clipboard.writeText(txt).then(() => KV.toast("Pesanan disalin. Tempel di DM Discord " + DISCORD_USER), () => KV.toast("Salin pesanan manual, lalu DM " + DISCORD_USER)); } catch (e) { KV.toast("Salin pesanan manual, lalu DM " + DISCORD_USER); }
    window.open(DISCORD_ID ? "https://discord.com/users/" + DISCORD_ID : DISCORD_FALLBACK, "_blank", "noopener,noreferrer");
  }

  // ---- event ----
  document.addEventListener("click", (e) => {
    if (e.target.closest("#sm-ov")) return;
    const cb = e.target.closest(".cartbtn"); if (cb) return cartView();
    const a = e.target.closest(".si [data-add]"); if (a) return add(a.closest(".si").dataset.id);
    const t = e.target.closest(".si-im,.si h3,.si p"); if (t) detail(t.closest(".si").dataset.id);
  });
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".si-im,.si h3")) { e.preventDefault(); detail(e.target.closest(".si").dataset.id); } });
  window.addEventListener("storage", (e) => { if (e.key === KEY) badge(); });
  badge();
  load();
})();
