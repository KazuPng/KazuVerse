const caps=[...document.querySelectorAll(".kcap")];
document.getElementById("secs").addEventListener("click",(e)=>{const h=e.target.closest(".kh");if(!h)return;const c=h.parentNode,on=!c.classList.contains("open");c.classList.toggle("open",on);h.setAttribute("aria-expanded",on);sync()});
const all=document.getElementById("all");
function sync(){const n=caps.filter(c=>c.classList.contains("open")).length;all.textContent=n===caps.length?"Tutup semua":"Buka semua"}
all.onclick=()=>{const open=caps.some(c=>!c.classList.contains("open"));caps.forEach(c=>{c.classList.toggle("open",open);c.querySelector(".kh").setAttribute("aria-expanded",open)});sync()};
const h=+location.hash.replace("#s","");if(h&&caps[h-1]){caps[h-1].classList.add("open");caps[h-1].scrollIntoView({block:"start"})}
