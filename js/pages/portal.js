// Ubah daftar situs / donasi di sini: [ikon, judul, tampilan alamat, url, warna]
const SITES=[
 ["gallery","Kazu Portfolio","kazualther7.github.io/Kazu-Portfolio","https://kazualther7.github.io/Kazu-Portfolio","var(--pink)"],
 ["compass","Hollow Night Camp","hollow-night-camp.kazualtr.workers.dev","https://hollow-night-camp.kazualtr.workers.dev/home","var(--violet)"],
 ["user","Kazu Profiles","linktr.ee/kazu.png_","https://linktr.ee/kazu.png_","var(--lime)"]];
const DONATE=[
 ["Sociabuzz","sociabuzz.com/kazualther/tribe","https://sociabuzz.com/kazualther/tribe","lime"],
 ["Saweria","saweria.co/KazuAlther","https://saweria.co/KazuAlther","blue"]];
document.getElementById("pt-n").textContent=SITES.length+" situs";
document.getElementById("pt-list").innerHTML=SITES.map(([i,t,h,u,c])=>`<a class="pt" href="${u}" target="_blank" rel="noopener noreferrer"><span class="pt-i" style="--c:${c}"><span class="ico i-${i}"></span></span><div><b>${t}</b></div><span class="ico i-arrow"></span></a>`).join("");
document.getElementById("dn-b").innerHTML=DONATE.map(([t,h,u,c])=>`<a class="btn ${c}" href="${u}" target="_blank" rel="noopener noreferrer"><span class="ico i-heart"></span><span><b>${t}</b></span><span class="ico i-arrow arr"></span></a>`).join("");
