const $=(i)=>document.getElementById(i);
const T=[
 ["nilai","Nilai kami","var(--pink)","cards",()=>`<h2>Nilai kami</h2><div class="grid" style="margin-top:.8rem"><div class="card"><h3>Dikurasi</h3><p class="muted">Setiap karya dipilih dan ditampilkan dengan perhatian pada detail.</p></div><div class="card"><h3>Ringan &amp; gratis</h3><p class="muted">Berjalan langsung di browser tanpa instalasi, nyaman di ponsel maupun desktop.</p></div><div class="card"><h3>Terbuka</h3><p class="muted">Masukan dan kolaborasi selalu disambut, dan perkembangannya dicatat di changelog.</p></div></div>`],
 ["pembuat","Pembuat","var(--accent)","user",()=>`<h2>Kazu.Png_</h2><p>Perancang dan pengembang KazuVerse. Seluruh tampilan, aset, dan fitur dibuat sendiri dengan fokus pada visual berkarakter dan pengalaman yang ringan dipakai.</p>`],
 ["roadmap","Roadmap","var(--blue)","compass",()=>`<h2>Roadmap</h2><ol class="ul" style="padding-left:1.3rem"><li><b>Gallery</b>: etalase karya desain</li><li><b>Tools</b>: Remove BG dan Pose Prompt</li><li><b>Game kartu</b>: set dan pack baru secara berkala</li><li><b>Store</b>: barang baru dari admin, bertahap</li></ol>`],
 ["changelog","Changelog","var(--lime)","book",()=>`<h2>Changelog</h2><div class="vsel"><button class="btn" id="vbtn" aria-haspopup="listbox" aria-expanded="false"><span id="vlab"></span><span class="ico i-arrow r90"></span></button><div class="vlist" id="vlist" role="listbox" hidden></div></div><div class="cl" id="vbody"></div>`,()=>initCl()],
 ["kontak","Kontak","var(--mint)","help",()=>`<h2>Kolaborasi, komisi, atau masukan</h2><p class="muted">Hubungi kami lewat email. Setiap pesan dibaca.</p><a class="btn lime" href="mailto:kazuverse.support@gmail.com">kazuverse.support@gmail.com <span class="ico i-arrow arr"></span></a>`],
 ["legal","Legal","var(--violet)","about",()=>`<h2>Dokumen legal</h2><p class="muted">Aturan penggunaan dan cara kami mengelola datamu.</p><div class="row" style="gap:.7rem;flex-wrap:wrap"><a class="btn" href="terms">Syarat Layanan <span class="ico i-arrow arr"></span></a><a class="btn" href="privacy">Kebijakan Privasi <span class="ico i-arrow arr"></span></a></div>`]];
$("topics").innerHTML=T.map(([k,l,c,i])=>`<button role="tab" data-k="${k}" aria-selected="false" style="--c:${c}"><span class="ico i-${i}"></span>${l}</button>`).join("");
let curK="",busy=false;
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
async function openT(k,fromHash){
 if(busy)return;busy=true;const tir=$("tirai"),pane=$("pane");
 const same=k===curK;
 document.querySelectorAll("#topics button").forEach(b=>{const on=!same&&b.dataset.k===k;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)});
 if(tir.classList.contains("open")){tir.classList.remove("open");await sleep(same?560:520)}
 if(same){curK="";busy=false;if(!fromHash)history.replaceState(null,"",location.pathname);return}
 const t=T.find(x=>x[0]===k);pane.innerHTML=t[4]();t[5]&&t[5]();curK=k;
 void tir.offsetWidth;tir.classList.add("open");
 if(!fromHash)history.replaceState(null,"","#"+k);
 busy=false}
$("topics").onclick=(e)=>{const b=e.target.closest("button");if(b)openT(b.dataset.k)};
function initCl(){let cur=0;const E=KV.esc;
 let V=KV.content.changelog();
 document.addEventListener("kv-content",()=>{if($("vlab")){V=KV.content.changelog();show(0)}},{once:true});
 const show=(i)=>{cur=i;const x=V[i];$("vlab").textContent=x.v+" · "+x.n;
  $("vbody").innerHTML=`<span class="eyebrow">${E(x.d)}</span><h2 style="margin:.1rem 0 0">${E(x.v)} · ${E(x.n)}</h2>`+["Baru","Diubah","Perbaikan"].filter(k=>(x[k]||[]).length).map(k=>`<h3>${k}</h3><ul class="ul">${x[k].map(t=>`<li>${E(t)}</li>`).join("")}</ul>`).join("");
  $("vlist").innerHTML=V.map((y,j)=>`<button class="mi${j===i?" on":""}" role="option" data-i="${j}"><span><b>${E(y.v)} · ${E(y.n)}</b><small>${E(y.d)}</small></span></button>`).join("")};
 $("vbtn").onclick=(e)=>{e.stopPropagation();const o=$("vlist").hidden;$("vlist").hidden=!o;$("vbtn").setAttribute("aria-expanded",o)};
 $("vlist").onclick=(e)=>{const b=e.target.closest("[data-i]");if(b){show(+b.dataset.i);$("vlist").hidden=true}};
 document.addEventListener("click",()=>{const l=$("vlist");if(l)l.hidden=true});show(0)}
const fromHash=()=>{const k=location.hash.slice(1);if(T.some(x=>x[0]===k)&&k!==curK)openT(k,true)};
addEventListener("hashchange",fromHash);fromHash();
