// loader.js v1.9.7: maskot loading (layar global + area tool) dengan animasi titik / progress bar.
(function () {
  window.KV = window.KV || {};
  const V = ["spin", "dash", "hop"]; // semuanya animasi dari GIF
  let last = -1;
  const pick = () => { let i; do { i = Math.floor(Math.random() * V.length); } while (i === last); last = i; return V[i]; };
  // ganti maskot acak di dalam elemen .kvl
  KV.mascot = (el) => { el.querySelector("img.kvl-m").src = "assets/loader/" + pick() + ".webp?v=198"; };
  const box = () => {
    const d = document.createElement("div"); d.className = "kvl kvl-page"; d.setAttribute("role", "status"); d.setAttribute("aria-label", "Memuat");
    d.innerHTML = '<img class="kvl-m" alt="" width="150" height="150"><span class="kvl-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b class="kvl-t">Memuat</b>';
    return d;
  };
  // layar global: melayang di atas skeleton (bone), tidak menutupi isi
  KV.pageLoader = () => {
    const el = box(), t0 = Date.now();
    KV.mascot(el); document.body.appendChild(el);
    return () => setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 450); }, Math.max(0, 600 - (Date.now() - t0)));
  };
})();
