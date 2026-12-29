// content-admin.js v1.9.7: Admin > Konten (kartu menu dan changelog).
(function () {
  const esc = (t) => KV.esc(t), F = ["Baru", "Diubah", "Perbaikan"];
  let el, sub, sel = "remove-bg", ver = "", draft = null, loaded = false, err = "";
  const msg = (e) => /site_content|schema cache|does not exist/i.test((e && e.message) || "") ? "Jalankan docs/supabase_v1.9.7.sql di Supabase SQL Editor." : KV.err(e);
  const inp = (id, label, v, max) => `<label>${label}<input id="${id}" maxlength="${max}" value="${esc(v || "")}"></label>`;
  async function run(btn, fn, ok) {
    btn.disabled = true;
    try { await fn(); KV.toast(ok); draft = null; draw(); } catch (e) { KV.toast(msg(e)); btn.disabled = false; }
  }
  function cards() {
    const C = KV.content, def = C.DEF.find((d) => d.key === sel) || C.DEF[0];
    draft = draft || C.merged(def);
    el.innerHTML = head("Kartu Menu") + `<div class="adm-chips" id="kc-l">${C.DEF.map((d) => `<button type="button" data-k="${d.key}" class="${d.key === def.key ? "on" : ""}">${esc(C.merged(d).name)}</button>`).join("")}</div>` +
      `<div class="card kc-f">${inp("kc-n", "Nama", draft.name, 40)}${def.desc ? inp("kc-d", "Deskripsi", draft.desc, 90) : ""}${inp("kc-t", "Kapsul kegunaan (mis. Editor, Designer; kosongkan untuk menyembunyikan)", draft.tag, 18)}` +
      `<label>Ikon</label><div class="kc-ico" id="kc-i">${C.ICONS.map((i) => `<button type="button" data-i="${i}" title="${i}" aria-label="Ikon ${i}" class="${draft.icon === i ? "on" : ""}"><span class="ico i-${i}"></span></button>`).join("")}</div>` +
      `<div class="row"><button class="btn lime" id="kc-s" type="button">Simpan</button><button class="btn ghost" id="kc-r" type="button">Kembalikan bawaan</button></div></div>`;
    const q = (i) => el.querySelector("#" + i);
    el.querySelectorAll("#kc-n,#kc-d,#kc-t").forEach((x) => (x.oninput = () => (draft[{ "kc-n": "name", "kc-d": "desc", "kc-t": "tag" }[x.id]] = x.value)));
    q("kc-l").onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { sel = b.dataset.k; draft = null; draw(); } };
    q("kc-i").onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; draft.icon = b.dataset.i; q("kc-i").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); };
    const write = async (v) => { const all = Object.assign({}, C.raw("cards")); v ? (all[def.key] = v) : delete all[def.key]; await C.save("cards", all); KV.audit("content.card", def.key); };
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
    el.innerHTML = head("Changelog") + `<div class="adm-chips" id="cl-l"><button type="button" data-v="" class="${isNew ? "on" : ""}">+ Versi baru</button>${list.map((x) => `<button type="button" data-v="${esc(x.v)}" class="${x.v === ver ? "on" : ""}">${esc(x.v)}</button>`).join("")}</div>` +
      `<div class="card kc-f">${inp("cl-v", "Versi (mis. v1.9.8)", draft.v, 12)}${inp("cl-d", "Tanggal", draft.d, 24)}${inp("cl-n", "Judul", draft.n, 90)}` +
      F.map((k) => `<label>${k} (satu poin per baris)<textarea id="cl-${k}" rows="4" maxlength="4000">${esc(draft[k])}</textarea></label>`).join("") +
      `<div class="row"><button class="btn lime" id="cl-s" type="button">Simpan</button>${isNew ? "" : `<button class="btn dng" id="cl-x" type="button">Hapus versi</button>`}</div></div>`;
    const q = (i) => el.querySelector("#" + i);
    el.querySelector(".kc-f").oninput = (e) => (draft[e.target.id.slice(3)] = e.target.value);
    if (!isNew) q("cl-v").readOnly = true;
    q("cl-l").onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) { ver = b.dataset.v; draft = null; draw(); } };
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
