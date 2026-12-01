// Panel admin v1.3 (submenu Kode Diskon) / v1.2 (diskon barang Store) / v1.1 (tab Store: barang jualan) — v0.8 (grup kapsul per set, desain bungkus pack): kartu, set, pack (+ auto crop & baca gambar, mekanik campuran). Keamanan asli = RLS di database (is_admin()).
(async function () {
  const admin = await KV.requireAdmin();
  if (!admin) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RAR = [["C", "Common"], ["U", "Uncommon"], ["R", "Rare"], ["SR", "Super Rare"], ["UR", "Ultra Rare"], ["LGND", "Legendary"], ["MYTH", "Mythical"]];
  const MECH = [["swipe", "Swipe Pack"], ["spin", "Spin Wheel"], ["tap", "Tap Rush"], ["hold", "Hold Charge"], ["mix", "Campuran (semua mekanik)"]];
  const DROP = { C: 50, U: 25, R: 12, SR: 7, UR: 3.5, LGND: 2, MYTH: 0.5 };
  let S = { tab: "cards", sets: [], cards: [], packs: [], store: [], storeErr: "", codes: [], codesErr: "", sub: "items", q: "", fset: "", frar: "" };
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
    document.querySelectorAll("#atabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === S.tab));
    const el = $("#panel");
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
  const subSeg = () => `<div class="seg" id="ssub" style="margin-bottom:.8rem"><button data-s="items" class="${S.sub === "items" ? "on" : ""}">Barang</button><button data-s="codes" class="${S.sub === "codes" ? "on" : ""}">Kode Diskon</button></div>`;
  const bindSub = (el) => el.querySelectorAll("#ssub button").forEach((b) => (b.onclick = () => { S.sub = b.dataset.s; render(); }));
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

  $("#atabs").onclick = (e) => { const b = e.target.closest("button"); if (b) { S.tab = b.dataset.t; render(); } };
  $("#app").hidden = false;
  load();
})();
