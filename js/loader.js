// loader.js v1.9.7: maskot loading (layar global + area tool) dengan progress bar.
(function () {
  window.KV = window.KV || {};
  const V = [["spin", "anim"], ["dash", "anim"], ["hop", "anim"], ["run", "bob"], ["sleep", "bob"], ["peek", "bob"]];
  let last = -1;
  const pick = () => { let i; do { i = Math.floor(Math.random() * V.length); } while (i === last); last = i; return V[i]; };
  // ganti maskot acak di dalam elemen .kvl
  KV.mascot = (el) => {
    const calm = document.documentElement.getAttribute("data-motion") === "reduced" || matchMedia("(prefers-reduced-motion:reduce)").matches;
    const [n, t] = calm ? ["peek", ""] : pick(), img = el.querySelector("img.kvl-m");
    img.src = "assets/loader/" + n + ".webp"; img.className = "kvl-m " + t;
  };
  const box = () => {
    const d = document.createElement("div"); d.className = "kvl kvl-page"; d.setAttribute("role", "status"); d.setAttribute("aria-label", "Memuat");
    d.innerHTML = '<img class="kvl-m" alt="" width="150" height="150"><div class="gm-prog"><i></i></div><b>Memuat…</b>';
    return d;
  };
  // layar global: melayang di atas skeleton (bone), tidak menutupi isi
  KV.pageLoader = () => {
    const el = box(), bar = el.querySelector("i"), t0 = Date.now(); let f = 8;
    KV.mascot(el); document.body.appendChild(el);
    const step = () => { f += (92 - f) * 0.12; bar.style.width = f + "%"; };
    step(); const iv = setInterval(step, 160);
    return () => setTimeout(() => { clearInterval(iv); bar.style.width = "100%"; el.classList.add("out"); setTimeout(() => el.remove(), 450); }, Math.max(0, 600 - (Date.now() - t0)));
  };
})();
