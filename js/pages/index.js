// status: true = sudah bisa dipakai, false = segera
const D=[["gallery","pink","gallery","Gallery","Etalase karya desain Kazu.","gallery",false],
 ["games","accent","cards","Draw Pack","Buka pack, kumpulkan kartu.","games#draw",true],
 ["games","violet","book","Book","Binder koleksi kartumu.","book",true],
 ["tools","blue","tools","Remove BG","Hapus background gambar.","tools",false],
 ["tools","mint","tools","Pose Prompt","Generator prompt pose.","tools",false]];
const box=document.getElementById("cards"),$=(i)=>document.getElementById(i);
box.innerHTML=D.map(([c,col,ic,t,d,h,ok])=>`<a class="fcard" data-c="${c}" style="--c:var(--${col})" href="${h}"><span class="fc-ico"><span class="ico i-${ic}"></span></span><h3>${t}</h3><p>${d}</p><div class="fc-foot"><span>Buka</span><span class="go"><span class="ico i-arrow"></span></span></div></a>`).join("");
$("tabs").onclick=(e)=>{const b=e.target.closest("button");if(!b)return;
 $("tabs").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
 let n=0;box.querySelectorAll(".fcard").forEach(x=>{x.hidden=b.dataset.c!=="all"&&x.dataset.c!==b.dataset.c;if(!x.hidden)n++});
 $("mn-sub").innerHTML="&bull; "+b.textContent.trim();$("mn-cap").textContent=n+" item"};
// info sesi
const ua=navigator.userAgent;
const dev=/Android/.test(ua)?"Android":/iPhone|iPad/.test(ua)?"iOS":/Windows/.test(ua)?"Windows":/Mac/.test(ua)?"macOS":/Linux|CrOS/.test(ua)?"Linux":"Perangkat";
$("mx-dev").textContent=dev;$("mx-di").className="ico "+(/Android|iOS/.test(dev)?"i-phone":"i-laptop");
$("mx-br").textContent=/Edg\//.test(ua)?"Edge":/OPR\//.test(ua)?"Opera":/SamsungBrowser/.test(ua)?"Samsung":/Chrome|CriOS/.test(ua)?"Chrome":/Firefox|FxiOS/.test(ua)?"Firefox":/Safari/.test(ua)?"Safari":"Browser";
(()=>{let r="";const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||"";
 if(/^Asia\/(Jakarta|Makassar|Jayapura|Pontianak)$/.test(tz))r="ID";
 else{const m=(navigator.language||"").match(/[-_]([A-Za-z]{2})$/);r=m?m[1].toUpperCase():""}
 try{$("mx-co").textContent=r?new Intl.DisplayNames(["id"],{type:"region"}).of(r):"-"}catch(e){$("mx-co").textContent=r||"-"}})();
navigator.getBattery?.().then(b=>{const u=()=>{const p=Math.round(b.level*100);$("mx-bp").textContent=p+"%";$("mx-bar").style.width=p+"%"};u();b.addEventListener("levelchange",u)}).catch(()=>{});
if(!navigator.getBattery){$("mx-bp").textContent="n/a"}
document.addEventListener("kv-auth",(e)=>{const{user,profile}=e.detail;
 if(!user)return;$("mx-ac").textContent=(profile&&profile.nickname)||user.email.split("@")[0];$("mx-st").innerHTML=KV.tierTag(profile,"lg");
 $("news-t").textContent="Halo, "+$("mx-ac").textContent+"! Lihat koleksimu di Binder.";$("news-a").innerHTML='Buka Binder <span class="ico i-arrow arr"></span>';$("news-acc").href="book"});
const kab=$("kabar"),kc=$("k-cur"),ls=localStorage;
const kset=(v)=>{ls.setItem("kv-news",v)};
if(ls.getItem("kv-news")==="hidden")kab.remove();
else if(ls.getItem("kv-news")==="shut"){kc.classList.add("shut");$("k-fold").setAttribute("aria-expanded","false")}
$("k-fold").onclick=()=>{const shut=kc.classList.toggle("shut");$("k-fold").setAttribute("aria-expanded",!shut);kset(shut?"shut":"open")};
$("k-hide").onclick=()=>{kset("hidden");kab.remove();KV.toast("Kabar disembunyikan. Tampilkan lagi lewat menu titik tiga.")};
// Store beranda: tirai on/off, bisa disembunyikan (dipulihkan lewat menu titik tiga)
const hst=$("hstore"),sc=$("s-cur");
if(ls.getItem("kv-store")==="hidden")hst.remove();
else if(ls.getItem("kv-store")==="shut"){sc.classList.add("shut");$("s-fold").setAttribute("aria-expanded","false")}
$("s-fold").onclick=()=>{const shut=sc.classList.toggle("shut");$("s-fold").setAttribute("aria-expanded",!shut);ls.setItem("kv-store",shut?"shut":"open")};
$("s-hide").onclick=()=>{ls.setItem("kv-store","hidden");hst.remove();KV.toast("Store disembunyikan. Tampilkan lagi di Settings > Tampilan.")};
// hero: hemat daya
const vd=document.querySelector(".stage video");
if(vd){const off=localStorage.getItem("kv-motion")==="reduced"||matchMedia("(prefers-reduced-motion:reduce)").matches||(navigator.connection&&navigator.connection.saveData);
 if(off)vd.pause();else new IntersectionObserver(([e])=>e.isIntersecting?vd.play().catch(()=>{}):vd.pause()).observe(vd);}
