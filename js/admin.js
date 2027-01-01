// Admin Dashboard v1.9.3 (grup Gallery: upload, edit, hapus, statistik; langganan Permanen) v1.9.1 (jam berakhir langganan otomatis/manual) v1.9 (Broadcast ke Notifikasi) v1.8 (filter/urut/ekspor CSV pengguna, cabut tier, perpanjang cepat, ringkasan auto-refresh + online live, log berfilter, skeleton) v1.7 (ringkasan pemakaian, pengguna & tier berjangka, grup menu, log) — v1.3 (submenu Kode Diskon) / v1.2 (diskon barang Store) / v1.1 (tab Store: barang jualan) — v0.8 (grup kapsul per set, desain bungkus pack): kartu, set, pack (+ auto crop & baca gambar, mekanik campuran). Keamanan asli = RLS di database (is_admin()).
(async function () {
  const admin = await KV.requireAdmin();
  if (!admin) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RAR = [["C", "Common"], ["U", "Uncommon"], ["R", "Rare"], ["SR", "Super Rare"], ["UR", "Ultra Rare"], ["LGND", "Legendary"], ["MYTH", "Mythical"]];
  const MECH = [["swipe", "Swipe Pack"], ["spin", "Spin Wheel"], ["tap", "Tap Rush"], ["hold", "Hold Charge"], ["mix", "Campuran (semua mekanik)"]];
  const DROP = { C: 50, U: 25, R: 12, SR: 7, UR: 3.5, LGND: 2, MYTH: 0.5 };
  let S = { tab: "overview", g: "overview", gt: "cards", ov: null, ovErr: "", days: 7, us: { q: "", page: 0, data: null, err: "", tier: "all", sort: "recent" }, logs: null, logQ: "", logCat: "all", logDays: 0, bc: null, bcErr: "", bcDraft: { level: "info", title: "", body: "", link: "", popup: false, days: "14" }, ovAt: 0, tab0: "cards", sets: [], cards: [], packs: [], store: [], storeErr: "", codes: [], codesErr: "", sub: "items", q: "", fset: "", frar: "" };
  const dlg = $("#dlg");

  async function load() {
    const [a, b, c, d] = await Promise.all([
      sb.from("sets").select("*").order("sort_order").order("created_at"),
      sb.from("cards").select("*").order("number"),
      sb.from("packs").select("*").order("created_at"),
      sb.from("store_items").select("*").order("sort_order").order("created_at", { ascending: false }),
    ]);
    const err = a.error || b.error || c.error;
    if (err) return KV.toast(KV.err(err));
    S.sets = a.data; S.cards = b.data; S.packs = c.data;
    // Store: tabel dibuat lewat docs/supabase_v1.1.sql. Bila belum ada, tab lain tetap jalan.
    S.store = d.error ? [] : d.data; S.storeErr = d.error ? (/relation|does not exist|schema cache/i.test(d.error.message || "") ? "Tabel Store belum ada. Jalankan docs/supabase_v1.1.sql di Supabase SQL Editor." : KV.err(d.error)) : "";
    const cq = await sb.from("store_codes").select("*").order("created_at", { ascending: false });
    S.codes = cq.error ? [] : cq.data; S.codesErr = cq.error ? (/relation|does not exist|schema cache/i.test(cq.error.message || "") ? "Tabel kode diskon belum ada. Jalankan docs/supabase_v1.3.sql di Supabase SQL Editor." : KV.err(cq.error)) : "";
    render();
  }
  const setName = (id) => (S.sets.find((s) => s.id === id) || {}).name || "Tanpa set";
  const rar = (r) => `<span class="rar r-${r}">${r}</span>`;
  const opt = (arr, cur) => arr.map(([v, l]) => `<option value="${v}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("");
  const setOpts = (cur, first) => `<option value="">${first}</option>` + S.sets.map((s) => `<option value="${s.id}"${s.id === cur ? " selected" : ""}>${esc(s.name)}</option>`).join("");

  // ---- v0.8: semua daftar dikelompokkan per set dalam kapsul tirai ----
  S.open = new Set(["set:" + "none"]);
  const mechName = (m) => (MECH.find((x) => x[0] === m) || [])[1] || m;
  const chev = `<span class="ico i-arrow r90 kv"></span>`;
  function cap(key, { title, sub, count, color, icon, body, force }) {
    const open = force || S.open.has(key);
    return `<section class="kcap${open ? " open" : ""}" data-k="${esc(key)}"><button type="button" class="kh" aria-expanded="${open}"><span class="kn" style="--c:${color || "var(--accent)"}">${icon || ""}</span>` +
      `<span class="kt"><b>${esc(title)}</b><small>${esc(sub || "")}</small></span><span class="cap">${count}</span>${chev}</button><div class="kb"><div><div class="kin">${body}</div></div></div></section>`;
  }
  const COLS = ["var(--accent)", "var(--pink)", "var(--blue)", "var(--mint)", "var(--violet)", "var(--lime)"];
  const setIcon = (s) => (s && s.cover_url ? `<img src="${esc(s.cover_url)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:7px">` : `<span class="ico i-cards"></span>`);
  // daftar grup: tiap set + "Tanpa set" bila ada isinya
  const groups = (has) => S.sets.map((s, i) => ({ id: s.id, set: s, color: COLS[i % COLS.length] })).concat(has("") ? [{ id: "", set: null, color: "var(--bg)" }] : []);
  const acard = (c) => `<button class="ac${c.is_active ? "" : " off"}" data-id="${c.id}"><span class="im">${c.image_url ? `<img src="${esc(c.image_url)}" alt="" loading="lazy">` : "Tanpa gambar"}</span><span class="nm"><b>#${String(c.number).padStart(3, "0")}</b> ${esc(c.name)}</span><span class="mt">${rar(c.rarity)}${c.is_active ? "" : "<small>nonaktif</small>"}</span></button>`;
  const chip = (p) => `<button class="pk-chip arow${p.is_active ? "" : " off"}" data-pid="${p.id}"><span class="wr-prev" ${p.wrapper_url ? `style="background-image:url('${esc(p.wrapper_url)}')"` : ""}>${p.wrapper_url ? "" : "Tanpa desain"}</span><span class="grow"><b>${esc(p.name)}</b><small class="muted">${esc(mechName(p.mechanic))} · ${p.cards_per_pack} kartu${p.is_active ? "" : " · nonaktif"}</small></span></button>`;

  function render() {
    nav();
    const el = $("#panel");
    if (S.tab === "overview") return viewOverview(el);
    if (S.tab === "users") return viewUsers(el);
    if (S.tab === "gallery") return window.KVGalAdmin ? window.KVGalAdmin.render(el) : (el.innerHTML = `<div class="card empty">Modul Gallery gagal dimuat. Muat ulang halaman.</div>`);
    if (S.tab === "konten" || S.tab === "tmenu") return window.KVContentAdmin.render(el, S.sub);
    if (S.tab === "broadcast") return viewBroadcast(el);
    if (S.tab === "log") return viewLog(el);
    if (S.tab === "cards") {
      const q = S.q.toLowerCase(), searching = !!(q || S.frar);
      const match = (c) => (!S.frar || c.rarity === S.frar) && (!q || c.name.toLowerCase().includes(q) || String(c.number) === q);
      const list = S.cards.filter(match);
      const gs = groups((sid) => S.cards.some((c) => (c.set_id || "") === sid)).filter((g) => !S.fset || (S.fset === "none" ? g.id === "" : g.id === S.fset));
      el.innerHTML =
        `<div class="sec-h"><h2>Kartu</h2><span class="cap">${list.length} / ${S.cards.length}</span></div>` +
        `<div class="tb2"><input id="q" type="search" placeholder="Cari nama atau nomor" value="${esc(S.q)}" aria-label="Cari kartu">` +
        `<select id="fs" aria-label="Filter set">${setOpts(S.fset, "Semua set").replace("</select>", "")}<option value="none"${S.fset === "none" ? " selected" : ""}>Tanpa set</option></select>` +
        `<select id="fr" aria-label="Filter rarity"><option value="">Semua rarity</option>${opt(RAR, S.frar)}</select>` +
        `<button class="btn lime sm" id="add">Tambah kartu</button><button class="btn blue sm" id="bulk">Upload banyak</button><input type="file" id="bf" accept="image/*" multiple hidden></div>` +
        (gs.length ? gs.map((g) => {
          const inSet = S.cards.filter((c) => (c.set_id || "") === g.id), cs = inSet.filter(match);
          if (searching && !cs.length) return "";
          return cap("c:" + g.id, { title: g.set ? g.set.name : "Tanpa set", sub: `${inSet.length} kartu · ${inSet.filter((c) => c.is_active).length} aktif${g.set && !g.set.is_active ? " · set nonaktif" : ""}`, count: searching ? cs.length + "/" + inSet.length : inSet.length, color: g.color, icon: g.set ? setIcon(g.set) : `<span class="ico i-cards"></span>`, force: searching,
            body: (cs.length ? `<div class="kmini">${cs.map(acard).join("")}</div>` : `<p class="muted">Belum ada kartu di grup ini.</p>`) + `<div class="row" style="margin-top:.8rem"><button class="btn lime sm" data-addin="${g.id}">Tambah kartu di sini</button></div>` });
        }).join("") : `<div class="card empty">Belum ada kartu. Tambah satu atau upload banyak gambar sekaligus.</div>`);
      $("#q").oninput = (e) => { S.q = e.target.value; const p = e.target.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(p, p); };
      $("#fs").onchange = (e) => { S.fset = e.target.value; render(); };
      $("#fr").onchange = (e) => { S.frar = e.target.value; render(); };
      $("#add").onclick = () => cardForm();
      $("#bulk").onclick = () => $("#bf").click();
      $("#bf").onchange = (e) => bulk([...e.target.files]);
      el.querySelectorAll(".ac").forEach((b) => (b.onclick = () => cardForm(S.cards.find((c) => c.id === b.dataset.id))));
      el.querySelectorAll("[data-addin]").forEach((b) => (b.onclick = () => { S.fset = b.dataset.addin || "none"; cardForm(); }));
    } else if (S.tab === "sets") {
      el.innerHTML = `<div class="sec-h"><h2>Set</h2><span class="cap">${S.sets.length}</span></div><div class="tb2"><button class="btn lime sm" id="add">Tambah set</button></div>` +
        (S.sets.length ? S.sets.map((s, i) => {
          const cs = S.cards.filter((c) => c.set_id === s.id), ps = S.packs.filter((p) => p.set_id === s.id), by = RAR.map(([k]) => [k, cs.filter((c) => c.rarity === k).length]).filter((x) => x[1]);
          return cap("s:" + s.id, { title: s.name, sub: `${cs.length} kartu · ${ps.length} pack${s.is_active ? "" : " · nonaktif"}`, count: "#" + s.sort_order, color: COLS[i % COLS.length], icon: setIcon(s),
            body: `<div class="av-row" style="margin-top:.8rem"><div class="prev" style="${s.cover_url ? `background-image:url('${esc(s.cover_url)}')` : ""}">${s.cover_url ? "" : "Cover"}</div><div class="grow" style="flex:1;min-width:0"><p class="muted" style="margin:0 0 .5rem">${by.length ? by.map(([k, n]) => `${rar(k)} ${n}`).join(" &nbsp; ") : "Belum ada kartu."}</p><button class="btn blue sm" data-eset="${s.id}">Edit set</button></div></div>` +
              (ps.length ? `<div class="kmini" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${ps.map(chip).join("")}</div>` : "") });
        }).join("") : `<div class="card empty">Belum ada set.</div>`);
      $("#add").onclick = () => setForm();
      el.querySelectorAll("[data-eset]").forEach((b) => (b.onclick = () => setForm(S.sets.find((s) => s.id === b.dataset.eset))));
      el.querySelectorAll("[data-pid]").forEach((b) => (b.onclick = () => packForm(S.packs.find((p) => p.id === b.dataset.pid))));
    } else if (S.tab === "store" && S.sub === "codes") {
      el.innerHTML = subSeg() + `<div class="sec-h"><h2>Kode Diskon</h2><span class="cap">${S.codes.length}</span></div><div class="tb2"><button class="btn lime sm" id="add"${S.codesErr ? " disabled" : ""}>Tambah kode</button></div>` +
        (S.codesErr ? `<div class="card empty">${esc(S.codesErr)}</div>` : S.codes.length
          ? `<div class="kmini" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${S.codes.map((c) => `<button class="pk-chip" data-cid="${c.id}" style="text-align:left;font:inherit;color:inherit;cursor:pointer${c.is_active ? "" : ";opacity:.5"}"><div class="grow"><b class="mono">${esc(c.code)}</b><small class="muted">-${c.discount_pct}%${c.stack_ok === false ? " · tanpa tumpuk" : ""}${c.is_active ? "" : " · nonaktif"}</small></div></button>`).join("")}</div>`
          : `<div class="card empty">Belum ada kode diskon.</div>`);
      bindSub(el); $("#add").onclick = () => codeForm();
      el.querySelectorAll("[data-cid]").forEach((b) => (b.onclick = () => codeForm(S.codes.find((x) => x.id === b.dataset.cid))));
    } else if (S.tab === "store") {
      const rp = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(n);
      el.innerHTML = subSeg() + `<div class="sec-h"><h2>Store</h2><span class="cap">${S.store.length}</span></div><div class="tb2"><button class="btn lime sm" id="add"${S.storeErr ? " disabled" : ""}>Tambah barang</button></div>` +
        (S.storeErr ? `<div class="card empty">${esc(S.storeErr)}</div>` : S.store.length
          ? `<div class="acards sq">${S.store.map((i) => `<button class="ac${i.is_active ? "" : " off"}" data-sid="${i.id}"><span class="im">${i.image_url ? `<img src="${esc(i.image_url)}" alt="" loading="lazy">` : "Tanpa gambar"}</span><span class="nm"><b>${esc(i.name)}</b></span><span class="mt"><small>${i.price == null ? "Tanya harga" : i.price === 0 ? "Gratis" : i.discount_pct ? rp(Math.round((i.price * (100 - i.discount_pct)) / 100)) + " (-" + i.discount_pct + "%)" : rp(i.price)}${i.stock == null ? "" : " · stok " + i.stock}${i.is_active ? "" : " · nonaktif"}</small></span></button>`).join("")}</div>`
          : `<div class="card empty">Belum ada barang. Tambahkan barang yang dijual di Store.</div>`);
      bindSub(el); $("#add").onclick = () => storeForm();
      el.querySelectorAll("[data-sid]").forEach((b) => (b.onclick = () => storeForm(S.store.find((x) => x.id === b.dataset.sid))));
    } else {
      const gs = groups((sid) => S.packs.some((p) => (p.set_id || "") === sid)).filter((g) => g.id !== "" || S.packs.some((p) => !p.set_id));
      const all = S.packs.some((p) => !p.set_id) ? [{ id: "", set: null, color: "var(--accent)" }] : [];
      const gl = S.sets.map((s, i) => ({ id: s.id, set: s, color: COLS[i % COLS.length] })).concat(all);
      el.innerHTML = `<div class="sec-h"><h2>Pack</h2><span class="cap">${S.packs.length}</span></div><div class="tb2"><button class="btn lime sm" id="add">Tambah pack</button></div>` +
        (S.packs.length ? gl.map((g) => {
          const ps = S.packs.filter((p) => (p.set_id || "") === g.id); if (!ps.length) return "";
          return cap("p:" + g.id, { title: g.set ? g.set.name : "Semua set", sub: `${ps.length} pack · ${ps.filter((p) => p.is_active).length} aktif`, count: ps.length, color: g.color, icon: g.set ? setIcon(g.set) : `<span class="ico i-games"></span>`,
            body: `<div class="kmini" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${ps.map(chip).join("")}</div><div class="row" style="margin-top:.8rem"><button class="btn lime sm" data-addp="${g.id}">Tambah pack di sini</button></div>` });
        }).join("") : `<div class="card empty">Belum ada pack.</div>`);
      $("#add").onclick = () => packForm();
      el.querySelectorAll("[data-pid]").forEach((b) => (b.onclick = () => packForm(S.packs.find((p) => p.id === b.dataset.pid))));
      el.querySelectorAll("[data-addp]").forEach((b) => (b.onclick = () => packForm(null, b.dataset.addp)));
    }
  }
  // buka/tutup kapsul tanpa render ulang supaya animasi tirai jalan
  document.addEventListener("click", (e) => {
    const h = e.target.closest(".kcap > .kh"); if (!h) return;
    const c = h.parentNode, k = c.dataset.k, on = !c.classList.contains("open");
    c.classList.toggle("open", on); h.setAttribute("aria-expanded", on); on ? S.open.add(k) : S.open.delete(k);
  });

  // ---- dialog generik ----
  function open(title, body, { save, del, onOpen }) {
    dlg.innerHTML = `<form method="dialog" id="df"><h3 style="margin:0 0 .8rem">${esc(title)}</h3>${body}<div class="row" style="margin-top:1rem;justify-content:space-between"><div class="row">` +
      `<button class="btn lime" id="ds" type="submit">Simpan</button><button class="btn ghost" id="dc" type="button">Batal</button></div>${del ? `<button class="btn pink sm" id="dd" type="button">Hapus</button>` : ""}</div></form>`;
    $("#dc").onclick = () => dlg.close();
    $("#df").onsubmit = async (e) => { e.preventDefault(); const b = $("#ds"); b.disabled = true; try { await save(); dlg.close(); await load(); } catch (x) { KV.toast(KV.err(x)); b.disabled = false; } };
    if (del) { const d = $("#dd"); d.onclick = async () => { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = "Yakin hapus?"; return; } try { await del(); dlg.close(); await load(); } catch (x) { KV.toast(KV.err(x)); } }; }
    dlg.showModal(); onOpen && onOpen();
  }
  const fld = (l, h, id) => `<div class="field"><label${id ? ` for="${id}"` : ""}>${l}</label>${h}</div>`;
  const sw = (id, on, label) => `<div class="opt"><div><b>${label}</b></div><label class="sw"><input type="checkbox" id="${id}"${on ? " checked" : ""}><i></i></label></div>`;
  // Pilih gambar -> auto crop/rapikan (PNG transparan aman) -> pratinjau. onReady(prepared, file) dipanggil setelah siap.
  function pick(prev, getFile, onReady) {
    const f = $("#fi");
    f.onchange = async () => {
      const x = f.files[0]; if (!x) return;
      prev.textContent = "Memproses"; prev.style.backgroundImage = "";
      try {
        const pr = await KV.prepareCardImage(x);
        getFile(pr); prev.style.backgroundImage = `url('${URL.createObjectURL(pr.blob)}')`; prev.textContent = "";
        onReady && onReady(pr, x);
      } catch (e) { prev.textContent = "Gagal"; KV.toast(KV.err(e)); }
      f.value = "";
    };
  }
  const RNAME = Object.fromEntries(RAR);

  function cardForm(c) {
    let file = null; const isNew = !c;
    const nextNo = (sid) => Math.max(0, ...S.cards.filter((x) => (x.set_id || "") === (sid || "")).map((x) => x.number)) + 1;
    open(isNew ? "Tambah kartu" : "Edit kartu",
      `<div class="av-row"><div class="prev" id="pv" style="${c && c.image_url ? `background-image:url('${esc(c.image_url)}')` : ""}">${c && c.image_url ? "" : "Gambar"}</div><div><label class="btn blue sm" for="fi">Pilih gambar</label><input id="fi" type="file" accept="image/*" hidden><div><small class="muted">PNG transparan boleh. Dipotong pas 3:4 dan dikompres otomatis. Nama, nomor, rarity, dan deskripsi dibaca dari gambar.</small></div><button type="button" class="btn mint sm" id="ocr" hidden style="margin-top:.4rem">Baca ulang teks</button></div></div>` +
      fld("Nama", `<input id="fn" required maxlength="80" value="${esc(c && c.name)}">`, "fn") +
      `<div class="row2">` + fld("Nomor", `<input id="fno" type="number" min="1" required value="${c ? c.number : nextNo(S.fset && S.fset !== "none" ? S.fset : "")}">`, "fno") + fld("Rarity", `<select id="fr2">${opt(RAR, c ? c.rarity : "C")}</select>`, "fr2") + `</div>` +
      fld("Set", `<select id="fst">${setOpts(c ? c.set_id : S.fset && S.fset !== "none" ? S.fset : "", "Tanpa set")}</select>`, "fst") +
      fld("Deskripsi", `<textarea id="fd" maxlength="300">${esc(c && c.description)}</textarea>`, "fd") + sw("fa", c ? c.is_active : true, "Aktif"),
      {
        onOpen: () => {
          const touched = {}; ["fn", "fno", "fr2", "fd"].forEach((id) => $("#" + id).addEventListener("input", () => (touched[id] = 1)));
          const fill = async (force) => {
            if (!file) return;
            KV.toast("Membaca teks gambar...");
            try {
              const m = await KV.readCardMeta(file.ocr, RAR), set = (id, v) => { if (v != null && v !== "" && (force || !touched[id])) $("#" + id).value = v; }, got = [];
              if (m.name) { set("fn", m.name); got.push("nama"); }
              if (m.number) { set("fno", m.number); got.push("nomor"); }
              if (m.rarity && RNAME[m.rarity]) { set("fr2", m.rarity); got.push("rarity"); }
              if (m.type) { set("fd", KV.descFromType(m.type)); got.push("deskripsi"); }
              KV.toast(got.length ? "Terisi dari gambar: " + got.join(", ") + ". Cek lagi sebelum simpan." : "Teks tidak terbaca. Isi manual.");
            } catch (e) { KV.toast(KV.err(e)); }
          };
          $("#ocr").onclick = () => fill(true);
          pick($("#pv"), (f) => (file = f), () => { $("#ocr").hidden = false; fill(false); });
        },
        save: async () => {
          let url = c ? c.image_url : null;
          if (file) { const n = await KV.uploadCardImage(file); if (url) KV.removeCardImage(url); url = n; }
          const row = { name: $("#fn").value.trim(), number: +$("#fno").value, rarity: $("#fr2").value, set_id: $("#fst").value || null, description: $("#fd").value.trim() || null, is_active: $("#fa").checked, image_url: url };
          const r = isNew ? await sb.from("cards").insert(row) : await sb.from("cards").update(row).eq("id", c.id);
          if (r.error) throw r.error; KV.audit(isNew ? "card.create" : "card.update", row.name);
        },
        del: isNew ? null : async () => { const r = await sb.from("cards").delete().eq("id", c.id); if (r.error) throw r.error; KV.removeCardImage(c.image_url); KV.audit("card.delete", c.name); },
      });
  }

  async function bulk(files) {
    if (!files.length) return;
    const sid = S.fset && S.fset !== "none" ? S.fset : null;
    const used = new Set(S.cards.filter((x) => (x.set_id || "") === (sid || "")).map((x) => x.number));
    let no = Math.max(0, ...used), ok = 0, read = 0;
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const [i, f] of files.entries()) {
      KV.toast(`Memproses ${i + 1}/${files.length}`);
      try {
        const pr = await KV.prepareCardImage(f);
        let m = {}; try { m = await KV.readCardMeta(pr.ocr, RAR); read++; } catch (e) {}
        const url = await KV.uploadCardBlob(pr.blob);
        const fname = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 80) || "Kartu";
        let num = m.number && !used.has(m.number) ? m.number : ++no; used.add(num); no = Math.max(no, num);
        const r = await sb.from("cards").insert({ name: m.name || fname, number: num, rarity: RNAME[m.rarity] ? m.rarity : "C", set_id: sid, description: m.type ? KV.descFromType(m.type) : null, image_url: url, is_active: false });
        if (r.error) throw r.error; ok++;
      } catch (e) { KV.toast(`${f.name}: ${KV.err(e)}`); await new Promise((r) => setTimeout(r, 1200)); }
    }
    KV.audit("card.bulk", ok + " kartu");
    KV.toast(`${ok} kartu ditambahkan sebagai nonaktif (${read} terbaca otomatis). Cek data lalu aktifkan.`);
    load();
  }

  function setForm(s) {
    let file = null, bfile = null, clearBack = false; const isNew = !s;
    open(isNew ? "Tambah set" : "Edit set",
      `<div class="av-row"><div class="prev" id="pv" style="${s && s.cover_url ? `background-image:url('${esc(s.cover_url)}')` : ""}">${s && s.cover_url ? "" : "Cover"}</div><div><label class="btn blue sm" for="fi">Pilih cover</label><input id="fi" type="file" accept="image/*" hidden></div></div>` +
      `<div class="av-row"><div class="prev" id="pb" style="${s && s.back_url ? `background-image:url('${esc(s.back_url)}')` : ""}">${s && s.back_url ? "" : "Belakang"}</div><div style="display:flex;flex-direction:column;gap:.4rem;align-items:flex-start"><label class="btn pink sm" for="fb">Desain belakang kartu</label><input id="fb" type="file" accept="image/*" hidden><button class="btn ghost sm" type="button" id="rb">Pakai bawaan</button><small class="muted">Semua kartu di set ini memakai desain belakang ini.</small></div></div>` +
      fld("Nama set", `<input id="sn" required maxlength="60" value="${esc(s && s.name)}">`, "sn") + fld("Urutan", `<input id="so" type="number" value="${s ? s.sort_order : S.sets.length}">`, "so") + sw("sa", s ? s.is_active : true, "Aktif"),
      {
        onOpen: () => {
          pick($("#pv"), (f) => (file = f));
          const pb = $("#pb");
          $("#fb").onchange = async (e) => { const x = e.target.files[0]; if (!x) return; pb.textContent = "Memproses"; pb.style.backgroundImage = ""; try { bfile = await KV.prepareCardImage(x); clearBack = false; pb.style.backgroundImage = `url('${URL.createObjectURL(bfile.blob)}')`; pb.textContent = ""; } catch (er) { bfile = null; pb.textContent = "Belakang"; KV.toast(KV.err(er)); } };
          $("#rb").onclick = () => { bfile = null; clearBack = true; pb.style.backgroundImage = ""; pb.textContent = "Belakang"; };
        },
        save: async () => {
          let url = s ? s.cover_url : null;
          if (file) { const n = await KV.uploadCardImage(file); if (url) KV.removeCardImage(url); url = n; }
          const row = { name: $("#sn").value.trim(), sort_order: +$("#so").value || 0, is_active: $("#sa").checked, cover_url: url };
          // desain belakang kartu (kolom sets.back_url, jalankan docs/supabase_v1.0.sql); tidak disentuh bila tidak diubah
          let burl = s ? s.back_url || null : null;
          if (bfile) { const n = await KV.uploadCardImage(bfile); if (burl) KV.removeCardImage(burl); burl = n; }
          else if (clearBack && burl) { KV.removeCardImage(burl); burl = null; }
          if (bfile || clearBack || (s && s.back_url)) row.back_url = burl;
          const r = isNew ? await sb.from("sets").insert(row) : await sb.from("sets").update(row).eq("id", s.id);
          if (r.error) throw r.error; KV.audit(isNew ? "set.create" : "set.update", row.name);
        },
        del: isNew ? null : async () => { const r = await sb.from("sets").delete().eq("id", s.id); if (r.error) throw r.error; KV.audit("set.delete", s.name); },
      });
  }

  function packForm(p, defSet) {
    let wfile = null; const isNew = !p, dt = Object.assign({}, DROP, p ? p.drop_table : {});
    const total = () => RAR.reduce((a, [k]) => a + (+$("#d-" + k).value || 0), 0);
    open(isNew ? "Tambah pack" : "Edit pack",
      fld("Nama pack", `<input id="pn" required maxlength="60" value="${esc(p && p.name)}">`, "pn") +
      `<div class="row2">` + fld("Mekanik", `<select id="pm">${opt(MECH, p ? p.mechanic : "swipe")}</select>`, "pm") + fld("Kartu per pack", `<input id="pc" type="number" min="1" max="10" value="${p ? p.cards_per_pack : 1}">`, "pc") + `</div>` +
      fld("Ambil dari set", `<select id="ps">${setOpts(p ? p.set_id : defSet || "", "Semua set")}</select>`, "ps") +
      `<div class="field"><label>Desain bungkus pack</label><div class="av-row"><div class="wr-prev" id="wp" style="${p && p.wrapper_url ? `background-image:url('${esc(p.wrapper_url)}')` : ""}">${p && p.wrapper_url ? "" : "Belum ada"}</div><div><label class="btn blue sm" for="wf">Upload desain</label><input id="wf" type="file" accept="image/*" hidden><div><small class="muted">PNG transparan disarankan, tegak (rasio sekitar 3:4,4). Tampil 3D dengan efek logam dan kilap saat dibuka.</small></div></div></div></div>` +
      `<div class="field"><label>Peluang drop (%)</label><div class="drops">${RAR.map(([k, l]) => `<label class="dr"><span>${rar(k)}</span><input id="d-${k}" type="number" min="0" max="100" step="0.1" value="${dt[k]}" aria-label="${l}"></label>`).join("")}</div><small id="dt"></small></div>` + sw("pa", p ? p.is_active : true, "Aktif"),
      {
        onOpen: () => {
          $("#wf").onchange = async (e) => { const x = e.target.files[0]; if (!x) return; const wp = $("#wp"); wp.textContent = "Memproses"; try { wfile = await KV.preparePackImage(x); wp.style.backgroundImage = `url('${URL.createObjectURL(wfile.blob)}')`; wp.textContent = ""; } catch (er) { wp.textContent = "Gagal"; KV.toast(KV.err(er)); } e.target.value = ""; };
          const u = () => { const t = Math.round(total() * 100) / 100; $("#dt").textContent = `Total ${t}%` + (t === 100 ? "" : " (harus 100%)"); $("#dt").style.color = t === 100 ? "" : "#c00"; }; RAR.forEach(([k]) => ($("#d-" + k).oninput = u)); u();
        },
        save: async () => {
          if (Math.abs(total() - 100) > 0.001) throw new Error("Total peluang drop harus 100%.");
          const drop = {}; RAR.forEach(([k]) => (drop[k] = +$("#d-" + k).value || 0));
          let wurl = p ? p.wrapper_url : null;
          if (wfile) { const n = await KV.uploadCardBlob(wfile.blob); if (wurl) KV.removeCardImage(wurl); wurl = n; }
          const row = { wrapper_url: wurl, name: $("#pn").value.trim(), mechanic: $("#pm").value, cards_per_pack: +$("#pc").value || 1, set_id: $("#ps").value || null, drop_table: drop, is_active: $("#pa").checked };
          const r = isNew ? await sb.from("packs").insert(row) : await sb.from("packs").update(row).eq("id", p.id);
          if (r.error) throw r.error; KV.audit(isNew ? "pack.create" : "pack.update", row.name);
        },
        del: isNew ? null : async () => { const r = await sb.from("packs").delete().eq("id", p.id); if (r.error) throw r.error; KV.audit("pack.delete", p.name); },
      });
  }

  // ---- v1.3: kode diskon (tabel store_codes) ----
  const subSeg = () => "";
  const subSegOld = () => `<div class="seg" id="ssub" style="margin-bottom:.8rem"><button data-s="items" class="${S.sub === "items" ? "on" : ""}">Barang</button><button data-s="codes" class="${S.sub === "codes" ? "on" : ""}">Kode Diskon</button></div>`;
  const bindSub = () => {};
  function codeForm(c) {
    const isNew = !c;
    open(isNew ? "Tambah kode diskon" : "Edit kode diskon",
      fld("Kode", `<input id="cc" required maxlength="30" autocapitalize="characters" placeholder="Contoh: KAZU50" value="${esc(c && c.code)}">`, "cc") +
      fld("Diskon % (1-99, dihitung dari total keranjang)", `<input id="cp" type="number" min="1" max="99" step="1" inputmode="numeric" value="${c ? c.discount_pct : ""}">`, "cp") + sw("cs", c ? c.stack_ok !== false : true, "Tumpuk diskon (boleh dipakai di barang yang sudah diskon)") + sw("ca", c ? c.is_active : true, "Kode aktif"),
      {
        save: async () => {
          const code = $("#cc").value.trim().toUpperCase().replace(/\s+/g, ""), pct = Math.floor(+$("#cp").value);
          if (!code) throw new Error("Kode wajib diisi"); if (!(pct >= 1 && pct <= 99)) throw new Error("Diskon harus 1-99");
          const row = { code, discount_pct: pct, stack_ok: $("#cs").checked, is_active: $("#ca").checked };
          const r = isNew ? await sb.from("store_codes").insert(row) : await sb.from("store_codes").update(row).eq("id", c.id);
          if (r.error) throw /duplicate|unique/i.test(r.error.message || "") ? new Error("Kode itu sudah ada") : /stack_ok/.test(r.error.message || "") ? new Error("Kolom tumpuk belum ada. Jalankan docs/supabase_v1.3.1.sql di Supabase.") : r.error; KV.audit(isNew ? "code.create" : "code.update", code);
        },
        del: isNew ? null : async () => { const r = await sb.from("store_codes").delete().eq("id", c.id); if (r.error) throw r.error; KV.audit("code.delete", c.code); },
      });
  }

  // ---- v1.1: barang Store (tabel store_items) ----
  function storeForm(it) {
    const rp = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(n);
    let file = null; const isNew = !it;
    open(isNew ? "Tambah barang" : "Edit barang",
      fld("Nama barang", `<input id="sn" required maxlength="80" value="${esc(it && it.name)}">`, "sn") +
      `<div class="row2">` + fld("Kategori (opsional)", `<input id="sc" maxlength="30" placeholder="Contoh: Sticker" value="${esc(it && it.category)}">`, "sc") + fld("Urutan", `<input id="sr" type="number" step="1" value="${it ? it.sort_order : 0}">`, "sr") + `</div>` +
      `<div class="row2">` + fld("Harga (Rp, kosong = tanya harga)", `<input id="sp" type="number" min="0" step="1" inputmode="numeric" value="${it && it.price != null ? it.price : ""}">`, "sp") + fld("Diskon % (kosong = tanpa diskon)", `<input id="sdc" type="number" min="0" max="99" step="1" inputmode="numeric" placeholder="Contoh: 50" value="${it && it.discount_pct ? it.discount_pct : ""}">`, "sdc") + `</div>` +
      `<div class="row2">` + fld("Stok (kosong = tak terbatas, 0 = habis)", `<input id="sk" type="number" min="0" step="1" inputmode="numeric" value="${it && it.stock != null ? it.stock : ""}">`, "sk") + `<div class="field"><label>Harga akhir</label><div id="sfp" class="muted" style="padding:.55rem 0;font-weight:800">-</div></div></div>` +
      fld("Tautan beli (opsional, https://...)", `<input id="sb" type="url" maxlength="300" placeholder="Kosong = tombol Tanya admin (DM Instagram)" value="${esc(it && it.buy_url)}">`, "sb") +
      fld("Deskripsi", `<textarea id="sd" rows="3" maxlength="600">${esc(it && it.description)}</textarea>`, "sd") +
      `<div class="field"><label>Gambar barang</label><div class="av-row"><div class="wr-prev" id="sw" style="${it && it.image_url ? `background-image:url('${esc(it.image_url)}')` : ""}">${it && it.image_url ? "" : "Belum ada"}</div><div><label class="btn blue sm" for="sf">Upload gambar</label><input id="sf" type="file" accept="image/*" hidden><div><small class="muted">Rasio asli dipertahankan, ditampilkan persegi (dipotong di tengah).</small></div></div></div></div>` + sw("sa", it ? it.is_active : true, "Tampil di Store"),
      {
        onOpen: () => {
          const fp = () => { const p = $("#sp").value.trim(), d = Math.min(99, Math.max(0, Math.floor(+$("#sdc").value) || 0)); $("#sfp").textContent = p === "" ? "Tanya harga" : d && +p > 0 ? rp(Math.round((+p * (100 - d)) / 100)) + " (-" + d + "%)" : rp(+p); };
          $("#sp").oninput = fp; $("#sdc").oninput = fp; fp();
          $("#sf").onchange = async (e) => { const x = e.target.files[0]; if (!x) return; const w = $("#sw"); w.textContent = "Memproses"; try { file = await KV.preparePackImage(x); w.style.backgroundImage = `url('${URL.createObjectURL(file.blob)}')`; w.textContent = ""; } catch (er) { w.textContent = "Gagal"; KV.toast(KV.err(er)); } e.target.value = ""; };
        },
        save: async () => {
          const num = (id) => { const v = $(id).value.trim(); return v === "" ? null : Math.max(0, Math.floor(+v)); };
          const buy = $("#sb").value.trim(); if (buy && !/^https?:\/\//i.test(buy)) throw new Error("Tautan beli harus diawali http:// atau https://");
          let url = it ? it.image_url : null;
          if (file) { const n = await KV.uploadCardBlob(file.blob); if (url) KV.removeCardImage(url); url = n; }
          const row = { name: $("#sn").value.trim(), category: $("#sc").value.trim(), description: $("#sd").value.trim(), price: num("#sp"), stock: num("#sk"), buy_url: buy || null, discount_pct: (() => { const d = num("#sdc"); return d && d > 0 ? Math.min(99, d) : null; })(), image_url: url, sort_order: Math.floor(+$("#sr").value) || 0, is_active: $("#sa").checked };
          const r = isNew ? await sb.from("store_items").insert(row) : await sb.from("store_items").update(row).eq("id", it.id);
          if (r.error) throw /discount_pct/.test(r.error.message || "") ? new Error("Kolom diskon belum ada. Jalankan docs/supabase_v1.2.sql di Supabase SQL Editor.") : r.error; KV.audit(isNew ? "store.create" : "store.update", row.name);
        },
        del: isNew ? null : async () => { const r = await sb.from("store_items").delete().eq("id", it.id); if (r.error) throw r.error; if (it.image_url) KV.removeCardImage(it.image_url); KV.audit("store.delete", it.name); },
      });
  }

  // ---- v1.7: grup menu (Ringkasan, Pengguna, Game Kartu, Store, Log) ----
  const GROUPS = [
    { k: "overview", l: "Ringkasan", s: "Statistik pemakaian", ic: "home", c: "var(--lime)" },
    { k: "users", l: "Pengguna & Tier", s: "Akun, tier, koin", ic: "rank", c: "var(--accent)" },
    { k: "game", l: "Game Kartu", s: "Kartu · Set · Pack", ic: "cards", c: "var(--pink)", tabs: [["cards", "Kartu", "cards"], ["sets", "Set", "book"], ["packs", "Pack", "games"]] },
    { k: "gallery", l: "Gallery", s: "Karya · Upload · Suka", ic: "gallery", c: "var(--mint)" },
    { k: "store", l: "Store", s: "Barang · Kode Diskon", ic: "cart", c: "var(--blue)", tabs: [["items", "Barang", "cart"], ["codes", "Kode Diskon", "dollar"]] },
    { k: "konten", l: "Konten", s: "Kartu menu · Changelog", ic: "about", c: "var(--accent)", tabs: [["menu", "Kartu Menu", "tools"], ["cl", "Changelog", "book"]] },
    { k: "tmenu", l: "Tools Menu", s: "Tool · Sub-menu · Menu", ic: "tools", c: "var(--mint)", tabs: [["tl", "Daftar Tool", "tools"], ["tc", "Sub-menu", "cards"], ["tm", "Menu", "settings"]] },
    { k: "broadcast", l: "Broadcast", s: "Kirim ke Notifikasi semua", ic: "bell", c: "var(--blue)" },
    { k: "log", l: "Log Aktivitas", s: "Jejak tindakan admin", ic: "clock", c: "var(--violet)" },
  ];
  const fmtD = (v, long) => new Date(v).toLocaleDateString("id-ID", { day: "numeric", month: long ? "long" : "short", year: "numeric" });
  const fmtT = (v) => new Date(v).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const ago = (v) => { if (!v) return "belum pernah"; const s = Math.max(0, (Date.now() - new Date(v)) / 1000); return s < 90 ? "online" : s < 3600 ? Math.floor(s / 60) + " mnt lalu" : s < 86400 ? Math.floor(s / 3600) + " jam lalu" : Math.floor(s / 86400) + " hari lalu"; };
  function nav() {
    const ge = $("#agroups"), se = $("#asub");
    ge.innerHTML = GROUPS.map((g) => `<button type="button" class="adm-g${g.k === S.g ? " on" : ""}" role="tab" aria-selected="${g.k === S.g}" data-g="${g.k}" style="--c:${g.c}"><span class="gi"><span class="ico i-${g.ic}"></span></span><span class="gt"><b>${g.l}</b><small>${g.s}</small></span></button>`).join("");
    const g = GROUPS.find((x) => x.k === S.g), cur = g.k === "game" ? S.tab : S.sub;
    se.innerHTML = g.tabs ? `<div class="seg adm-sub" id="ssub">${g.tabs.map(([k, l, i]) => `<button type="button" data-s="${k}" class="${k === cur ? "on" : ""}"><span class="ico i-${i}"></span>${l}</button>`).join("")}</div>` : "";
  }
  function go(g, t) {
    S.g = g;
    if (g === "game") { S.tab = t || S.gt || "cards"; S.gt = S.tab; }
    else if (g === "store") { S.tab = "store"; S.sub = t || (S.sub === "codes" ? "codes" : "items"); }
    else if (g === "tmenu") { S.tab = g; S.sub = t || (/^t[lcm]$/.test(S.sub) ? S.sub : "tl"); }
    else if (g === "konten") { S.tab = g; S.sub = t || (S.sub === "cl" ? "cl" : "menu"); }
    else S.tab = g;
    try { sessionStorage.setItem("kv-adm", JSON.stringify([S.g, S.tab, S.sub])); } catch (e) {}
    render();
    if (g === "overview" && !S.ov) loadOv(); if (g === "users" && !S.us.data) loadUsers(); if (g === "log" && !S.logs) loadLogs(); if (g === "broadcast" && !S.bc) loadBc();
  }
  $("#agroups").onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) go(b.dataset.g); };
  $("#asub").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) go(S.g, b.dataset.s); };

  const rpcErr = (e) => KV.err(e);
  // ---- Ringkasan ----
  async function loadOv() {
    S.ovErr = ""; const my = S.days;
    try { const d = await KV.rpc("admin_stats", { p_days: my }); if (my === S.days) { S.ov = d; S.ovAt = Date.now(); } } catch (e) { S.ovErr = e.message; }
    if (S.tab === "overview") render();
  }
  const FEAT = { "page.index": "Beranda", "page.gallery": "Gallery", "page.games": "Games", "page.book": "Book", "page.tools": "Tools", "page.store": "Store", "page.pricing": "Tierlist", "page.tierlist": "Tierlist", "page.portal": "Portal", "page.community": "Community", "page.information": "Information", "page.about": "About", "page.settings": "Settings", "page.search": "Search All", "draw.open": "Buka pack", "login.claim": "Klaim login harian", "store.checkout": "Checkout Store", "idcard.open": "Lihat ID Card" };
  const fname = (f) => FEAT[f] || f;
  function viewOverview(el) {
    const d = S.ov, seg = `<div class="seg" id="rng" style="margin-bottom:.9rem">${[7, 30, 90].map((n) => `<button data-d="${n}" class="${S.days === n ? "on" : ""}">${n} hari</button>`).join("")}</div>`;
    const head = `<div class="sec-h"><h2>Ringkasan</h2><span class="cap">${S.days} hari terakhir</span></div><div class="adm-bar"><span class="adm-live"><i class="lamp"></i> Auto-refresh 30 dtk${S.ovAt ? " · " + new Date(S.ovAt).toLocaleTimeString("id-ID") : ""}</span><button class="btn blue sm" id="ovr" type="button">Muat ulang</button></div>` + seg;
    const bindR = () => { const r = el.querySelector("#ovr"); if (r) r.onclick = () => { S.ov = null; render(); loadOv(); }; el.querySelectorAll("#rng button").forEach((b) => (b.onclick = () => { S.days = +b.dataset.d; S.ov = null; render(); loadOv(); })); };
    if (S.ovErr) { el.innerHTML = head + `<div class="card empty">${esc(S.ovErr)}</div>`; return bindR(); }
    if (!d) { el.innerHTML = head + `<div class="sk-stats" aria-hidden="true">${Array.from({ length: 5 }, () => `<div class="sk-card"><i class="sk sk-l w60"></i><i class="sk sk-big"></i><i class="sk sk-l w40"></i></div>`).join("")}</div><div class="sk-card" aria-hidden="true"><i class="sk sk-l w40"></i><i class="sk sk-l w100" style="height:5rem"></i></div>`; return bindR(); }
    const t = d.tiers, mem = Math.max(0, t.total - t.premium - t.legend), tot = Math.max(1, t.total);
    const daily = d.daily || [], mx = Math.max(1, ...daily.map((x) => x.events));
    const feats = d.features || [], fm = Math.max(1, ...feats.map((f) => f.n));
    const stat = (l, v, s, id) => `<div class="adm-st"${id ? ` id="${id}"` : ""}><span>${l}</span><b>${v}</b><small>${s || "&nbsp;"}</small></div>`;
    const c = { m: "var(--mint)", p: "var(--accent)", l: "var(--violet)" };
    el.innerHTML = head +
      `<div class="adm-stats">${stat("Total pengguna", d.users_total, "+" + d.users_new + " baru")}${stat("Online sekarang", window.KVOnline && KVOnline.count != null ? KVOnline.count : d.online_now, "live realtime", "st-online")}${stat("Pengguna aktif", d.active_users, "dalam " + S.days + " hari")}${stat("Total aksi", d.events_total, "buka halaman & fitur")}${stat("Langganan aktif", d.grants_active, "Premium + Legend")}</div>` +
      `<div class="adm-2"><div class="card"><h3>Aktivitas harian</h3><small class="muted">Jumlah aksi per hari${S.days > 30 ? ", 30 hari terakhir" : ""}</small>` +
      (daily.length ? `<div class="adm-bars" role="img" aria-label="Grafik aktivitas harian">${daily.map((x) => `<i style="height:${Math.max(3, Math.round((x.events / mx) * 100))}%" title="${x.d}: ${x.events} aksi, ${x.users} pengguna"></i>`).join("")}</div><div class="adm-ax"><span>${fmtD(daily[0].d)}</span><span>${fmtD(daily[daily.length - 1].d)}</span></div>` : `<p class="muted">Belum ada data.</p>`) + `</div>` +
      `<div class="card"><h3>Sebaran tier</h3><small class="muted">${t.total} akun terdaftar</small><div class="adm-tier"><i style="width:${(mem / tot) * 100}%;background:${c.m}"></i><i style="width:${(t.premium / tot) * 100}%;background:${c.p}"></i><i style="width:${(t.legend / tot) * 100}%;background:${c.l}"></i></div><div class="adm-leg"><span style="--c:${c.m}">Member ${mem}</span><span style="--c:${c.p}">Premium ${t.premium}</span><span style="--c:${c.l}">Legend ${t.legend}</span></div>` +
      `<h3 style="margin-top:1rem">Segera berakhir (7 hari)</h3>` + ((d.expiring || []).length ? d.expiring.map((x) => `<button class="adm-urow" data-ex="${esc(x.email)}"><span class="ut"><b>${esc(x.nickname || x.email)}</b><small>${esc(x.email)}</small></span><span class="ur">${KV.tierTag({ tier: x.tier })}<small>${KV.fdt(x.ends_at, 1)}</small></span></button>`).join("") : `<p class="muted" style="margin:.4rem 0 0">Tidak ada.</p>`) + `</div></div>` +
      `<div class="card" id="ovon" style="margin-top:1rem;padding:.6rem"></div>` +
      `<div class="card"><h3>Pemakaian fitur</h3><small class="muted">Jumlah aksi per fitur dan pengguna unik, ${S.days} hari terakhir</small>` +
      (feats.length ? feats.map((f, i) => `<div class="adm-fr"><span>${esc(fname(f.feature))}</span><div class="tr"><i style="width:${Math.max(2, (f.n / fm) * 100)}%;--c:${COLS[i % COLS.length]}"></i></div><em>${f.n} · ${f.users} user</em></div>`).join("") : `<p class="muted">Belum ada pemakaian tercatat. Data terisi setelah pengguna membuka halaman.</p>`) + `</div>` +
      `<div class="adm-stats" style="margin-top:1rem">${stat("Kartu", S.cards.length, S.cards.filter((x) => x.is_active).length + " aktif")}${stat("Set", S.sets.length, S.sets.filter((x) => x.is_active).length + " aktif")}${stat("Pack", S.packs.length, S.packs.filter((x) => x.is_active).length + " aktif")}${stat("Barang Store", S.store.length, S.codes.length + " kode diskon")}</div>`;
    bindR(); if (window.KVOnline && $("#ovon")) KVOnline.listInto($("#ovon"), 5);
    el.querySelectorAll("[data-ex]").forEach((b) => (b.onclick = async () => { S.us.q = b.dataset.ex; S.us.page = 0; S.g = "users"; S.tab = "users"; await loadUsers(); go("users"); const u = S.us.data && S.us.data.rows.find((r) => r.email === b.dataset.ex); if (u) tierForm(u); }));
  }

  // ---- Pengguna & Tier ----
  const PER = 15; let usT = 0;
  const TIER_F = [["all", "Semua"], ["member", "Member"], ["premium", "Premium"], ["legend", "Legend"], ["soon", "Segera berakhir"], ["admin", "Admin"]];
  const SORTS = [["recent", "Urutan server"], ["name", "Nama A-Z"], ["usage", "Paling aktif"], ["seen", "Terakhir online"], ["until", "Berakhir terdekat"]];
  const localMode = () => S.us.tier !== "all" || S.us.sort !== "recent";
  const skUsers = (n) => Array.from({ length: n }, () => `<div class="sk-urow" aria-hidden="true"><i class="sk sk-av"></i><span class="sk-t"><i class="sk sk-l w60"></i><i class="sk sk-l w80"></i></span><i class="sk sk-pill"></i></div>`).join("");
  async function loadUsers() {
    S.us.err = ""; const my = ++usT, local = localMode();
    try { const d = await KV.rpc("admin_users", { p_q: S.us.q, p_limit: local ? 500 : PER, p_offset: local ? 0 : S.us.page * PER }); if (my === usT) S.us.data = d; } catch (e) { S.us.err = e.message; }
    if (S.tab === "users") render();
  }
  // ---- ekspor CSV (sel berawalan = + - @ diberi petik agar tidak dieksekusi sebagai rumus di Excel/Sheets) ----
  function csvDownload(name, head, rows) {
    const cell = (v) => { let t = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const body = [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob(["﻿" + body], { type: "text/csv;charset=utf-8" }));
    a.href = url; a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  async function exportUsers(btn) {
    btn.disabled = true;
    try {
      const d = await KV.rpc("admin_users", { p_q: S.us.q, p_limit: 1000, p_offset: 0 });
      csvDownload("kazuverse-pengguna", ["email", "nickname", "peran", "tier", "tier_berakhir", "terakhir_online", "aksi_30_hari"], d.rows.map((r) => [r.email, r.nickname, r.role, r.tier, r.tier_until || "", r.last_seen || "", r.usage_30d]));
      KV.audit("export.users", d.rows.length + " baris"); KV.toast(d.rows.length + " pengguna diekspor.");
    } catch (e) { KV.toast(KV.err(e)); }
    btn.disabled = false;
  }
  const soonEnd = (r) => r.role !== "admin" && r.tier !== "member" && r.tier_until && new Date(r.tier_until) - Date.now() < 7 * 864e5;
  function viewUsers(el) {
    const u = S.us, d = u.data, local = localMode();
    let rows = d ? d.rows : [];
    if (d && local) {
      rows = rows.filter((r) => u.tier === "all" || (u.tier === "soon" ? soonEnd(r) : u.tier === "admin" ? r.role === "admin" : r.role !== "admin" && r.tier === u.tier));
      const cmp = { name: (a, b) => String(a.nickname || a.email).localeCompare(String(b.nickname || b.email)), usage: (a, b) => (b.usage_30d || 0) - (a.usage_30d || 0), seen: (a, b) => new Date(b.last_seen || 0) - new Date(a.last_seen || 0), until: (a, b) => (a.tier_until ? new Date(a.tier_until) : 9e15) - (b.tier_until ? new Date(b.tier_until) : 9e15) }[u.sort];
      if (cmp) rows = rows.slice().sort(cmp);
    }
    const total = d ? (local ? rows.length : d.total) : 0, pages = Math.max(1, Math.ceil(total / PER)); if (u.page > pages - 1) u.page = pages - 1;
    const shown = local ? rows.slice(u.page * PER, u.page * PER + PER) : rows;
    el.innerHTML = `<div class="sec-h"><h2>Pengguna & Tier</h2><span class="cap">${d ? total : "-"} akun</span></div>` +
      `<div class="tb2"><input id="uq" type="search" placeholder="Cari email atau nickname" value="${esc(u.q)}" aria-label="Cari pengguna" maxlength="80"><select id="us" aria-label="Urutkan">${opt(SORTS, u.sort)}</select><button class="btn blue sm" id="ux" type="button">Ekspor CSV</button></div>` +
      `<div class="adm-chips" id="uf" role="tablist" aria-label="Filter tier">${TIER_F.map(([k, l]) => `<button type="button" data-f="${k}" class="${u.tier === k ? "on" : ""}">${l}</button>`).join("")}</div>` +
      (u.err ? `<div class="card empty">${esc(u.err)}</div>` : !d ? skUsers(6) : shown.length ? shown.map((r) => {
        const au = KV.safeUrl(r.avatar_url);
        return `<button class="adm-urow" data-uid="${esc(r.id)}"><span class="avatar" ${au ? `style="background-image:url('${au}')"` : ""}>${au ? "" : '<span class="ico i-user"></span>'}</span><span class="ut"><b>${esc(r.nickname || r.email.split("@")[0])}</b><small>${esc(r.email)}</small></span><span class="ur">${KV.tierTag({ tier: r.tier })}<small>${r.role === "admin" ? "admin" : r.tier !== "member" && r.tier_until ? (KV.isPerm(r.tier_until) ? "permanen" : "sampai " + KV.fdt(r.tier_until, 1)) : ago(r.last_seen)} · ${r.usage_30d} aksi</small></span></button>`;
      }).join("") + `<div class="bk-nav" style="margin-top:.9rem"><button class="ibtn" data-prev aria-label="Sebelumnya"${u.page ? "" : " disabled"}><span class="ico i-arrow r180"></span></button><span class="cap">Halaman ${u.page + 1} / ${pages}</span><button class="ibtn" data-next aria-label="Berikutnya"${u.page < pages - 1 ? "" : " disabled"}><span class="ico i-arrow"></span></button></div>` : `<div class="card empty">Tidak ada pengguna.</div>`);
    const q = $("#uq"); let t = 0;
    q.oninput = () => { clearTimeout(t); t = setTimeout(() => { S.us.q = q.value.trim(); S.us.page = 0; loadUsers().then(() => { const n = $("#uq"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }, 350); };
    $("#us").onchange = (e) => { u.sort = e.target.value; u.page = 0; u.data = null; render(); loadUsers(); };
    $("#uf").onclick = (e) => { const b = e.target.closest("[data-f]"); if (!b || b.dataset.f === u.tier) return; u.tier = b.dataset.f; u.page = 0; u.data = null; render(); loadUsers(); };
    $("#ux").onclick = (e) => exportUsers(e.currentTarget);
    el.querySelectorAll("[data-uid]").forEach((b) => (b.onclick = () => tierForm(shown.find((r) => r.id === b.dataset.uid))));
    const pv = el.querySelector("[data-prev]"), nx = el.querySelector("[data-next]");
    if (pv) pv.onclick = () => { if (u.page > 0) { u.page--; local ? render() : loadUsers(); } };
    if (nx) nx.onclick = () => { u.page++; local ? render() : loadUsers(); };
  }
  // kalender realtime: tambah bulan dengan penjepit akhir bulan; jam berakhir = jam aktivasi (otomatis) atau jam yang diatur manual (waktu perangkat)
  const addMonths = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); x.setHours(d.getHours(), d.getMinutes(), 0, 0); return x; };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), 0, 0);
  const DUR = [["d7", "7 hari", (n) => addDays(n, 7)], ["m1", "1 bulan", (n) => addMonths(n, 1)], ["m3", "3 bulan", (n) => addMonths(n, 3)], ["m6", "6 bulan", (n) => addMonths(n, 6)], ["y1", "1 tahun", (n) => addMonths(n, 12)], ["pm", "Permanen", null], ["cu", "Pilih tanggal", null]];
  async function tierForm(u) {
    if (!u) return;
    let dur = KV.isPerm(u.tier_until) && u.tier !== "member" ? "pm" : "m1", detail = null, cm = "auto";
    const isAdm = u.role === "admin", pad = (x) => String(x).padStart(2, "0"), ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const endOf = () => {
      const now = new Date(); let e;
      if (dur === "pm") return new Date(KV.PERM_ISO);
      if (dur === "cu") { const v = $("#tu").value; if (!v) return null; const [y, m, dd] = v.split("-").map(Number); e = new Date(y, m - 1, dd, now.getHours(), now.getMinutes(), 0, 0); }
      else e = DUR.find((x) => x[0] === dur)[2](now);
      const tm = cm === "manual" ? $("#tm").value : "";
      if (cm === "manual" && !tm) return null;
      if (tm) { const [h, mi] = tm.split(":").map(Number); e.setHours(h, mi, 0, 0); }
      return e;
    };
    open("Atur akun: " + (u.nickname || u.email),
      `<div class="row" style="margin-bottom:.8rem">${KV.tierTag({ tier: u.tier }, "lg")}<small class="muted">${esc(u.email)}</small></div>` +
      `<div class="adm-info"><div><small>Terakhir aktif</small><b>${esc(ago(u.last_seen))}</b></div><div><small>Aksi 30 hari</small><b>${u.usage_30d || 0}x</b></div><div><small>Masa tier</small><b>${isAdm ? "Selamanya" : u.tier === "member" ? "-" : u.tier_until ? (KV.isPerm(u.tier_until) ? "Permanen" : "s/d " + KV.fdt(u.tier_until, 1)) : "Tanpa batas"}</b></div><div><small>Peran</small><b>${isAdm ? "Admin" : "Pengguna"}</b></div></div>` +
      (isAdm ? `<div class="card empty" style="margin-bottom:.8rem">Akun admin selalu Legend. Tier tidak bisa diubah.</div>` :
      fld("Tier", `<select id="tt"><option value="member">Member (Free, cabut langganan)</option><option value="premium">Premium</option><option value="legend">Legend</option></select>`, "tt") +
      `<div id="tw"><div class="field"><label>Masa berlangganan (mulai hari ini)</label><div class="adm-dur" id="td">${DUR.map(([k, l]) => `<button type="button" data-k="${k}" class="${k === dur ? "on" : ""}">${l}</button>`).join("")}</div></div>` +
      fld("Tanggal berakhir sendiri", `<input id="tu" type="date" min="${ymd(new Date())}" disabled>`, "tu") +
      `<div class="field"><label>Jam berakhir</label><div class="adm-dur" id="tc"><button type="button" data-m="auto" class="on">Otomatis (jam aktivasi)</button><button type="button" data-m="manual">Atur manual</button></div><input id="tm" type="time" disabled style="margin-top:.4rem"><small>Otomatis: berakhir pada jam yang sama saat diaktifkan sekarang. Zona waktu mengikuti perangkat admin.</small></div>` +
      `<div class="adm-pv" id="tp"></div>` + fld("Catatan (opsional, mis. bukti bayar)", `<input id="tn" maxlength="200" placeholder="Contoh: transfer 25K via DM">`, "tn") + `</div>`) +
      `<div class="field"><label>Tambah koin</label><div class="row2"><input id="tk" type="number" min="-1000" max="1000" step="1" placeholder="Contoh: 10"><button type="button" class="btn lime sm" id="tkg">Tambah koin</button></div><small>Angka negatif mengurangi. Terpisah dari tombol Simpan.</small></div>` +
      `<div class="adm-acts" id="ta"></div><div id="th" class="muted"><i class="sk sk-l w60"></i><i class="sk sk-l w80"></i><i class="sk sk-l w40"></i></div>`,
      {
        onOpen: () => {
          if (!isAdm) {
            const tt = $("#tt"), pv = $("#tp"); tt.value = u.tier === "legend" ? "legend" : u.tier === "premium" ? "premium" : "premium";
            const upd = () => {
              $("#tw").hidden = tt.value === "member";
              $("#td").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.k === dur)); $("#tu").disabled = dur !== "cu"; $("#tu").closest(".field").hidden = dur === "pm"; $("#tc").closest(".field").hidden = dur === "pm";
              $("#tc").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.m === cm)); $("#tm").disabled = cm !== "manual";
              const e = tt.value === "member" ? null : endOf(), now = new Date();
              const dl = e ? Math.floor((e - now) / 864e5) : 0, hl = e ? Math.floor(((e - now) % 864e5) / 36e5) : 0;
              pv.innerHTML = tt.value === "member" ? "Tier kembali ke Member sekarang." : dur === "pm" ? `Mulai: ${KV.fdt(now)}<br>Berakhir: <b>Permanen</b> (tanpa batas waktu)<small>Langganan tidak habis sendiri. Admin bisa menghentikannya kapan saja lewat tombol Cabut tier. Pengguna menerima notifikasi langganan aktif permanen.</small>` : e ? `Mulai: ${KV.fdt(now)}<br>Berakhir: ${KV.fdt(e)} (${dl} hari ${hl} jam)${e <= now ? '<br><b style="color:#e5234b">Waktu berakhir sudah lewat.</b>' : ""}<small>Pengguna diberi pengingat 3 hari, 1 hari, dan 1 jam sebelum habis. Setelah itu tier otomatis kembali ke Member dan pengguna diberi tawaran berlangganan.</small>` : cm === "manual" && dur !== "cu" || cm === "manual" ? "Isi jam berakhir (dan tanggal bila memilih tanggal sendiri)." : "Pilih tanggal berakhir.";
            };
            $("#tc").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; cm = b.dataset.m; if (cm === "manual" && !$("#tm").value) { const n = new Date(); $("#tm").value = String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0"); } upd(); }; $("#tm").oninput = upd;
            tt.onchange = upd; $("#td").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; dur = b.dataset.k; upd(); }; $("#tu").oninput = upd; upd();
          }
          const ta = $("#ta"), done = async (msg) => { KV.toast(msg); window.KVSfx && KVSfx.play("newcard", 1, 0.9, 0); dlg.close(); S.ov = null; await loadUsers(); };
          const grant = (t, e, note) => KV.rpc("admin_grant_tier", { p_user: u.id, p_tier: t, p_until: e ? e.toISOString() : null, p_note: note || null });
          ta.innerHTML = `<button type="button" class="btn sm" id="tcp">Salin email</button>` + (!isAdm && u.tier !== "member" ? `<span class="cap" style="width:100%;margin:0">${KV.isPerm(u.tier_until) ? "Langganan permanen: tidak perlu diperpanjang" : "Perpanjang dari tanggal berakhir"}</span>${KV.isPerm(u.tier_until) ? "" : `<button type="button" class="btn lime sm" data-ext="7d">+7 hari</button><button type="button" class="btn lime sm" data-ext="1m">+1 bulan</button><button type="button" class="btn lime sm" data-ext="3m">+3 bulan</button>`}<button type="button" class="btn pink sm" id="trv" style="width:100%">Cabut tier (kembali ke Member)</button>` : "");
          $("#tcp").onclick = async () => { try { await navigator.clipboard.writeText(u.email); KV.toast("Email disalin."); } catch (e) { KV.toast("Gagal menyalin."); } };
          ta.querySelectorAll("[data-ext]").forEach((b) => (b.onclick = async () => {
            const k = b.dataset.ext, cur = u.tier_until && new Date(u.tier_until) > new Date() ? new Date(u.tier_until) : new Date(), e = k === "7d" ? addDays(cur, 7) : addMonths(cur, k === "1m" ? 1 : 3);
            b.disabled = true; try { await grant(u.tier, e, "Perpanjang " + b.textContent); KV.audit("tier.extend", u.email + " s/d " + ymd(e) + " " + String(e.getHours()).padStart(2, "0") + ":" + String(e.getMinutes()).padStart(2, "0")); await done(KV.TIERS[u.tier] + " diperpanjang sampai " + KV.fdt(e)); } catch (x) { KV.toast(KV.err(x)); b.disabled = false; }
          }));
          const rv = $("#trv"); if (rv) rv.onclick = async () => {
            if (!rv.dataset.sure) { rv.dataset.sure = 1; rv.textContent = "Yakin cabut tier? Ketuk lagi"; setTimeout(() => { if (rv.isConnected) { delete rv.dataset.sure; rv.textContent = "Cabut tier (kembali ke Member)"; } }, 4000); return; }
            rv.disabled = true; try { await grant("member", null, null); KV.audit("tier.revoke", u.email); await done("Tier dicabut, " + u.email + " kembali ke Member."); } catch (x) { KV.toast(KV.err(x)); rv.disabled = false; }
          };
          $("#tk").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("#tkg").click(); } };
          $("#tkg").onclick = async () => {
            const n = parseInt($("#tk").value, 10); if (!n || Math.abs(n) > 1000) return KV.toast("Jumlah 1 sampai 1000.");
            const b = $("#tkg"); b.disabled = true;
            const { error } = await sb.rpc("admin_grant_draws", { p_email: u.email, p_amount: n }); b.disabled = false;
            if (error) return KV.toast(/could not find the function|does not exist/i.test(error.message || "") ? "Jalankan docs/supabase_v0.9.sql di Supabase." : KV.err(error));
            KV.audit("token.grant", u.email + " " + (n > 0 ? "+" : "") + n); KV.toast((n > 0 ? "+" : "") + n + " koin untuk " + u.email); $("#tk").value = "";
          };
          sb.rpc("admin_user_detail", { p_user: u.id }).then(({ data, error }) => {
            const h = $("#th"); if (!h) return; if (error || !data) { h.innerHTML = ""; return; }
            const SN = { active: "aktif", expired: "habis", revoked: "dicabut", replaced: "diganti" };
            h.innerHTML = `<h3 style="margin:.2rem 0 .3rem">Riwayat tier</h3>` + (data.grants.length ? data.grants.map((g) => `<div class="adm-log"><code>${esc(g.tier)}</code><span>${fmtD(g.starts_at)} → ${fmtD(g.ends_at)}${g.note ? " · " + esc(g.note) : ""}</span><em>${SN[g.status] || esc(g.status)}</em></div>`).join("") : `<small>Belum ada.</small>`) +
              `<h3 style="margin:.8rem 0 .3rem">Pemakaian 30 hari</h3>` + (data.usage.length ? data.usage.map((x) => `<div class="adm-log"><span>${esc(fname(x.feature))}</span><em>${x.n}x</em></div>`).join("") : `<small>Belum ada.</small>`);
          });
        },
        save: async () => {
          if (isAdm) throw new Error("Akun admin selalu Legend.");
          const t = $("#tt").value, e = t === "member" ? null : endOf();
          if (t !== "member" && (!e || e <= new Date())) throw new Error("Pilih tanggal dan jam berakhir di masa depan.");
          await KV.rpc("admin_grant_tier", { p_user: u.id, p_tier: t, p_until: e ? e.toISOString() : null, p_note: t === "member" ? null : $("#tn").value.trim() || null });
          KV.audit("tier." + t, u.email + (e && KV.isPerm(e) ? " permanen" : e ? " s/d " + ymd(e) + " " + String(e.getHours()).padStart(2, "0") + ":" + String(e.getMinutes()).padStart(2, "0") : "")); KV.toast(t === "member" ? "Tier dicabut: " + u.email : KV.isPerm(e) ? KV.TIERS[t] + " aktif permanen." : KV.TIERS[t] + " aktif sampai " + KV.fdt(e));
          window.KVSfx && KVSfx.play("newcard", 1, 0.9, 0); await loadUsers(); S.ov = null;
        },
      });
  }

  // ---- Broadcast (v1.9): pesan ke Notifikasi semua pengguna, bisa tampil sebagai popup ----
  const BC_LV = [["info", "Pengumuman"], ["update", "Update"], ["promo", "Promo"], ["warning", "Penting"]];
  const BC_DAYS = [["1", "1 hari"], ["7", "7 hari"], ["14", "14 hari"], ["30", "30 hari"], ["0", "Tanpa batas"]];
  const bcLink = (v) => !v || (/^[a-z0-9_./#?=&-]{1,120}$/i.test(v) && !/^\/\//.test(v) && !/^\./.test(v));
  async function loadBc() {
    S.bcErr = ""; try { S.bc = await KV.rpc("admin_broadcast_list"); } catch (e) { S.bcErr = /could not find the function|does not exist|schema cache/i.test(e.message || "") ? "Fitur Broadcast belum aktif. Jalankan docs/supabase_v1.9.sql di Supabase SQL Editor." : e.message; S.bc = S.bc || []; }
    if (S.tab === "broadcast") render();
  }
  function viewBroadcast(el) {
    const D = S.bcDraft, list = S.bc;
    el.innerHTML = `<div class="sec-h"><h2>Broadcast</h2><span class="cap">${list ? list.length : "-"} terkirim</span></div>` +
      `<form class="card adm-bc" id="bcf" autocomplete="off"><div class="field"><label for="bl">Jenis</label><select id="bl">${opt(BC_LV, D.level)}</select></div>` +
      fld("Judul", `<input id="bt" maxlength="120" required placeholder="Contoh: Maintenance malam ini" value="${esc(D.title)}">`, "bt") +
      fld("Isi pesan (opsional)", `<textarea id="bb" maxlength="500" placeholder="Tulis detail singkat. Maks 500 karakter.">${esc(D.body)}</textarea>`, "bb") +
      fld("Tautan tujuan (opsional, relatif)", `<input id="bk" maxlength="120" placeholder="Contoh: pricing atau about#changelog" value="${esc(D.link)}">`, "bk") +
      `<div class="row2"><div class="field"><label for="bd">Berlaku</label><select id="bd">${opt(BC_DAYS, D.days)}</select></div></div>` +
      sw("bp", D.popup, "Tampilkan juga sebagai popup (sekali per pengguna)") +
      `<div class="adm-bcprev" id="bv"></div><div class="row"><button class="btn lime" id="bs" type="submit">Kirim ke semua pengguna</button></div></form>` +
      `<h3 style="margin:1.2rem 0 .3rem">Riwayat</h3>` +
      (S.bcErr ? `<div class="card empty">${esc(S.bcErr)}</div>` : !list ? KV.skel("row", 3) : list.length ? list.map((x) => `<div class="adm-bcrow"><b>${esc(x.title)}</b><small>${esc((BC_LV.find((l) => l[0] === x.level) || [])[1] || x.level)} · ${fmtT(x.created_at)} · dibaca ${x.reads}x${x.expires_at ? " · sampai " + fmtD(x.expires_at) : ""}${x.popup ? " · popup" : ""}${x.link ? " · " + esc(x.link) : ""}</small>${x.body ? `<p style="margin:.3rem 0 0">${esc(x.body)}</p>` : ""}<div class="row" style="margin-top:.4rem"><button class="btn pink sm" data-del="${x.id}" type="button">Hapus</button></div></div>`).join("") : `<div class="card empty">Belum ada broadcast.</div>`);
    const f = (id) => $("#" + id), pv = () => {
      D.level = f("bl").value; D.title = f("bt").value; D.body = f("bb").value; D.link = f("bk").value.trim(); D.days = f("bd").value; D.popup = f("bp").checked;
      const l = BC_LV.find((x) => x[0] === D.level)[1];
      f("bv").innerHTML = `<small class="muted">Pratinjau di Notifikasi</small><div class="nt-i" style="--c:var(--blue);margin-top:.4rem;cursor:default"><span class="nt-ic"><span class="ico i-bell"></span></span><span><b>${esc(D.title || "Judul broadcast")}</b>${D.body ? `<small>${esc(D.body)}</small>` : ""}<em>${esc(l)} · Baru saja</em></span></div>` + (bcLink(D.link) ? "" : `<small style="color:#e5234b">Tautan harus relatif, mis. pricing atau about#changelog.</small>`);
    };
    ["bl", "bt", "bb", "bk", "bd", "bp"].forEach((id) => (f(id).oninput = f(id).onchange = pv)); pv();
    f("bcf").onsubmit = async (e) => {
      e.preventDefault(); pv();
      if (!D.title.trim()) return KV.toast("Judul wajib diisi."); if (!bcLink(D.link)) return KV.toast("Tautan harus relatif (tanpa http).");
      const b = f("bs"); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Yakin kirim ke SEMUA pengguna? Ketuk lagi"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "Kirim ke semua pengguna"; } }, 4000); return; }
      b.disabled = true;
      try {
        await KV.rpc("admin_broadcast", { p_title: D.title.trim(), p_body: D.body.trim(), p_level: D.level, p_link: D.link || null, p_popup: D.popup, p_days: parseInt(D.days, 10) || 0 });
        KV.audit("broadcast.send", D.title.trim().slice(0, 100)); KV.toast("Broadcast terkirim."); window.KVSfx && KVSfx.play("newcard", 1, 0.9, 0);
        S.bcDraft = { level: "info", title: "", body: "", link: "", popup: false, days: "14" }; S.bc = null; render(); loadBc();
      } catch (x) { KV.toast(KV.err(x)); b.disabled = false; }
    };
    el.querySelectorAll("[data-del]").forEach((d) => (d.onclick = async () => {
      if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = "Yakin hapus?"; return; }
      d.disabled = true; try { await KV.rpc("admin_broadcast_delete", { p_id: Number(d.dataset.del) }); KV.audit("broadcast.delete", d.dataset.del); KV.toast("Broadcast dihapus."); S.bc = null; render(); loadBc(); } catch (x) { KV.toast(KV.err(x)); d.disabled = false; }
    }));
  }

  // ---- Log aktivitas ----
  async function loadLogs() {
    const r = await sb.from("audit_log").select("*").order("created_at", { ascending: false }).limit(500);
    S.logs = r.error ? { err: KV.err(r.error), rows: [] } : { rows: r.data }; if (S.tab === "log") render();
  }
  const catOf = (a) => String(a || "lain").split(".")[0] || "lain";
  const RANGES = [[0, "Semua waktu"], [1, "24 jam"], [7, "7 hari"], [30, "30 hari"]];
  function viewLog(el) {
    const L = S.logs, q = S.logQ.toLowerCase(), since = S.logDays ? Date.now() - S.logDays * 864e5 : 0;
    const base = L ? L.rows.filter((x) => !since || new Date(x.created_at) >= since) : [], cats = [...new Set(base.map((x) => catOf(x.action)))].sort();
    const rows = base.filter((x) => (S.logCat === "all" || catOf(x.action) === S.logCat) && (!q || String(x.action).toLowerCase().includes(q) || String(x.target || "").toLowerCase().includes(q)));
    el.innerHTML = `<div class="sec-h"><h2>Log Aktivitas</h2><span class="cap">${L ? rows.length : "-"} entri</span></div><div class="tb2"><input id="lq" type="search" placeholder="Cari tindakan atau target" value="${esc(S.logQ)}" aria-label="Cari log"><select id="lt" aria-label="Rentang waktu">${opt(RANGES.map(([v, l]) => [String(v), l]), String(S.logDays))}</select><button class="btn blue sm" id="lr">Muat ulang</button><button class="btn sm" id="lx" type="button"${rows.length ? "" : " disabled"}>Ekspor CSV</button></div>` +
      (L && cats.length ? `<div class="adm-chips" id="lc">${["all", ...cats].map((c) => `<button type="button" data-c="${esc(c)}" class="${S.logCat === c ? "on" : ""}">${c === "all" ? "Semua" : esc(c)}</button>`).join("")}</div>` : "") +
      (!L ? `<div class="card">${Array.from({ length: 6 }, () => `<div class="adm-log" aria-hidden="true"><i class="sk sk-pill" style="width:4rem"></i><i class="sk sk-l w60" style="flex:1"></i></div>`).join("")}</div>` : L.err ? `<div class="card empty">${esc(L.err)}</div>` : rows.length ? `<div class="card">${rows.map((x) => `<div class="adm-log"><code>${esc(x.action)}</code><span>${esc(x.target || "")}</span><em>${fmtT(x.created_at)}</em></div>`).join("")}</div>` : `<div class="card empty">Belum ada log.</div>`);
    $("#lq").oninput = (e) => { S.logQ = e.target.value; const p = e.target.selectionStart; render(); const n = $("#lq"); n.focus(); n.setSelectionRange(p, p); };
    $("#lt").onchange = (e) => { S.logDays = +e.target.value; render(); };
    const lc = $("#lc"); if (lc) lc.onclick = (e) => { const b = e.target.closest("[data-c]"); if (b) { S.logCat = b.dataset.c; render(); } };
    $("#lr").onclick = () => { S.logs = null; render(); loadLogs(); };
    $("#lx").onclick = () => { csvDownload("kazuverse-log", ["waktu", "tindakan", "target"], rows.map((x) => [x.created_at, x.action, x.target || ""])); KV.audit("export.log", rows.length + " baris"); };
  }

  document.addEventListener("kv-online", (e) => { const n = document.querySelector("#st-online b"); if (n && e.detail && e.detail.count != null) n.textContent = e.detail.count; });
  setInterval(() => { if (S.tab === "overview" && !document.hidden && !dlg.open) loadOv(); }, 30000);
  try { const r = JSON.parse(sessionStorage.getItem("kv-adm") || "null"); if (r && GROUPS.some((g) => g.k === r[0])) { S.g = r[0]; S.tab = r[1]; S.sub = r[2] || "items"; if (S.g === "game") S.gt = S.tab; } } catch (e) {}
  $("#app").hidden = false;
  load();
  if (S.g === "overview") loadOv(); else if (S.g === "users") loadUsers(); else if (S.g === "log") loadLogs(); else if (S.g === "broadcast") loadBc();
})();
