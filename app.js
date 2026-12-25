// Supabase setup: replace these placeholders with your project URL and anon/publishable key.
const SUPABASE_URL = "https://xzdvkuylttnitlbndtbr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_8O7TnhDFXtwVwTVTaSS9oQ_nPGlanbT";
const configured = SUPABASE_URL.startsWith("https://xzdvkuylttnitlbndtbr.supabase.co") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const $ = id => document.getElementById(id);
let db = null, user = null, authMode = "login", realtime = null;

function openCommunity(){ $("communityPanel").classList.add("open"); $("communityPanel").setAttribute("aria-hidden","false"); }
function closeCommunity(){ $("communityPanel").classList.remove("open"); $("communityPanel").setAttribute("aria-hidden","true"); }
$("communityBubble").addEventListener("click", openCommunity);
$("openCommunityTop").addEventListener("click", openCommunity);
$("closeCommunity").addEventListener("click", closeCommunity);
document.querySelectorAll("[data-placeholder]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();alert("Tautan ini belum diisi. Ganti href di index.html dengan link milikmu.");}));

// Draggable floating community button (mouse + touch via Pointer Events).
const bubble=$("communityBubble"); let dragging=false, moved=false, startX=0,startY=0,originX=0,originY=0;
bubble.addEventListener("pointerdown",e=>{dragging=true;moved=false;startX=e.clientX;startY=e.clientY;const r=bubble.getBoundingClientRect();originX=r.left;originY=r.top;bubble.setPointerCapture(e.pointerId);});
bubble.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(moved){bubble.style.left=Math.max(5,Math.min(innerWidth-67,originX+dx))+"px";bubble.style.top=Math.max(5,Math.min(innerHeight-67,originY+dy))+"px";bubble.style.right="auto";bubble.style.bottom="auto";}});
bubble.addEventListener("pointerup",()=>{dragging=false;setTimeout(()=>moved=false,80);});
bubble.addEventListener("click",e=>{if(moved){e.stopImmediatePropagation();e.preventDefault();}},true);

function showAuth(mode){authMode=mode;$("authTitle").textContent=mode==="signup"?"Buat Akun":"Login";$("authSubmit").textContent=mode==="signup"?"Daftar":"Login";$("username").classList.toggle("hidden",mode!=="signup");$("usernameLabel").classList.toggle("hidden",mode!=="signup");$("switchText").textContent=mode==="signup"?"Sudah punya akun?":"Belum punya akun?";$("switchAuth").textContent=mode==="signup"?"Login":"Buat akun";$("authMessage").textContent="";$("authModal").classList.remove("hidden");}
$("loginOpen").addEventListener("click",()=>showAuth("login"));
$("signupOpen").addEventListener("click",()=>showAuth("signup"));
$("authClose").addEventListener("click",()=>$("authModal").classList.add("hidden"));
$("switchAuth").addEventListener("click",()=>showAuth(authMode==="signup"?"login":"signup"));

function appendMessage(m){const el=document.createElement("article");el.className="chat-message"+(m.user_id===user?.id?" mine":"");const name=document.createElement("b");name.textContent=m.username||"Member";const body=document.createElement("p");body.textContent=m.content;const time=document.createElement("time");time.textContent=new Date(m.created_at).toLocaleString("id-ID",{dateStyle:"short",timeStyle:"short"});el.append(name,body,time);$("messages").append(el);}
async function loadMessages(){const {data,error}=await db.from("messages").select("id,user_id,username,content,created_at").order("created_at",{ascending:true}).limit(100);$("messages").replaceChildren();if(error){const p=document.createElement("p");p.className="empty";p.textContent="Chat belum tersedia. Periksa konfigurasi Supabase."; $("messages").append(p);return;}if(!data.length){const p=document.createElement("p");p.className="empty";p.textContent="Belum ada pesan di komunitas."; $("messages").append(p);}else data.forEach(appendMessage);$("messages").scrollTop=$("messages").scrollHeight;}
function updateMemberUI(){const logged=!!user;$("messageInput").disabled=!logged;$("sendButton").disabled=!logged;$("messageInput").placeholder=logged?"Tulis pesan komunitas…":"Login untuk mengirim pesan…";$("guestHint").classList.toggle("hidden",logged);$("loginOpen").classList.toggle("hidden",logged);$("signupOpen").classList.toggle("hidden",logged);$("logoutBtn").classList.toggle("hidden",!logged);$("communityStatus").textContent=logged?"Login sebagai "+(user.user_metadata?.username||user.email):"Public chat preview";}
async function init(){if(!configured||!window.supabase){$("messages").innerHTML='<p class="empty">Atur Supabase URL dan anon key di app.js untuk mengaktifkan chat.</p>';return;}db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);const {data:{session}}=await db.auth.getSession();user=session?.user||null;updateMemberUI();await loadMessages();realtime=db.channel("public-community-chat").on("postgres_changes",{event:"INSERT",schema:"public",table:"messages"},payload=>{const empty=$("messages").querySelector(".empty");if(empty)empty.remove();appendMessage(payload.new);$("messages").scrollTop=$("messages").scrollHeight;}).subscribe();db.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;updateMemberUI();loadMessages();});}
$("authForm").addEventListener("submit",async e=>{e.preventDefault();if(!db){$("authMessage").textContent="Supabase belum dikonfigurasi.";return;}const email=$("email").value.trim(),password=$("password").value,username=$("username").value.trim();$("authSubmit").disabled=true;try{if(authMode==="signup"){if(!/^[a-zA-Z0-9_]{3,24}$/.test(username))throw Error("Username harus 3–24 karakter (huruf, angka, underscore).");const {data,error}=await db.auth.signUp({email,password,options:{data:{username}}});if(error)throw error;$("authMessage").textContent=data.session?"Akun berhasil dibuat!":"Pendaftaran berhasil. Periksa email untuk verifikasi, lalu login.";}else{const {error}=await db.auth.signInWithPassword({email,password});if(error)throw error;$("authModal").classList.add("hidden");}}catch(err){$("authMessage").textContent=err.message||"Terjadi kesalahan.";}finally{$("authSubmit").disabled=false;}});
$("logoutBtn").addEventListener("click",async()=>{if(db)await db.auth.signOut();});
$("messageForm").addEventListener("submit",async e=>{e.preventDefault();if(!user){showAuth("login");return;}const content=$("messageInput").value.trim();if(!content)return;const username=user.user_metadata?.username||user.email?.split("@")[0]||"Member";const {error}=await db.from("messages").insert({user_id:user.id,username,content});if(error)alert("Pesan gagal dikirim: "+error.message);else $("messageInput").value="";});
document.addEventListener("DOMContentLoaded",init);
