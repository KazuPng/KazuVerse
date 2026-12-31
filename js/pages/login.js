const $=(id)=>document.getElementById(id);let mode="in";
const busy=(b)=>{$("go").disabled=b};
(async()=>{try{if(window.KV&&sb&&await KV.getUser())location.replace("settings")}catch(e){}})();
$("mode").onclick=(e)=>{const b=e.target.closest("button");if(!b)return;mode=b.dataset.m;
 $("mode").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
 const up=mode==="up";$("ttl").textContent=up?"Buat akun baru":"Selamat datang kembali";
 $("sub").textContent=up?"Gratis. Simpan koleksi dan atur profilmu.":"Masuk untuk membuka profil dan koleksimu.";
 $("go").textContent=up?"Daftar":"Masuk";$("hint").classList.toggle("hidden",!up);$("btn-reset").classList.toggle("hidden",up);
 $("pass").autocomplete=up?"new-password":"current-password"};
$("show").onchange=()=>$("pass").type=$("show").checked?"text":"password";
async function submit(){const em=$("email").value.trim(),pw=$("pass").value;
 if(!em||!pw)return KV.toast("Isi email dan password.");
 if(mode==="up"&&pw.length<8)return KV.toast("Password minimal 8 karakter.");
 busy(true);const{error}=mode==="up"?await KV.signUp(em,pw):await KV.signIn(em,pw);busy(false);
 if(error)return KV.toast(error.message);
 mode==="up"?KV.toast("Cek email untuk konfirmasi."):(location.href="/")}
$("go").onclick=submit;$("gg").onclick=async()=>{const{error}=await KV.signInGoogle();if(error)KV.toast(KV.err(error))};$("pass").onkeydown=(e)=>e.key==="Enter"&&submit();
$("btn-reset").onclick=async(e)=>{e.preventDefault();if(!$("email").value)return KV.toast("Isi email dulu.");
 const{error}=await KV.resetPassword($("email").value.trim());KV.toast(error?error.message:"Email reset dikirim.")};
