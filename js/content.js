// content.js v1.9.7: teks/ikon/kapsul kartu dan changelog yang bisa diedit dari Admin > Konten (tabel site_content).
(function () {
  window.KV = window.KV || {};
  if (KV.content) return;
  const C = (key, name, desc, icon, tag) => ({ key, name, desc, icon, tag });
  const DEF = [
    C("gallery", "Gallery", "Etalase karya desain Kazu.", "gallery", "Designer"),
    C("draw-pack", "Draw Pack", "Buka pack, kumpulkan kartu.", "cards", "Gacha"),
    C("book", "Book", "Binder koleksi kartumu.", "book", "Koleksi"),
    C("remove-bg", "Remove BG", "Hapus background gambar.", "tools", "Editor"),
    C("pose-prompt", "Pose Prompt", "Generator prompt pose karakter.", "tools", "Designer"),
    C("kazu-portfolio", "Kazu Portfolio", "", "gallery", "Portfolio"),
    C("hollow-night-camp", "Hollow Night Camp", "", "compass", "Komunitas"),
    C("kazu-profiles", "Kazu Profiles", "", "user", "Profil"),
  ];
  const ICONS = "home gallery games tools about settings user globe compass cards book discord youtube tiktok instagram x cart heart portal rank clock bell friend token dollar help search like triquetra laptop phone".split(" ");
  const slug = (t) => String(t).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const CK = "kv-content";
  let data = {}; try { data = JSON.parse(localStorage.getItem(CK) || "{}") || {}; } catch (e) {}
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
    document.querySelectorAll("main .fcard, main .pt").forEach((el) => {
      const h = el.querySelector("h3, div>b"); if (!h) return;
      if (!el.dataset.kv) el.dataset.kv = slug(h.textContent);
      const def = DEF.find((d) => d.key === el.dataset.kv); if (!def) return;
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
  KV.content = { DEF, ICONS, merged, changelog, load, save, raw: (k) => data[k] || {} };
  const boot = () => {
    apply(); const main = document.querySelector("main");
    if (main) new MutationObserver(apply).observe(main, { childList: true, subtree: true });
    KV.content.ready = load().catch((e) => e);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
