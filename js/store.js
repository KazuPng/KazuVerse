// store.js v1.1 — Store (keranjang barang). Data dari tabel store_items (SQL: docs/supabase_v1.1.sql), diisi admin lewat panel admin > Store.
// Semua orang (termasuk tamu) boleh melihat barang aktif. Tidak ada pembayaran otomatis: tombol Beli membuka tautan admin atau DM Instagram.
(function () {
  const root = document.getElementById("store");
  if (!root) return;
  const $ = (s) => document.getElementById(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IG = "https://www.instagram.com/kazu.png_";
  const safe = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const rp = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(n);
  let S = { items: [], cat: "" };

  async function load() {
    const r = await sb.from("store_items").select("*").eq("is_active", true).order("sort_order").order("created_at", { ascending: false });
    if (r.error) {
      const m = /relation|does not exist|schema cache/i.test(r.error.message || "") ? "Store belum aktif. Admin perlu menjalankan docs/supabase_v1.1.sql di Supabase." : KV.err(r.error);
      root.innerHTML = `<div class="card empty">${esc(m)}</div>`; $("st-n").textContent = "-"; return;
    }
    S.items = r.data || []; render();
  }

  function render() {
    const cats = [...new Set(S.items.map((i) => (i.category || "").trim()).filter(Boolean))];
    const box = $("st-cats");
    if (cats.length) {
      box.hidden = false;
      box.innerHTML = `<button class="${S.cat ? "" : "on"}" data-c="">Semua</button>` + cats.map((c) => `<button class="${S.cat === c ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
      box.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; S.cat = b.dataset.c; render(); };
    } else { box.hidden = true; S.cat = ""; }
    const list = S.items.filter((i) => !S.cat || (i.category || "").trim() === S.cat);
    $("st-n").textContent = list.length + " barang";
    if (!list.length) { root.innerHTML = `<div class="card empty">${S.items.length ? "Tidak ada barang di kategori ini." : "Belum ada barang. Admin belum mengisi Store."}</div>`; return; }
    root.innerHTML = list.map(card).join("");
    root.querySelectorAll(".si p").forEach((p) => (p.onclick = () => p.closest(".si").classList.toggle("open")));
  }

  function card(i) {
    const out = i.stock === 0, link = safe(i.buy_url) || IG;
    const price = i.price == null ? `<span class="pill ghost mono">Tanya harga</span>` : `<span class="pill yel mono">${i.price === 0 ? "Gratis" : rp(i.price)}</span>`;
    const stock = i.stock != null && i.stock > 0 ? `<span class="pill vio mono">Sisa ${i.stock}</span>` : "";
    return `<article class="si${out ? " out" : ""}"><div class="si-im"${i.image_url ? ` style="background-image:url('${esc(i.image_url)}')"` : ""}>${i.image_url ? "" : "Tanpa gambar"}${i.category ? `<span class="pill mono">${esc(i.category)}</span>` : ""}</div>` +
      `<div class="si-b"><h3>${esc(i.name)}</h3>${i.description ? `<p title="Ketuk untuk membuka">${esc(i.description)}</p>` : ""}` +
      `<div class="si-f"><div class="pill-row">${price}${stock}${out ? `<span class="pill pink mono">Habis</span>` : ""}</div>` +
      (out ? `<button class="btn ghost sm" disabled>Stok habis</button>` : `<a class="btn lime sm" href="${esc(link)}" target="_blank" rel="noopener noreferrer"><span class="ico i-cart"></span>${safe(i.buy_url) ? "Beli" : "Tanya admin"}</a>`) + `</div></div></article>`;
  }

  load();
})();
