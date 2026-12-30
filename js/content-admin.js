// content-admin.js v1.9.7: Admin > Konten (kartu menu dan changelog).
(function () {
  const esc = (t) => KV.esc(t), F = ["Baru", "Diubah", "Perbaikan"];
  let el, sub, sel = "remove-bg", ver = "", draft = null, loaded = false, err = "";
  const msg = (e) => /site_content|schema cache|does not exist/i.test((e && e.message) || "") ? "Jalankan docs/supabase_v1.9.7.sql di Supabase SQL Editor." : KV.err(e);
  const inp = (id, label, v, max) => `<label>${label}<input id="${id}" maxlength="${max}" value="${esc(v || "")}"></label>`;
  const LBL = { home: "Beranda", gallery: "Palet", games: "Game", tools: "Alat", about: "Info", settings: "Pengaturan", user: "Profil", globe: "Globe", compass: "Kompas", cards: "Kartu", book: "Buku", cart: "Keranjang", heart: "Hati", portal: "Portal", rank: "Peringkat", clock: "Jam", bell: "Lonceng", friend: "Teman", token: "Token", dollar: "Dolar", help: "Bantuan", search: "Cari", like: "Kristal", triquetra: "Triquetra", laptop: "Laptop", phone: "Ponsel", discord: "Discord", youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram", x: "X" };
  // dropdown: items = [{ v, l, s?, ic? }]
  const dd = (id, items, cur, grid) => {
    const c = items.find((x) => x.v === cur) || items[0], face = (x) => `${x.ic ? `<span class="ico i-${x.ic}"></span>` : ""}<span class="t"><b>${esc(x.l)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ""}</span>`;
    return `<div class="kdd" id="${id}"><button type="button" class="kdd-b" aria-haspopup="listbox" aria-expanded="false">${face(c)}<span class="ico i-arrow r90 car"></span></button><div class="kdd-l${grid ? " grid" : ""}" role="listbox" hidden>${items.map((x) => `<button type="button" role="option" aria-selected="${x === c}" class="${x === c ? "on" : ""}" data-v="${esc(x.v)}">${face(x)}</button>`).join("")}</div></div>`;
  };
  const shut = (keep) => document.querySelectorAll(".kdd").forEach((d) => { if (d === keep) return; d.querySelector(".kdd-l").hidden = true; d.querySelector("[aria-expanded]").setAttribute("aria-expanded", "false"); });
  const bind = (id, fn) => {
    const d = el.querySelector("#" + id), b = d.querySelector(".kdd-b"), l = d.querySelector(".kdd-l");
    b.onclick = () => { shut(d); l.hidden = !l.hidden; b.setAttribute("aria-expanded", !l.hidden); const on = l.querySelector(".on"); if (!l.hidden && on) l.scrollTop = on.offsetTop - l.clientHeight / 2; };
    l.onclick = (e) => { const o = e.target.closest("[data-v]"); if (o) { shut(); fn(o.dataset.v); } };
  };
  document.addEventListener("click", (e) => { if (!KV.inside(e, ".kdd")) shut(); });
  document.addEventListener("keydown", (e) => e.key === "Escape" && shut());
  const uniq = (a) => [...new Map(a.filter(Boolean).map((t) => [t.toLowerCase(), t])).values()];
  const tagList = () => KV.content.raw("cards")._tags || uniq(KV.content.DEF.map((d) => KV.content.merged(d).tag));
  function combo() {
    const box = el.querySelector("#kc-tag"), inp = box.querySelector("input"), l = box.querySelector(".kdd-l"), tog = box.querySelector(".kc-tog");
    const paint = (all) => {
      const q = all ? "" : inp.value.trim().toLowerCase(), list = tagList().filter((t) => t.toLowerCase().includes(q));
      l.innerHTML = list.map((t) => `<div class="kc-opt"><button type="button" data-v="${esc(t)}">${esc(t)}</button><button type="button" class="kc-del" data-del="${esc(t)}" aria-label="Hapus ${esc(t)} dari daftar">×</button></div>`).join("") ||
        `<small class="kc-new">${q ? "Kapsul baru, masuk daftar setelah disimpan." : "Daftar masih kosong."}</small>`;
    };
    const open = (v, all) => { if (v) { shut(box); paint(all); } l.hidden = !v; inp.setAttribute("aria-expanded", v); };
    inp.onfocus = () => open(true, true);
    inp.oninput = () => { draft.tag = inp.value; open(true); };
    tog.onclick = () => open(l.hidden, true);
    l.onclick = async (e) => {
      e.stopPropagation(); // daftar dibangun ulang, jangan dianggap klik di luar
      const del = e.target.closest("[data-del]"), v = e.target.closest("[data-v]");
      if (v) { inp.value = draft.tag = v.dataset.v; open(false); return; }
      if (!del) return;
      try { await KV.content.save("cards", Object.assign({}, KV.content.raw("cards"), { _tags: tagList().filter((t) => t !== del.dataset.del) })); paint(true); } catch (x) { KV.toast(msg(x)); }
    };
  }
  async function run(btn, fn, ok) {
    btn.disabled = true;
    try { await fn(); KV.toast(ok); draft = null; draw(); } catch (e) { KV.toast(msg(e)); btn.disabled = false; }
  }
  function cards() {
    const C = KV.content, def = C.DEF.find((d) => d.key === sel) || C.DEF[0];
    draft = draft || C.merged(def);
    el.innerHTML = head("Kartu Menu") + `<div class="card kc-f"><label>Kartu yang diedit</label>${dd("kc-l", C.DEF.map((d) => { const m = C.merged(d); return { v: d.key, l: m.name, s: m.tag, ic: m.icon }; }), def.key)}</div>` +
      `<div class="card kc-f">${inp("kc-n", "Nama", draft.name, 40)}${def.desc ? inp("kc-d", "Deskripsi", draft.desc, 90) : ""}<label for="kc-t">Kapsul kegunaan (pilih atau ketik baru; kosongkan untuk menyembunyikan)</label><div class="kdd kc-combo" id="kc-tag"><input id="kc-t" maxlength="18" autocomplete="off" role="combobox" aria-expanded="false" value="${esc(draft.tag || "")}"><button type="button" class="kc-tog" aria-label="Buka daftar kapsul"><span class="ico i-arrow r90 car"></span></button><div class="kdd-l" hidden></div></div>` +
      `<label>Ikon</label>${dd("kc-i", C.ICONS.map((i) => ({ v: i, l: LBL[i] || i, ic: i })), draft.icon, true)}` +
      `<div class="row"><button class="btn lime" id="kc-s" type="button">Simpan</button><button class="btn ghost" id="kc-r" type="button">Kembalikan bawaan</button></div></div>`;
    const q = (i) => el.querySelector("#" + i);
    combo();
    el.querySelectorAll("#kc-n,#kc-d").forEach((x) => (x.oninput = () => (draft[{ "kc-n": "name", "kc-d": "desc" }[x.id]] = x.value)));
    bind("kc-l", (v) => { sel = v; draft = null; draw(); });
    bind("kc-i", (v) => { draft.icon = v; draw(); });
    const write = async (v) => { const all = Object.assign({}, C.raw("cards")); v ? (all[def.key] = v) : delete all[def.key];
      if (v && v.tag) all._tags = uniq([...tagList(), v.tag]); await C.save("cards", all); KV.audit("content.card", def.key); };
    q("kc-s").onclick = (e) => { if (!draft.name.trim()) return KV.toast("Nama wajib diisi."); run(e.target, () => write({ name: draft.name.trim(), desc: draft.desc.trim(), tag: draft.tag.trim(), icon: draft.icon }), "Tersimpan."); };
    q("kc-r").onclick = (e) => run(e.target, () => write(null), "Dikembalikan ke bawaan.");
  }
  function log() {
    const C = KV.content, list = C.changelog();
    if (!draft) {
      const x = list.find((y) => y.v === ver);
      draft = x ? { v: x.v, d: x.d, n: x.n } : { v: "", d: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }), n: "" };
      F.forEach((k) => (draft[k] = ((x && x[k]) || []).join("\n")));
    }
    const isNew = !ver;
    el.innerHTML = head("Changelog") + `<div class="card kc-f"><label>Versi yang diedit</label>${dd("cl-l", [{ v: "", l: "+ Versi baru", s: "Tulis catatan rilis baru" }, ...list.map((x) => ({ v: x.v, l: x.v + " · " + x.n, s: x.d }))], ver)}</div>` +
      `<div class="card kc-f">${inp("cl-v", "Versi (mis. v1.9.8)", draft.v, 12)}${inp("cl-d", "Tanggal", draft.d, 24)}${inp("cl-n", "Judul", draft.n, 90)}` +
      F.map((k) => `<label>${k} (satu poin per baris)<textarea id="cl-${k}" rows="4" maxlength="4000">${esc(draft[k])}</textarea></label>`).join("") +
      `<div class="row"><button class="btn lime" id="cl-s" type="button">Simpan</button>${isNew ? "" : `<button class="btn dng" id="cl-x" type="button">Hapus versi</button>`}</div></div>`;
    const q = (i) => el.querySelector("#" + i);
    el.querySelector("#cl-v").closest(".kc-f").oninput = (e) => (draft[e.target.id.slice(3)] = e.target.value);
    if (!isNew) q("cl-v").readOnly = true;
    bind("cl-l", (v) => { ver = v; draft = null; draw(); });
    const write = async (item, removed) => {
      const o = C.raw("changelog"), v = item ? item.v : removed;
      const items = (o.items || []).filter((x) => x.v !== v), del = (o.del || []).filter((x) => x !== v);
      item ? items.push(item) : del.push(v);
      await C.save("changelog", { items, del }); KV.audit(item ? "content.changelog" : "content.changelog_delete", v);
    };
    q("cl-s").onclick = (e) => {
      const v = draft.v.trim();
      if (!/^v\d+(\.\d+){0,2}$/.test(v) || !draft.n.trim()) return KV.toast("Isi versi (format v1.9.8) dan judul.");
      if (isNew && list.some((x) => x.v === v)) return KV.toast("Versi itu sudah ada.");
      const item = { v, d: draft.d.trim(), n: draft.n.trim() }; F.forEach((k) => (item[k] = draft[k].split("\n").map((s) => s.trim()).filter(Boolean)));
      run(e.target, async () => { await write(item); ver = v; }, "Changelog tersimpan.");
    };
    if (!isNew) q("cl-x").onclick = (e) => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Klik lagi untuk hapus"; return; } run(b, async () => { await write(null, ver); ver = ""; }, "Versi dihapus."); };
  }
  const head = (t) => `<div class="sec-h"><h2>${t}</h2></div>` + (err ? `<div class="card empty">${esc(err)}</div>` : "");
  const draw = () => document.querySelector('[data-g="konten"].on') && (sub === "cl" ? log() : cards());
  window.KVContentAdmin = {
    async render(target, s) {
      el = target; if (s !== sub) { sub = s; draft = null; }
      if (!loaded) { el.innerHTML = KV.skel("line", 4); const e = await KV.content.load().catch((x) => x); err = e ? msg(e) : ""; loaded = !e; if (!document.querySelector('[data-g="konten"].on')) return; }
      draw();
    },
  };
})();
