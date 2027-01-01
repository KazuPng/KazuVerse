const $=(i)=>document.getElementById(i);
["member","premium","legend"].forEach(k=>$("tg-"+k).innerHTML=KV.tierTag({tier:k},"lg"));
const DISCORD_USER="@kazu.alther",DISCORD_ID="1013407289044119613",DISCORD_FALLBACK="https://discord.gg/WdCn2dzGGP";
let who="";
document.addEventListener("kv-auth",(e)=>{const u=e.detail&&e.detail.user;if(!u)return;who=u.email;const l=$("pr-login");l.textContent="Kamu sudah login";l.removeAttribute("href");l.classList.add("ghost")});
document.querySelectorAll("[data-plan]").forEach(b=>b.onclick=()=>{
 const txt="Halo admin, saya ingin berlangganan tier "+b.dataset.plan+" ("+b.dataset.price+" / bulan)."+(who?"\nEmail akun: "+who:"\nEmail akun: (isi email akun KazuVerse)");
 try{navigator.clipboard.writeText(txt).then(()=>KV.toast("Pesanan disalin. Tempel di DM Discord "+DISCORD_USER),()=>KV.toast("Salin pesanan manual, lalu DM "+DISCORD_USER))}catch(e){KV.toast("Salin pesanan manual, lalu DM "+DISCORD_USER)}
 window.open(DISCORD_ID?"https://discord.com/users/"+DISCORD_ID:DISCORD_FALLBACK,"_blank","noopener,noreferrer")});
// scroll ke paket dari submenu (#member / #premium / #legend)
const goHash=()=>{const el=document.getElementById(location.hash.slice(1));el&&document.querySelector(".pr-card#"+el.id)&&el.scrollIntoView({behavior:"smooth",block:"center"})};
addEventListener("hashchange",goHash);setTimeout(goHash,400);
