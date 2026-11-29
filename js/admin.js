// Panel admin v0.7: kartu, set, pack (+ auto crop & baca gambar, mekanik campuran). Keamanan asli = RLS di database (is_admin()).
(async function () {
  const admin = await KV.requireAdmin();
  if (!admin) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RAR = [["C", "Common"], ["U", "Uncommon"], ["R", "Rare"], ["SR", "Super Rare"], ["UR", "Ultra Rare"], ["LGND", "Legendary"], ["MYTH", "Mythical"]];
  const MECH = [["swipe", "Swipe Pack"], ["spin", "Spin Wheel"], ["tap", "Tap Rush"], ["hold", "Hold Charge"], ["mix", "Campuran (semua mekanik)"]];
  const DROP = { C: 50, U: 25, R: 12, SR: 7, UR: 3.5, LGND: 2, MYTH: 0.5 };
  let S = { tab: "cards", sets: [], cards: [], packs: [], q: "", fset: "", frar: "" };
  const dlg = $("#dlg");

  async function load() {
    const [a, b, c] = await Promise.all([
      sb.from("sets").select("*").order("sort_order").order("created_at"),
      sb.from("cards").select("*").order("number"),
      sb.from("packs").select("*").order("created_at"),
    ]);
    const err = a.error || b.error || c.error;
    if (err) return KV.toast(KV.err(err));
    S.sets = a.data; S.cards = b.data; S.packs = c.data; render();
  }
  const setName = (id) => (S.sets.find((s) => s.id === id) || {}).name || "Tanpa set";
  const rar = (r) => `<span class="rar r-${r}">${r}</span>`;
  const opt = (arr, cur) => arr.map(([v, l]) => `<option value="${v}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("");
  const setOpts = (cur, first) => `<option value="">${first}</option>` + S.sets.map((s) => `<option value="${s.id}"${s.id === cur ? " selected" : ""}>${esc(s.name)}</option>`).join("");

  function render() {
    document.querySelectorAll("#atabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === S.tab));
    const el = $("#panel");
    if (S.tab === "cards") {
      const q = S.q.toLowerCase();
      const list = S.cards.filter((c) => (!S.fset || (S.fset === "none" ? !c.set_id : c.set_id === S.fset)) && (!S.frar || c.rarity === S.frar) && (!q || c.name.toLowerCase().includes(q) || String(c.number) === q));
      el.innerHTML =
        `<div class="sec-h"><h2>Kartu</h2><span class="cap">${list.length} / ${S.cards.length}</span></div>` +
        `<div class="tb2"><input id="q" type="search" placeholder="Cari nama atau nomor" value="${esc(S.q)}" aria-label="Cari kartu">` +
        `<select id="fs" aria-label="Filter set">${setOpts(S.fset, "Semua set").replace('</select>', '')}<option value="none"${S.fset === "none" ? " selected" : ""}>Tanpa set</option></select>` +
        `<select id="fr" aria-label="Filter rarity"><option value="">Semua rarity</option>${opt(RAR, S.frar)}</select>` +
        `<button class="btn lime sm" id="add">Tambah kartu</button><button class="btn blue sm" id="bulk">Upload banyak</button><input type="file" id="bf" accept="image/*" multiple hidden></div>` +
        (list.length ? `<div class="acards">${list.map((c) => `<button class="ac${c.is_active ? "" : " off"}" data-id="${c.id}"><span class="im">${c.image_url ? `<img src="${esc(c.image_url)}" alt="" loading="lazy">` : "Tanpa gambar"}</span><span class="nm"><b>#${String(c.number).padStart(3, "0")}</b> ${esc(c.name)}</span><span class="mt">${rar(c.rarity)}<small>${esc(setName(c.set_id))}${c.is_active ? "" : " · nonaktif"}</small></span></button>`).join("")}</div>` : `<div class="card empty">Belum ada kartu. Tambah satu atau upload banyak gambar sekaligus.</div>`);
      $("#q").oninput = (e) => { S.q = e.target.value; const p = e.target.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(p, p); };
      $("#fs").onchange = (e) => { S.fset = e.target.value; render(); };
      $("#fr").onchange = (e) => { S.frar = e.target.value; render(); };
      $("#add").onclick = () => cardForm();
      $("#bulk").onclick = () => $("#bf").click();
      $("#bf").onchange = (e) => bulk([...e.target.files]);
      el.querySelectorAll(".ac").forEach((b) => (b.onclick = () => cardForm(S.cards.find((c) => c.id === b.dataset.id))));
    } else if (S.tab === "sets") {
      el.innerHTML = `<div class="sec-h"><h2>Set</h2><span class="cap">${S.sets.length}</span></div><div class="tb2"><button class="btn lime sm" id="add">Tambah set</button></div>` +
        (S.sets.length ? `<div class="alist">${S.sets.map((s) => `<button class="card arow${s.is_active ? "" : " off"}" data-id="${s.id}"><span class="sc">${s.cover_url ? `<img src="${esc(s.cover_url)}" alt="">` : ""}</span><span><b>${esc(s.name)}</b><small class="muted">${S.cards.filter((c) => c.set_id === s.id).length} kartu${s.is_active ? "" : " · nonaktif"}</small></span></button>`).join("")}</div>` : `<div class="card empty">Belum ada set.</div>`);
      $("#add").onclick = () => setForm();
      el.querySelectorAll(".arow").forEach((b) => (b.onclick = () => setForm(S.sets.find((s) => s.id === b.dataset.id))));
    } else {
      el.innerHTML = `<div class="sec-h"><h2>Pack</h2><span class="cap">${S.packs.length}</span></div><div class="tb2"><button class="btn lime sm" id="add">Tambah pack</button></div>` +
        (S.packs.length ? `<div class="alist">${S.packs.map((p) => `<button class="card arow${p.is_active ? "" : " off"}" data-id="${p.id}"><span><b>${esc(p.name)}</b><small class="muted">${esc((MECH.find((m) => m[0] === p.mechanic) || [])[1] || p.mechanic)} · ${p.cards_per_pack} kartu · ${esc(p.set_id ? setName(p.set_id) : "Semua set")}${p.is_active ? "" : " · nonaktif"}</small></span></button>`).join("")}</div>` : `<div class="card empty">Belum ada pack.</div>`);
      $("#add").onclick = () => packForm();
      el.querySelectorAll(".arow").forEach((b) => (b.onclick = () => packForm(S.packs.find((p) => p.id === b.dataset.id))));
    }
  }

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
    let file = null; const isNew = !s;
    open(isNew ? "Tambah set" : "Edit set",
      `<div class="av-row"><div class="prev" id="pv" style="${s && s.cover_url ? `background-image:url('${esc(s.cover_url)}')` : ""}">${s && s.cover_url ? "" : "Cover"}</div><div><label class="btn blue sm" for="fi">Pilih cover</label><input id="fi" type="file" accept="image/*" hidden></div></div>` +
      fld("Nama set", `<input id="sn" required maxlength="60" value="${esc(s && s.name)}">`, "sn") + fld("Urutan", `<input id="so" type="number" value="${s ? s.sort_order : S.sets.length}">`, "so") + sw("sa", s ? s.is_active : true, "Aktif"),
      {
        onOpen: () => pick($("#pv"), (f) => (file = f)),
        save: async () => {
          let url = s ? s.cover_url : null;
          if (file) { const n = await KV.uploadCardImage(file); if (url) KV.removeCardImage(url); url = n; }
          const row = { name: $("#sn").value.trim(), sort_order: +$("#so").value || 0, is_active: $("#sa").checked, cover_url: url };
          const r = isNew ? await sb.from("sets").insert(row) : await sb.from("sets").update(row).eq("id", s.id);
          if (r.error) throw r.error; KV.audit(isNew ? "set.create" : "set.update", row.name);
        },
        del: isNew ? null : async () => { const r = await sb.from("sets").delete().eq("id", s.id); if (r.error) throw r.error; KV.audit("set.delete", s.name); },
      });
  }

  function packForm(p) {
    const isNew = !p, dt = Object.assign({}, DROP, p ? p.drop_table : {});
    const total = () => RAR.reduce((a, [k]) => a + (+$("#d-" + k).value || 0), 0);
    open(isNew ? "Tambah pack" : "Edit pack",
      fld("Nama pack", `<input id="pn" required maxlength="60" value="${esc(p && p.name)}">`, "pn") +
      `<div class="row2">` + fld("Mekanik", `<select id="pm">${opt(MECH, p ? p.mechanic : "swipe")}</select>`, "pm") + fld("Kartu per pack", `<input id="pc" type="number" min="1" max="10" value="${p ? p.cards_per_pack : 1}">`, "pc") + `</div>` +
      fld("Ambil dari set", `<select id="ps">${setOpts(p ? p.set_id : "", "Semua set")}</select>`, "ps") +
      `<div class="field"><label>Peluang drop (%)</label><div class="drops">${RAR.map(([k, l]) => `<label class="dr"><span>${rar(k)}</span><input id="d-${k}" type="number" min="0" max="100" step="0.1" value="${dt[k]}" aria-label="${l}"></label>`).join("")}</div><small id="dt"></small></div>` + sw("pa", p ? p.is_active : true, "Aktif"),
      {
        onOpen: () => { const u = () => { const t = Math.round(total() * 100) / 100; $("#dt").textContent = `Total ${t}%` + (t === 100 ? "" : " (harus 100%)"); $("#dt").style.color = t === 100 ? "" : "#c00"; }; RAR.forEach(([k]) => ($("#d-" + k).oninput = u)); u(); },
        save: async () => {
          if (Math.abs(total() - 100) > 0.001) throw new Error("Total peluang drop harus 100%.");
          const drop = {}; RAR.forEach(([k]) => (drop[k] = +$("#d-" + k).value || 0));
          const row = { name: $("#pn").value.trim(), mechanic: $("#pm").value, cards_per_pack: +$("#pc").value || 1, set_id: $("#ps").value || null, drop_table: drop, is_active: $("#pa").checked };
          const r = isNew ? await sb.from("packs").insert(row) : await sb.from("packs").update(row).eq("id", p.id);
          if (r.error) throw r.error; KV.audit(isNew ? "pack.create" : "pack.update", row.name);
        },
        del: isNew ? null : async () => { const r = await sb.from("packs").delete().eq("id", p.id); if (r.error) throw r.error; KV.audit("pack.delete", p.name); },
      });
  }

  $("#atabs").onclick = (e) => { const b = e.target.closest("button"); if (b) { S.tab = b.dataset.t; render(); } };
  $("#app").hidden = false;
  load();
})();
