import {createGlobe} from './explorer/globe.js'
import {createStorage} from './storage.js'
import {resolveLink,stableLink,courses} from './identity.js'

export async function start(wmData,readData,shell){
const vault=createStorage(local)

// ---------------------------------------------------------------------------
// ১) এখানে তোমার Firebase কনফিগ বসাও (প্রস্তুত হলে)
// Firebase Console → Project settings → Your apps → Web app → SDK config
// ---------------------------------------------------------------------------
/* Firebase: enable Email/Password. Set custom claim admin=true only for the editor.
Firestore rules for this version (built-in geography, no seed needed):
rules_version = '2';
service cloud.firestore {
 match /databases/{database}/documents {
  match /edits/{id} {allow read: if true; allow write: if request.auth != null && request.auth.token.admin == true;}
  match /users/{uid}/{path=**} {allow read,write: if request.auth != null && request.auth.uid == uid;}
 }
}
*/
// Private preview uses the built-in browser-only backend.
const firebaseConfig = {apiKey:"PLACEHOLDER_API_KEY"};
const IS_CONFIGURED = firebaseConfig.apiKey !== "PLACEHOLDER_API_KEY";

const LEVELS = ["division", "district", "upazila", "union", "village"];
const LEVEL_LABEL = {subdivision:"Subdivision",borough:"Borough",ward:"Ward",block:"Block",gp:"Village council", division: "Division", district: "District", upazila: "Upazila", union: "Union / Municipality", village: "Village" };
const CHILD_LEVEL = {subdivision:"block",block:"gp",gp:"village",borough:"ward", division: "district", district: "upazila", upazila: "union", union: "village", village: null };

// ---------------------------------------------------------------------------
// ২) ডেমো ডেটা — শুধু প্রিভিউর জন্য (আসল Firebase কনফিগ বসালে এটা ব্যবহার হবে না)
// ---------------------------------------------------------------------------
const demoRegions = {};
const demoPeople = [];
(function seedDemo() {
  // User-supplied geographic snapshot. Reference directory: https://tourpoka.com/places/ ; https://beautifulbangladesh.gov.bd/loc/khulna/189
  // ৮ বিভাগ, ৬৪ জেলা, ৫০৪ উপজেলা/সিটি কর্পোরেশন, ৪৯৬৪ ইউনিয়ন/পৌরসভা
  const RAW_DIVISIONS =wmData.regions.RAW_DIVISIONS;
  const RAW_DISTRICTS =wmData.regions.RAW_DISTRICTS;
  const RAW_UPAZILAS =wmData.regions.RAW_UPAZILAS;
  const RAW_UNIONS =wmData.regions.RAW_UNIONS;
  const RAW_VILLAGES =wmData.regions.RAW_VILLAGES;

  [RAW_DIVISIONS, RAW_DISTRICTS, RAW_UPAZILAS, RAW_UNIONS, RAW_VILLAGES].forEach(list => {
    list.forEach(r => {
      demoRegions[r.id] = { ...r, blog: "", features: [], spots: [], gallery: [] };
    });
  });

  // কয়েকটা অঞ্চলে নমুনা কনটেন্ট বসানো হলো (বাকি সব অঞ্চল খালি, অ্যাডমিন প্যানেল থেকে ভরা যাবে)
  const overlay = (id, extra) => { if (demoRegions[id]) Object.assign(demoRegions[id], extra); };

  overlay("div-30", {
    blog: "ঢাকা বিভাগ বাংলাদেশের রাজধানী বিভাগ, জনসংখ্যা ও অর্থনৈতিক কর্মকাণ্ডে দেশের বৃহত্তম অঞ্চল।",
    features: ["দেশের রাজধানী এই বিভাগে অবস্থিত", "সবচেয়ে ঘনবসতিপূর্ণ বিভাগ", "প্রধান নদী: বুড়িগঙ্গা, শীতলক্ষ্যা"],
    gallery: ["https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=600"]
  });
  overlay("dist-26", {
    blog: "ঢাকা জেলা — রাজধানী শহর ঢাকাকে ঘিরে গঠিত, দেশের প্রশাসনিক ও অর্থনৈতিক কেন্দ্র।",
    spots: [{ name: "লালবাগ কেল্লা", description: "মুঘল আমলের ঐতিহাসিক দুর্গ" }, { name: "আহসান মঞ্জিল", description: "নবাবদের ঐতিহাসিক প্রাসাদ" }]
  });
  overlay("dist-22", {
    blog: "কক্সবাজার জেলা — বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্রসৈকতের জন্য বিখ্যাত।",
    spots: [{ name: "কক্সবাজার সমুদ্রসৈকত", description: "বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্রসৈকত" }]
  });
  overlay("upa-365", {
    blog: "সাভার উপজেলা ঢাকার কাছাকাছি অবস্থিত হওয়ায় দ্রুত নগরায়ণ ও শিল্পায়ন হচ্ছে।",
    features: ["ঢাকা শহরের সীমান্তবর্তী", "শিল্প-কারখানা গড়ে উঠছে"]
  });
  overlay("uni-3271", {
    blog: "সাভার উপজেলার একটি গুরুত্বপূর্ণ ইউনিয়ন।",
    features: ["কৃষি ও শিল্প উভয়ই আছে"]
  });

  // মেহেরপুর জেলার ১৮টা ইউনিয়নের ২৪৩টা আসল গ্রাম এখন RAW_VILLAGES থেকে লোড হচ্ছে

  // https://wbmsmeefc.wb.gov.in/documents/district_profiles/district_profile_SOUTH_24_PARAGANAS.pdf
  // https://www.kmcgov.in/KMCPortal/outside_jsp/KMC_New_Borough_07_07_2015.jsp
  for(const [id,parent,level,name_bn,name_en] of wmData.regions.westBengal)demoRegions[id]={id,parent,level,name_bn,name_en,features:[],spots:[],gallery:[],blog:''}
  demoRegions['wb-district-kolkata'].blog='কলকাতা পুরসভার ১৬টি বোরোর অধীনে ১৪৪টি ওয়ার্ড রয়েছে।'
  const places=wmData.regions.places;
  for(const [id,spots] of Object.entries(places)){
   const r=demoRegions[id];r.spots=spots
   demoRegions[r.parent].spots.push({name:spots[0].name,description:r.name_bn+' · '+spots[0].description})
  }
  demoRegions['div-30'].gallery=[]
})();

// ---------------------------------------------------------------------------
// ৩) ব্যাকএন্ড — ডেমো (in-memory) অথবা আসল Firebase, একই ইন্টারফেসে
// ---------------------------------------------------------------------------
let backend = "demo";
let fb = null; // { db, auth, ...functions } — শুধু firebase মোডে পূরণ হবে

async function initBackend() {
  if (!IS_CONFIGURED) { backend = "demo"; return; }
  try {
    const [{ initializeApp }, firestoreMod, authMod] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"),
      import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    ]);
    const app = initializeApp(firebaseConfig);
    const db = firestoreMod.getFirestore(app);
    const auth = authMod.getAuth(app);
    fb = { db, auth, ...firestoreMod, ...authMod };
    backend = "firebase";
  } catch (err) {
    console.error("Firebase লোড করা যায়নি, ডেমো মোডে চলবে:", err);
    backend = "demo";
  }
}

// ইউনিফায়েড ডেটা API — app.js/admin.js উভয়ে এটাই ব্যবহার করে
const Api = {
  async getChildren(parent){return all().filter(r=>r.parent===parent).sort((a,b)=>a.name_bn.localeCompare(b.name_bn,'bn',{numeric:true}))},
  async getDivisions(){return this.getChildren(null)},
  async getRegion(id){return region(id)},
  async getAncestors(region) {
    const chain = [];
    let current = region;
    while (current && current.parent) {
      const parentDoc = await this.getRegion(current.parent);
      if (!parentDoc) break;
      chain.unshift(parentDoc);
      current = parentDoc;
    }
    return chain;
  },
  async updateRegionContent(id,data){await change(id,{...region(id),...data})},
  async createRegion(data){let id='custom-'+crypto.randomUUID();await change(id,{...data,id,blog:'',gallery:[],features:[],spots:[]});return id},
  async deleteRegion(id){if(all().some(r=>r.parent===id))throw Error('Delete the smaller regions first');await change(id,null)},
  async getPeople(id){return region(id)?.contacts||[]},
  async addPerson(id,p){let key=crypto.randomUUID();await this.updateRegionContent(id,{contacts:[...await this.getPeople(id),{...p,id:key,regionId:id}]});return key},
  async updatePerson(key,p){let r=all().find(x=>x.contacts?.some(a=>a.id===key));await this.updateRegionContent(r.id,{contacts:r.contacts.flatMap(a=>a.id!==key?[a]:p?[{...a,...p}]:[])})},
  async deletePerson(key){await this.updatePerson(key,null)}
}
let changes={}
async function change(id,value){
 if(!isLoggedIn())throw Error()
 let next={...changes,[id]:value}
 if(cloud())await fb.setDoc(doc('edits',id),{value});else await vault.publicEdits(next)
 changes=next;if(value)demoRegions[id]=value;else delete demoRegions[id]
}
const DEMO_ADMIN = { email: "demo@jomin.app", password: "demo1234" };
let demoLoggedIn = false;
let currentUser = null; // firebase মোডে User অবজেক্ট থাকবে

async function doLogin(email, password) {
  if (!cloud()) {
    // ডেমো মোডে সিকিউরিটির দরকার নেই — শুধু দুটো ফিল্ড খালি না থাকলেই লগইন সফল ধরা হচ্ছে,
    // যাতে টেস্ট করার সময় নির্দিষ্ট ক্রেডেনশিয়াল মনে রাখতে না হয়।
    if (email===DEMO_ADMIN.email && password===DEMO_ADMIN.password) {
      demoLoggedIn = true;
      return true;
    }
    return false;
  }
  try {
    const credential=await fb.signInWithEmailAndPassword(fb.auth, email, password);
    me=credential.user;await loadUser();
    return admin;
  } catch (e) {
    return false;
  }
}
async function doLogout() {
  if (!cloud()) { demoLoggedIn = false; renderRoute(); return; }
  await fb.signOut(fb.auth);location.reload();
}
function isLoggedIn() {
  return !cloud() ? demoLoggedIn : admin;
}

// ---------------------------------------------------------------------------
// ৫) হেল্পার
// ---------------------------------------------------------------------------
function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML.replaceAll('"',"&quot;").replaceAll("'","&#39;").replace(/\n/g, "<br>");
}
function debounce(fn, ms) {
  let h;
  return (...args) => { clearTimeout(h); h = setTimeout(() => fn(...args), ms); };
}

// ---------------------------------------------------------------------------
// ৬) রাউটার — #/  #/region/<id>  #/admin
// ---------------------------------------------------------------------------
const appRoot = document.getElementById("app");

function parseHash() {
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);
  if(['book','account','write','district','atlas','quiz','study','world-news','community','library'].includes(parts[0]))return {route:parts[0],id:parts[1]};
  if (parts.length === 0) return { route: "home" };
  if (parts[0] === "admin") return { route: "admin" };
  if (parts[0] === "search") return { route: "search" };
  if (parts[0] === "west") return {route:"atlas", id:"inwb"};
  if (parts[0] === "region") {
    if (parts.length !== 2) return {route:"invalid-region"};
    try {
      return {route:"region", id:decodeURIComponent(parts[1])};
    } catch (error) {
      if (!(error instanceof URIError)) throw error;
      return {route:"invalid-region"};
    }
  }
  return { route: "home" };
}
const upBtn=document.getElementById('jlUp')
const smooth=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
// A direct hash change creates a null state. Preserve Next's page metadata
// when adding our route key, so returning from a dialog stays in this document.
const pageState={...history.state}
for(const field of ['jl','path','depth','key','layer'])delete pageState[field]
const fresh=(path=null,depth=0)=>({jl:true,path,depth,key:crypto.randomUUID()})
let entry=history.state?.jl?history.state:fresh(),epochNav=0,overlay=null,restoring=false
const positions=new Map(),cardOrders=new Map(),mapViews=new Map()
function rememberOrder(parent,rows){
 const key=entry.key+'|'+parent
 if(!cardOrders.has(key))cardOrders.set(key,rows.map(r=>r.key))
 const order=new Map(cardOrders.get(key).map((id,i)=>[id,i]))
 return rows.sort((a,b)=>(order.get(a.key)??Infinity)-(order.get(b.key)??Infinity))
}
history.scrollRestoration='manual'

history.replaceState(entry,'')
function snapshot(){
 const q=document.getElementById('q')
 return {y:window.scrollY,q:q?.value||''}
}
function savePosition(){
 if(!restoring&&!overlay){
  positions.set(entry.key,snapshot())
  if(positions.size>150){
   const key=positions.keys().next().value
   positions.delete(key);mapViews.delete(key)
   for(const id of cardOrders.keys())if(id.startsWith(key+'|'))cardOrders.delete(id)
  }
 }
}
function controls(){
 upBtn.hidden=window.scrollY<Math.max(560,innerHeight*.85)||!!overlay
}
window.addEventListener('scroll',()=>{savePosition();controls()},{passive:true})
document.addEventListener('input',e=>{if(e.target.id==='q')savePosition()})
function record(hash,path=null){
 const replacing=!!overlay
 if(replacing)closeLayer(false)
 savePosition()
 entry=fresh(path,entry.depth+1)
 history[replacing?'replaceState':'pushState'](entry,'',hash||location.href)
 controls()
}
function navigate(hash){
 hash=stableLink(hash)
 if((location.hash||'#/')===hash&&!entry.path){
  if(overlay)closeLayer()
  if(hash==='#/'||hash==='#/search'){
   scrollTo({top:0,behavior:smooth()})
   if(hash==='#/search')$('#q')?.focus({preventScroll:true})
   return
  }
 }else record(hash)
 return renderRoute()
}
function layer(close){
 savePosition()
 overlay=close
 history.pushState({...entry,layer:true},'')
 document.documentElement.classList.add('jlLocked')
 controls()
}
function closeLayer(pop=true){
 if(!overlay)return
 const close=overlay;overlay=null
 document.documentElement.classList.remove('jlLocked')
 close();controls()
 if(pop&&history.state?.layer)history.back()
}
function showDialog(el){
 el.showModal()
 layer(()=>{if(el.open)el.close()})
 const onClose=overlay
 el.addEventListener('close',()=>{if(overlay===onClose)closeLayer()},{once:true})
}
upBtn.onclick=()=>scrollTo({top:0,behavior:smooth()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&overlay){e.preventDefault();closeLayer()}
})
window.addEventListener('popstate',e=>{
 const next=e.state?.jl?e.state:fresh()
 if(overlay)closeLayer(false)
 if(next.layer){history.back();return}
 if(entry.key===next.key)return
 entry=next
 if(!e.state?.jl)history.replaceState({...pageState,...entry},'')
 renderRoute(positions.get(entry.key)||{y:0})
})
async function renderRoute(pos){
 const serial=++epochNav
 restoring=true
 controls()
 try{
  await drawRoute()
  if(serial!==epochNav)return
  const q=$('#q')
  if(q&&pos?.q){q.restoreSearch?.();q.value=pos.q;q.oninput()}
  scrollTo({top:pos?.y||0,behavior:'instant'})
 }finally{
  if(serial===epochNav){restoring=false;savePosition();controls()}
 }
}
function rememberMap(chain){
 const path=chain.map(a=>a.key)
 if(JSON.stringify(path)===JSON.stringify(entry.path))return
 record(null,path)
 const top=document.querySelector('.space')?.getBoundingClientRect().top
 if(top!=null&&top<54)scrollTo({top:Math.max(0,window.scrollY+top-64),behavior:smooth()})
}


// আর্টিফ্যাক্ট প্রিভিউতে <a href="#..."> ক্লিক করলে ব্রাউজার এটাকে "external link"
// হিসেবে ধরে একটা কনফার্মেশন পপআপ দেখায় — তাই ভেতরের নেভিগেশনের জন্য কোথাও <a href>
// ব্যবহার না করে data-nav অ্যাট্রিবিউট + এই ডেলিগেটেড ক্লিক হ্যান্ডলার দিয়ে হ্যাশ বদলানো হয়।
document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-nav]");
  if (!target) return;
  e.preventDefault();
  const route = target.dataset.nav;
  
  navigate(route ? "#/" + route : "#/");
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const target = e.target.closest("[data-nav]");
  if (!target) return;
  e.preventDefault();
  const route = target.dataset.nav;
  
  navigate(route ? "#/" + route : "#/");
});













const wnQuickStates=new Map()
let wnCountry='',wnTag='',wnTone=0,wnTopic=0,wnFollows=new Set(),wnOrigin=null

function worldNews(id){
 const {wmStories}=wmData.news
 const article=wmStories[id], root=document.createElement('main')
 root.className='wNews';appRoot.replaceChildren(root)
 const photo=i=>'<span class="wnImage" aria-hidden="true" style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*50+'%"></span>'
 document.title='World News — WorldMirror'
 if(article&&/^\d$/.test(id)){
  const [code,title,p,q]=article
  root.innerHTML='<div class="wnTools"><button id="wnBack">← World News</button><button id="wnFollow"></button></div><article class="wnArticle" lang="bn"><div class="wnDemo">নমুনা সংবাদ · কাল্পনিক ঘটনা ও ছবি</div><h1>'+title+'</h1>'+photo(id)+'<p>'+p+'</p><p>'+q+'</p></article>'
  const follow=$('#wnFollow'),sync=()=>{follow.textContent=(wnFollows.has(code)?'Following ':'Follow ')+atlas.get(code).en;follow.setAttribute('aria-pressed',wnFollows.has(code))}
  sync();follow.onclick=()=>{if(wnFollows.has(code))wnFollows.delete(code);else wnFollows.add(code);sync();try{vault.write('news',[...wnFollows])}catch{}}
  $('#wnBack').onclick=()=>wnOrigin===entry.key?history.back():navigate('#/world-news')
  return
 }
 const tabs=(names,sel)=>names.map((n,i)=>'<button aria-pressed="'+(i===sel)+'">'+n+'</button>').join('')
 root.innerHTML='<div class="wnNav"><nav class="wnTone" aria-label="News type">'+tabs(['Positive News','Negative News'],wnTone)+'</nav><nav class="wnTopics" aria-label="News feed">'+tabs(['For You','Latest','Country','Topic','Following'],wnTopic)+'</nav><div class="wnChips"></div></div><details class="wmQuick"><summary>Quick Updates</summary><div class="wmQuickBody"></div></details><div class="wnDemo">Demo · Sample stories and images</div><section id="wnList" lang="bn"></section><dialog class="wnSheet" aria-labelledby="wnHeading"><div class="wnInner"><header><h2 id="wnHeading"></h2><button aria-label="Close" class="wnClose">×</button></header><input type="search" placeholder="Search country or code" aria-label="Search news countries" autocomplete="off"><div class="wnOptions"></div></div></dialog>'
 const list=$('#wnList'),chips=$('.wnChips'),sheet=$('.wnSheet'),options=$('.wnOptions'),query=sheet.querySelector('input'),nav=$('.wnTopics')
 const topics=['Politics','Economy','Geopolitics','Diplomacy','Science','Technology','Education','Research','Environment','Health','Business','Innovation','Religion','Society','War & Conflict','Human Rights','Sports','Culture']
 const tags=[[8,7],[6,5,11],[1,10],[4,7,8],[10,1],[13,8],[13,9,8],[1,8],[8,9]]
 const follows=i=>wnFollows.has(wmStories[i][0])||tags[i].some(t=>wnFollows.has(topics[t]))
 const score=i=>Number(follows(i))*3+Number(wmStories[i][0]===selectedCountry)
 const label=k=>atlas.get(k)?.label||k
 const quick=$('.wmQuick'),quickBody=$('.wmQuickBody')
 const editions=['Short Info','Daily Brief','Today’s Highlights']
 const morning=[
 'উপকূলের চরে কেওড়া আর বাইন লাগাচ্ছেন স্থানীয়রা।',
 'স্কুলের ছাদে সৌর প্যানেল বসিয়ে কম্পিউটার ল্যাবে বিদ্যুৎ দেওয়া হচ্ছে।',
 'স্কুল শুরুর আগেই শহরে পৌঁছাবে আল্পসের প্রথম ট্রেন।',
 'প্রবালপ্রাচীরের অগভীর পানিতে সবুজ কচ্ছপের দেখা পেয়েছেন ডুবুরিরা।',
 'মোহনায় বাতাস বাড়ায় মাছ ধরার নৌকা ঘাটে ফিরছে।',
 'রাতের ভাঙনের পর সকালেই ঘরের টিন খুলতে শুরু করেছে কয়েকটি পরিবার।',
 'পানিতে গ্রামের রাস্তা ডুবে যাওয়ায় নৌকায় চলাচল করছেন বাসিন্দারা।',
 'স্পেনের জলাধারে পানি কমে পুরোনো ঘাট শুকিয়ে গেছে।',
 'কানাডার বনাঞ্চলে আগুন ছড়িয়ে পড়েছে।']
 const evening=[
 'বর্ষার পর টিকে থাকা চারার হিসাব রাখবেন গ্রামের তরুণেরা।',
 'ক্লাস শেষে বাড়তি সৌরবিদ্যুৎ জমা রাখা হচ্ছে ব্যাটারিতে।',
 'শহর থেকে ফেরার জন্য বিকেলে বাড়তি ট্রেন রেখেছে রেল কর্তৃপক্ষ।',
 'একই কচ্ছপ দুবার গোনা এড়াতে ছবিতে মাথার আঁশ মিলিয়ে দেখা হচ্ছে।',
 'জেলেদের কয়েকটি জাল এখনও নদীতে। আবহাওয়া ভালো হলে তাঁরা জাল তুলবেন।',
 'ভাঙনে রাস্তার অংশ হারিয়ে বাজারে যেতে হচ্ছে ঘুরপথে।',
 'বাজার থেকে খাবার আনতে কয়েকটি পরিবার একসঙ্গে নৌকা ভাড়া করেছে।',
 'কোন জমিতে আগে সেচ দেওয়া হবে তা নিয়ে বৈঠক করেছেন কৃষকেরা।',
 'দাবানলের ধোঁয়ায় দৃশ্যমানতা কমায় পাহাড়ি সড়ক বন্ধ হয়েছে।']
 const quickState=wnQuickStates.get(entry.key)||{open:false,edition:0}
 wnQuickStates.set(entry.key,quickState)
 if(wnQuickStates.size>100)wnQuickStates.delete(wnQuickStates.keys().next().value)
 quick.open=quickState.open
 quick.ontoggle=()=>{quickState.open=quick.open}
 function brief(ids){
  const mode=quickState.edition
  const sub=quickState.period||0
  const buttons=(items,key,current)=>items.map((item,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(current===i)+'">'+item+'</button>').join('')
  const header='<div class="wmEditions">'+buttons(editions,'edition',mode)+'</div>'
  let content
  if(mode===0){
   const quotes=[['Dollar','USD / BDT','৳122.50','+0.20%'],['Gold','22K / ভরি','৳1,65,000','−0.35%'],['Brent Oil','USD / barrel','$72.40','+0.61%']]
   content='<div class="wmMarket"><div class="wmRates">'+quotes.map(([name,unit,price,delta])=>'<div><strong>'+name+'</strong><small>'+unit+'</small><b>'+price+'</b><em class="'+(delta.startsWith('+')?'gain':'loss')+'">'+delta+'</em></div>').join('')+'</div><p>Sample prices · Not live</p></div>'
  }else{
   const period=mode===1?'<div class="wmPeriod" role="group" aria-label="Daily Brief edition">'+buttons(['Morning Brief','Evening Brief'],'period',sub)+'</div>':''
   const lines=ids.slice(0,mode===2?5:3).map(i=>{
    const copy=mode===2?wmStories[i][1]:(sub?evening:morning)[i]
    return '<button data-story="'+i+'" class="wmBriefLine">'+E(copy)+'</button>'
   }).join('')
   content=period+'<div class="wmLines" lang="bn" aria-live="polite">'+(lines||'<p>এই নির্বাচনে কোনো নমুনা সংবাদ নেই।</p>')+'</div>'
  }
  quickBody.innerHTML=header+content
  quickBody.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(b.hasAttribute('data-story')){
    quickState.open=true;navigate('#/world-news/'+b.dataset.story);wnOrigin=entry.key
    return
   }
   const key=b.hasAttribute('data-period')?'period':'edition'
   quickState[key]=Number(b.dataset[key]);brief(ids)
   quickBody.querySelector('[data-'+key+'][aria-pressed=true]').focus({preventScroll:true})
  }
 }
 function feed(reset=false){
  const order=(wnTopic===1?[3,1,0,2,8,6,4,7,5]:[0,2,1,3,5,8,4,7,6]).filter(n=>wmStories[n])
  if(!wnTopic)order.sort((a,b)=>score(b)-score(a))
  const ids=order.filter(i=>Number(i>=4)===wnTone&&(wnTopic!==4||follows(i))&&(!wnCountry||wmStories[i][0]===wnCountry)&&(!wnTag||tags[i].includes(topics.indexOf(wnTag))))
  brief(ids)
  chips.innerHTML=[wnCountry,wnTag].map((v,i)=>v?'<button data-clear="'+i+'" aria-label="Remove '+E(label(v))+'">'+E(label(v))+' <span>×</span></button>':'').join('')
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===wnTopic||i===2&&!!wnCountry||i===3&&!!wnTag)))
  const filtered=wnCountry||wnTag
  list.innerHTML=ids.map(i=>'<button class="wnCard" data-story="'+i+'"><strong>'+wmStories[i][1]+'</strong>'+photo(i)+'</button>').join('')||'<div class="wnEmpty" lang="en">'+(wnTopic===4&&!wnFollows.size?'Follow a country or topic to see its stories here.':'No sample stories match this selection.')+'<br><button>'+(filtered?'Clear filters':'Explore stories')+'</button></div>'
  if(reset)window.scrollTo(0,0)
 }
 function followButton(k){
  const on=wnFollows.has(k)
  return '<button class="wnPlus" aria-pressed="'+on+'" aria-label="'+(on?'Unfollow ':'Follow ')+E(label(k))+'" data-follow="'+E(k)+'">'+(on?'Following':'Follow')+'</button>'
 }
 let countryMode=true
 function row(k){
  const checked=k===(countryMode?wnCountry:wnTag)
  const img=countryMode&&countryFlags[k]?'<img alt="" src="'+countryFlags[k]+'">':''
  return '<div class="wnOption"><button class="wnPick" aria-pressed="'+checked+'" data-value="'+E(k)+'">'+img+'<span>'+E(label(k))+'</span></button>'+followButton(k)+'</div>'
 }
 function choices(){
  const q=norm(query.value)
  options.classList.toggle('wnGrid',!countryMode)
  if(!countryMode){options.innerHTML=topics.map(row).join('');return}
  const matches=k=>!q||[k,atlas.get(k).native,atlas.get(k).en,label(k)].some(t=>norm(t).includes(q))
  let html=matches(selectedCountry)?row(selectedCountry):''
  for(const c of atlas.get('world').kids){
   const keys=myCountries(c).filter(k=>k!==selectedCountry&&matches(k)).sort((a,b)=>label(a).localeCompare(label(b),placeLang))
   if(keys.length)html+='<h3>'+E(label(c))+'</h3>'+keys.map(row).join('')
  }
  options.innerHTML=html||'<p class="wnEmpty">No countries found</p>'
 }
 function openSheet(isCountry){
  countryMode=isCountry
  $('#wnHeading').textContent=isCountry?'News by Country':'News by Topic'
  query.hidden=!isCountry;query.value=''
  choices();showDialog(sheet);options.scrollTop=0
 }
 query.oninput=()=>{choices();options.scrollTop=0}
 sheet.onclick=e=>{if(e.target===sheet||e.target.closest('.wnClose'))closeLayer()}
 options.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  const k=b.dataset.follow
  if(k){
   if(wnFollows.has(k))wnFollows.delete(k);else wnFollows.add(k)
   try{vault.write('news',[...wnFollows])}catch{}
   b.outerHTML=followButton(k);feed();return
  }
  const v=b.dataset.value
  if(countryMode)wnCountry=wnCountry===v?'':v
  else wnTag=wnTag===v?'':v
  closeLayer();feed(true)
 }
 chips.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.clear==='0')wnCountry='';else wnTag='';feed(true)}
 Array.from($('.wnTone').children).forEach((b,i)=>b.onclick=()=>{
  wnTone=i;for(const el of b.parentNode.children)el.setAttribute('aria-pressed',el===b);feed(true)
 })
 Array.from(nav.children).forEach((b,i)=>{
  if(i===2||i===3)b.setAttribute('aria-haspopup','dialog')
  b.onclick=()=>{if(i===2||i===3)return openSheet(i===2);wnTopic=i;feed(true)}
 })
 list.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(!b.dataset.story){if(wnCountry||wnTag){wnCountry=wnTag=''}else wnTopic=0;feed(true);return}
  navigate('#/world-news/'+b.dataset.story);wnOrigin=entry.key
 }
 feed()
}




















let cm

let cmType=0,cmTab=0,cmFilter=-1
const cmViews=new Map(),cmProfileTabs=new Map()
function community(id){
 const {cmPeople,cmTopics,cmSeed}=wmData.community
 const profile=/^profile-[0-3]$/.test(id)?Number(id.slice(-1)):null
 const root=document.createElement('main');root.className='wNews cm';appRoot.replaceChildren(root)
 document.title='Community — WorldMirror'
 const items=[...cm.own,...cmSeed],story=items.find(x=>x.id===id)
 const marks={like:'M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z',comment:'M4 4h16v13H9l-5 4Z',share:'M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3',save:'M5 3h14v18l-7-5-7 5Z',write:'M4 20l5-1L21 7l-4-4L5 15Zm10-14 4 4'}
 function iconCM(k,on=false){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(on?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+marks[k]+'"/></svg>'}
 if(id!==undefined && profile===null && !story)return unavailable('community')
 const tab=(labels,active,key)=>labels.map((t,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(i===active)+'">'+t+'</button>').join('')
 root.innerHTML=(story||profile!==null?'<button class="cmBack">← '+(cmViews.get(entry.key)==='profile'?'Profile':cmViews.get(entry.key)==='story'?'Back':'Community')+'</button>':'<div class="wnNav"><nav aria-label="Content" class="wnTone">'+tab(['Posts','Articles'],cmType,'type')+'</nav><nav class="wnTopics" aria-label="Community feed">'+tab(['Following','Explore','Topics','Saved'],cmTab,'tab')+'</nav></div><div class="cmCompose"><button data-author="3" aria-label="My profile">'+avatar(3)+'</button><button class="cmWrite" data-act="write">'+iconCM('write')+(cmType?'Write an article':'Write a post')+'</button></div>')+'<div class="cmFeed"></div><dialog class="wnSheet cmSheet"><div class="wnInner"><header><h2></h2><button class="wnClose" aria-label="Close">×</button></header><div class="cmPanel"></div></div></dialog><div role="status" class="cmMsg"></div>'
 const feed=root.querySelector('.cmFeed'),dialog=root.querySelector('dialog'),panel=root.querySelector('.cmPanel')
 function tell(msg){const el=root.querySelector('.cmMsg');el.textContent=msg;setTimeout(()=>el.textContent='',2400)}
 function save(){try{vault.write('community',cm)}catch{tell('Changes are temporary in this browser.')}}
 function toggle(k,v){cm[k]=cm[k].includes(v)?cm[k].filter(x=>x!==v):[...cm[k],v];save()}
 function avatar(a,cover=false){
  const src=a===3&&cm.profile?.[cover?'cover':'photo']
  const style=src?' style="background-image:url('+src+');background-size:cover;background-position:center"':''
  return '<span class="'+(cover?'cmCover':'cmAvatar')+' a'+a+'"'+style+' role="img" aria-label="'+(cover?'Cover photo':'Profile photo')+'">'+(!src&&a===3&&!cover?'Y':'')+'</span>'
 }
 function profilePage(a){
  const own=a===3, name=own?cm.profile?.name||'You':cmPeople[a][0], role=cmPeople[a][1]
  const bio=own?cm.profile?.bio||'':cmPeople[a][2]
  const interests=[[0,3,5],[1,4,5],[2,5,3],cm.profile?.interests||[]][a]
  const posts=items.filter(x=>x.author===a&&!x.title), articles=items.filter(x=>x.author===a&&x.title)
  const group=cmProfileTabs.get(entry.key)||0
  const visible=group?articles:posts
  document.title=name+' — WorldMirror'
  feed.innerHTML='<section class="cmHero">'+avatar(a,true)+'<div class="cmInfo"><div class="cmIdentity">'+avatar(a)+(own?'<button class="cmFollow" data-act="edit">Edit profile</button>':follow(a))+'</div><h1>'+E(name)+(role?'<small>'+role+'</small>':'')+'</h1>'+(bio?'<p>'+E(bio)+'</p>':'')+(interests.length?'<h3>Interests</h3><div class="cmTags">'+interests.map(t=>'<button data-topic="'+t+'">'+cmTopics[t]+'</button>').join('')+'</div>':'')+'</div><nav aria-label="Profile content">'+tab(['Posts · '+posts.length,'Articles · '+articles.length],group,'group')+'</nav></section>'+(own?'<button class="cmWrite" data-act="write">'+iconCM('write')+(group?'Write an article':'Write a post')+'</button>':'')+(visible.map(card).join('')||'<div class="wnEmpty">No '+(group?'articles':'posts')+' yet.</div>')
 }
 function editProfile(){
  const old=cm.profile||{}
  modal('Edit profile','<form><label>Name<input name="name" maxlength="50" value="'+E(old.name||'')+'" placeholder="Your name"></label><label>Profile photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><label>Cover photo<input type="file" name="cover" accept="image/jpeg,image/png,image/webp"></label><label>Bio<textarea name="bio" rows="2" maxlength="240"></textarea></label><strong>Interests</strong><div class="cmChecks">'+cmTopics.map((t,i)=>'<label><input type="checkbox" name="interests" value="'+i+'" '+(old.interests?.includes(i)?'checked':'')+'>'+t+'</label>').join('')+'</div><small>Preview only · Saved in this browser</small><button class="cmPrimary">Save profile</button></form>')
  panel.querySelector('textarea').value=old.bio||''
  panel.querySelector('form').onsubmit=async e=>{
   e.preventDefault()
   const data=new FormData(e.target),next={...old,name:data.get('name').trim(),bio:data.get('bio').trim(),interests:data.getAll('interests').map(Number)}
   const status=e.target.querySelector('small')
   try{
    for(const key of ['photo','cover']){
     const f=data.get(key);if(!f?.size)continue
     const img=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,(key==='photo'?512:1280)/Math.max(img.width,img.height))
     c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
     c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();next[key]=c.toDataURL('image/jpeg',.85)
    }
    vault.write('community',{...cm,profile:next})
    cm.profile=next;closeLayer();paint()
   }catch{status.textContent='Could not save. Try a smaller photo or check browser storage.'}
  }
 }
 function byline(a){
  const [name,badge,,initial]=cmPeople[a]
  return '<button class="cmAuthor" data-author="'+a+'">'+avatar(a)+'<span><b>'+E(a===3?cm.profile?.name||name:name)+'</b>'+(badge?'<small>'+badge+'</small>':'')+'</span></button>'
 }
 function follow(a){return a===3?'':'<button class="cmFollow" data-follow="'+a+'" aria-pressed="'+cm.authors.includes(a)+'">'+(cm.authors.includes(a)?'Following':'Follow')+'</button>'}
 function card(x){
  const liked=cm.likes.includes(x.id),saved=cm.saved.includes(x.id),count=cm.comments[x.id]?.length||0
  const body='<div lang="bn">'+(x.title?'<h2>'+E(x.title)+'</h2>':'')+'<p>'+E(x.title&&!story?x.body.split('\n')[0]:x.body)+'</p></div>'
  return '<article class="cmCard" data-id="'+x.id+'"><header>'+(profile===null?byline(x.author)+follow(x.author):'')+'</header><button class="cmTag" data-topic="'+x.topic+'">'+cmTopics[x.topic]+'</button>'+(story?body:'<button class="cmRead" data-act="read">'+body+(x.title?'<span>Read article →</span>':'')+'</button>')+'<footer><button data-act="like" aria-pressed="'+liked+'">'+iconCM('like',liked)+(liked?'Liked':'Like')+'</button><button data-act="comment">'+iconCM('comment')+'Comment'+(count?' '+count:'')+'</button><button data-act="share">'+iconCM('share')+'Share</button><button data-act="save" aria-pressed="'+saved+'">'+iconCM('save',saved)+(saved?'Saved':'Save')+'</button></footer></article>'
 }
 function paint(){
  if(profile!==null)return profilePage(profile)
  if(story){feed.innerHTML=card(story);return}
  const selected=items.filter(x=>!!x.title===!!cmType&&(cmTab===0?cm.authors.includes(x.author)||x.author===3:cmTab===3?cm.saved.includes(x.id):cmTab===2&&cmFilter!==-1?cmFilter===x.topic:true))
  if(cmTab===2&&cmFilter===-1)selected.sort((a,b)=>Number(cm.topics.includes(b.topic))-Number(cm.topics.includes(a.topic)))
  const topics=cmTab!==2?'':'<div class="cmTags"><button data-topic="-1" aria-pressed="'+(cmFilter===-1)+'">All</button>'+tab(cmTopics,cmFilter,'topic')+'</div>'+(cmFilter<0?'':'<button class="cmTopicFollow" data-act="topicFollow">'+(cm.topics.includes(cmFilter)?'Unfollow ':'Follow ')+cmTopics[cmFilter]+'</button>')
  feed.innerHTML=topics+(selected.map(card).join('')||'<div class="wnEmpty">'+(cmTab===3?'Nothing saved here yet.':cmTab===0?'Follow an author to see their writing here.':'No entries for this topic yet.')+'<br><button data-tab="1">Explore</button></div>')
 }
 function modal(name,html){dialog.querySelector('h2').textContent=name;panel.innerHTML=html;showDialog(dialog)}
 function refresh(){community();window.scrollTo(0,0)}
 function comments(x){
  modal('Comments','<div class="cmReplies"></div><form><textarea aria-label="Comment" required maxlength="1600" placeholder="Write a comment"></textarea><button class="cmPrimary">Comment</button></form>')
  function replies(){panel.querySelector('.cmReplies').innerHTML=(cm.comments[x.id]||[]).map(t=>'<p><b>You</b><br>'+E(t)+'</p>').join('')||'<p>No comments yet.</p>'}
  replies();panel.querySelector('form').onsubmit=e=>{e.preventDefault();const field=panel.querySelector('textarea');if(!field.value.trim())return;(cm.comments[x.id]??=[]).push(field.value.trim());field.value='';save();replies();paint();field.focus()}
 }
 function write(){
  const writingType=profile===3?(cmProfileTabs.get(entry.key)||0):cmType
  modal(writingType?'Write an article':'Write a post','<form><select aria-label="Topic" name="topic">'+cmTopics.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')+'</select>'+(writingType?'<input name="title" required maxlength="160" placeholder="Article title" aria-label="Title">':'')+'<textarea name="body" required rows="6" placeholder="Share your thoughts…" aria-label="Content"></textarea><small>Preview only · Saved in this browser</small><button class="cmPrimary">Add to preview</button></form>')
  panel.querySelector('form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target),body=data.get('body').trim(),title=(data.get('title')||'').trim();if(!body||(writingType&&!title))return
   const x={id:crypto.randomUUID(),title,body,topic:Number(data.get('topic')),author:3};cm.own.unshift(x);save();closeLayer();if(profile===3)community(id);else{cmTab=0;refresh()}}
 }
 root.onclick=async e=>{
  const b=e.target.closest('button');if(e.target===dialog||b?.classList.contains('wnClose')){closeLayer();return}
  if(!b)return
  const d=b.dataset,x=items.find(i=>i.id===b.closest('article')?.dataset.id)
  if(b.classList.contains('cmBack')){if(cmViews.has(entry.key))history.back();else navigate('#/community');return}
  if(d.type!==undefined){cmType=+d.type;refresh();return}
  if(d.tab!==undefined){cmTab=+d.tab;cmFilter=-1;refresh();return}
  if(d.topic!==undefined){cmTab=2;cmFilter=+d.topic;if(story||profile!==null)navigate('#/community');else refresh();return}
  if(d.follow!==undefined){toggle('authors',+d.follow);b.setAttribute('aria-pressed',String(cm.authors.includes(+d.follow)));b.textContent=cm.authors.includes(+d.follow)?'Following':'Follow';paint();return}
  if(d.group!==undefined){cmProfileTabs.set(entry.key,+d.group);paint();return}
  if(d.act==='edit')return editProfile()
  if(d.author!==undefined){
   navigate('#/community/profile-'+d.author);cmViews.set(entry.key,story?'story':'feed');return
  }
  if(d.act==='write')return write()
  if(d.act==='topicFollow'){toggle('topics',cmFilter);paint();return}
  if(d.act==='read'||d.open){if(d.open===story?.id&&story){closeLayer();return}navigate('#/community/' + (d.open||x.id));cmViews.set(entry.key,profile!==null?'profile':'feed');return}
  if(d.act==='comment')return comments(x)
  if(d.act==='save'||d.act==='like'){toggle(d.act==='like'?'likes':'saved',x.id);paint();return}
  if(d.act==='share'){
   const text=cmPeople[x.author][0]+' · WorldMirror\n'+(x.title?x.title+'\n':'')+x.body
   try{await navigator.clipboard.writeText(text);tell('Copied for sharing')}catch{modal('Share','<textarea rows="6" readonly aria-label="Text to copy">'+E(text).replaceAll('<br>','\n')+'</textarea>');panel.querySelector('textarea').select()}
  }
 }
 paint()
}











let wmShelfType=0,wmShelfTab=0,wmShelfFilter='',wmShelfQ='',wmReading

const wmReaderEntries=new Set()
function wmLibrary(id){
 const {wmBooks}=wmData.library
 const {cmPeople}=wmData.community
 const root=document.createElement('main');root.className='wNews lb';appRoot.replaceChildren(root)
 const writer=i=>i<6?cmPeople[wmBooks[i][1]][0]:'বিশ্বদর্পন'
 const name=i=>wmBooks[i][0]
 const storeRead=()=>{try{vault.write('reading',wmReading)}catch{root.querySelector('.lbHint').textContent='Session only'}}
 const cover=i=>'<span class="lbArt" style="--x:'+i%3*50+'%;--y:'+Math.floor(i/3)*50+'%;--ink:'+(i%2?'#392e24':'#fff9e9')+'"><span lang="bn">'+E(i<6?name(i):writer(i))+'</span></span>'
 const tile=i=>'<button class="lbTile" data-read="'+i+'">'+cover(i)+'<b>'+E(name(i))+'</b><small>'+E(writer(i))+'</small></button>'
 const grid=ids=>'<div class="lbGrid">'+ids.map(tile).join('')+'</div>'
 if(/^[0-8]$/.test(id)){
  const i=Number(id),book=wmBooks[i];let p=wmReading.pages[i]||0
  document.title=name(i)+' — WorldMirror'
  wmReading.last=[i,...wmReading.last.filter(n=>n!==i)]
  function read(){
   const saved=wmReading.saved.includes(i)
   root.innerHTML='<div class="wnTools"><button id="lbBack">← Library</button><button id="lbSave" aria-pressed="'+saved+'">'+(saved?'Saved ✓':'Save')+'</button></div><div class="lbIntro">'+cover(i)+'<div><small>'+book[2]+'</small><h1>'+name(i)+'</h1><button id="lbWriter">'+writer(i)+'</button></div></div><div class="lbHint">Sample edition · Page '+(p+1)+' of 3</div><article class="lbText" lang="bn">'+E(book[p+3])+'</article><div class="lbTurn"><button '+(!p?'disabled':'')+'>← Previous</button><button>'+(p===2?'Finish':'Next →')+'</button></div>'
   wmReading.pages[i]=p;storeRead()
   const back=()=>wmReaderEntries.has(entry.key)?history.back():navigate('#/library')
   $('#lbBack').onclick=back
   $('#lbSave').onclick=()=>{wmReading.saved=saved?wmReading.saved.filter(n=>n!==i):[i,...wmReading.saved];read()}
   $('#lbWriter').onclick=()=>{if(i<6)navigate('#/community/profile-'+book[1]);else back()}
   root.querySelectorAll('.lbTurn button').forEach((b,j)=>b.onclick=()=>{if(j&&p===2){wmReading.last=wmReading.last.filter(n=>n!==i);delete wmReading.pages[i];storeRead();back();return}p+=j?1:-1;read();scrollTo(0,0)})
  }
  read();return
 }
 document.title='Library — WorldMirror'
 const tabs=(list,sel,key)=>list.map((t,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(i===sel)+'">'+t+'</button>').join('')
 root.innerHTML='<div class="wnNav"><nav class="wnTone">'+tabs(['E-books','Magazines'],wmShelfType,'kind')+'</nav><nav class="wnTopics">'+tabs(['For You','Latest','Categories','Authors','My Library'],wmShelfTab,'shelf')+'</nav></div><div class="lbFind">'+icon(1)+'<input type="search" placeholder="Search by title or author" aria-label="Search library"></div><div class="lbResults"></div>'
 const input=root.querySelector('input'),results=root.querySelector('.lbResults');input.value=wmShelfQ
 function show(){
  const base=(wmShelfType?[6,7,8]:[0,1,2,3,4,5]).filter(n=>wmBooks[n]),filter=i=>wmShelfTab===2?wmBooks[i][2]:writer(i)
  let ids=base.filter(i=>norm(name(i)+writer(i)+wmBooks[i][2]).includes(norm(wmShelfQ)))
  let html=''
  if(wmShelfTab===2||wmShelfTab===3){
   html='<div class="cmTags">'+['',...new Set(base.map(filter))].map(t=>'<button data-choice="'+E(t)+'" aria-pressed="'+(wmShelfFilter===t)+'">'+(t||'All')+'</button>').join('')+'</div>'
   if(wmShelfFilter)ids=ids.filter(i=>filter(i)===wmShelfFilter)
  }
  const resume=wmReading.last.filter(i=>ids.includes(i))
  if((!wmShelfTab||wmShelfTab===4)&&resume.length&&!wmShelfQ)html+='<h2>Continue Reading</h2>'+resume.slice(0,wmShelfTab?6:1).map(i=>'<button class="lbResume" data-read="'+i+'">'+cover(i)+'<span>'+name(i)+'<small>Page '+(wmReading.pages[i]+1)+' of 3</small></span>→</button>').join('')
  if(wmShelfTab===4)ids=wmReading.saved.filter(i=>ids.includes(i))
  if(wmShelfTab===1&&!wmShelfType)ids.reverse()
  const heading=wmShelfQ?'Search results':wmShelfTab===4?'Saved':wmShelfType?'বিশ্বদর্পন':wmShelfTab===0?'Featured Books':['','Latest','Categories','Authors'][wmShelfTab]
  html+='<h2>'+heading+'</h2>'
  if(!ids.length)html+='<div class="wnEmpty">'+(wmShelfTab===4?'Open a title and tap Save to keep it here.':'No matching titles.')+'</div>'
  else if(!wmShelfTab&&!wmShelfType&&!wmShelfQ)html+=grid(ids.slice(0,3))+'<h2>New Arrivals</h2>'+grid(ids.slice(3))
  else html+=grid(ids)
  results.innerHTML=html+'<div class="lbHint">Preview · Sample editions</div>'
 }
 input.oninput=()=>{wmShelfQ=input.value;show()}
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  const d=b.dataset
  if(d.read!==undefined){navigate('#/library/'+d.read);wmReaderEntries.add(entry.key);return}
  if(d.choice!==undefined){wmShelfFilter=d.choice;show();return}
  if(d.kind!==undefined)wmShelfType=+d.kind
  if(d.shelf!==undefined)wmShelfTab=+d.shelf
  wmShelfQ=wmShelfFilter='';wmLibrary();scrollTo(0,0)
 }
 show()
}

















let csMode=0,csQ='',csData,csRun=null

const csVisits=new Set()
function showCourses(route,id){
 const {wmCourses}=wmData.courses
 const {wmBooks}=wmData.library || {}
 const root=document.createElement('main');root.className='wNews lb cs';appRoot.replaceChildren(root)
 const quiz=route==='quiz',key=quiz?'quiz':'study',i=/^[0-4]$/.test(id)?+id:-1
 const state=n=>csData[n]??={done:[],page:0}
 const save=()=>{try{vault.write('courses',csData)}catch{root.querySelector('.csNote').textContent='Session only'}}
 const art=n=>{const j=wmCourses[n][0];return '<span aria-hidden="true" class="csPic"><span class="lbArt" style="--x:'+j%3*50+'%;--y:'+Math.floor(j/3)*50+'%"></span></span>'}
 const go=path=>{navigate('#/'+path);csVisits.add(entry.key)}
 const tabs=(arr,index,k)=>arr.map((t,j)=>'<button data-'+k+'="'+j+'" aria-pressed="'+(index===j)+'">'+t+'</button>').join('')
 document.title=(i>=0?wmCourses[i][1]:quiz?'Quiz':'Courses')+' — WorldMirror'
 if(i<0){
  root.innerHTML='<div class="wnNav"><nav class="wnTone" aria-label="Learning">'+tabs(['Courses','Quiz'],+quiz,'mode')+'</nav><nav class="wnTopics">'+tabs(['Explore','My Courses','Saved'],csMode,'tab')+'</nav></div><div class="lbFind">'+icon(1)+'<input type="search" placeholder="Search courses or topics" aria-label="Search courses"></div><div class="csList"></div><p class="csNote">Preview · Sample lessons and quizzes</p>'
  const input=root.querySelector('input'),list=root.querySelector('.csList')
  function paint(){
   const ids=wmCourses.map((_,j)=>j).filter(j=>(!csMode||(csMode===1?(state(j).started||(quiz&&state(j).score!=null)):state(j).saved))&&norm(wmCourses[j].slice(1,3).join(' ')).includes(norm(csQ)))
   const active=ids.filter(j=>state(j).started&&state(j).done.length<2).sort((a,b)=>state(b).time-state(a).time)[0]
   const tile=j=>{
    const [,title,cat]=wmCourses[j],st=state(j)
    const line=quiz?(st.score==null?'2 questions':'Best score · '+st.score+'/2'):st.started?(st.done.length===2?'Completed':st.done.length+' of 2 lessons'):'2 lessons · 1 quiz'
    return '<button class="csTile" data-course="'+j+'">'+art(j)+'<span class="csCaption"><small>'+cat+'</small><b>'+title+'</b><em>'+line+'</em></span></button>'
   }
   list.innerHTML=(!quiz&&!csMode&&!csQ&&active!=null?'<h2>Continue Learning</h2><button class="csContinue" data-course="'+active+'">'+wmCourses[active][1]+' <span>Lesson '+(state(active).page+1)+' →</span></button>':'')+
   (ids.length?'<h2>'+(csQ?'Search results':csMode?['','My Courses','Saved'][csMode]:quiz?'Practice Quizzes':'Featured Course')+'</h2>'+(!csMode&&!quiz&&!csQ?'<div class="csHero">'+tile(ids.shift())+'</div><h2>More Courses</h2>':'')+'<div class="csGrid">'+ids.map(tile).join('')+'</div>':'<div class="wnEmpty">'+(csQ?'No matching courses.':csMode===1?'Start a lesson to see it here.':'Save a course to find it here.')+'<br><button data-tab="0">Explore courses</button></div>')
  }
  input.value=csQ;input.oninput=()=>{csQ=input.value;paint()}
  root.onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return
   if(d.mode!==undefined&&+d.mode!==+quiz){csQ='';csMode=0;navigate(+d.mode?'#/quiz':'#/study')}
   if(d.tab!==undefined){csMode=+d.tab;csQ='';showCourses(route);scrollTo(0,0)}
   if(d.course!==undefined){csRun=null;go(key+'/'+d.course)}
  }
  paint();return
 }
 const [book,title,cat,...lessons]=wmCourses[i],st=state(i)
 function render(){
  const p=st.page,l=lessons[p]
  root.innerHTML='<div class="wnTools"><button data-cs="back">← '+(quiz?'Quiz':'Courses')+'</button><button data-cs="save">'+(st.saved?'Saved ✓':'Save')+'</button></div><h1>'+title+'</h1><div class="csNote">'+cat+' · Sample '+(quiz?'quiz':'course')+'</div><div class="csBody"></div>'
  const body=root.querySelector('.csBody')
  if(quiz){
   if(csRun?.id!==i)csRun={id:i,q:0,answers:[]}
   const {q,answers}=csRun
   if(q===2){body.innerHTML='<h2>Score · '+answers.filter((v,n)=>v===lessons[n][5]).length+' / 2</h2><button class="csMain" data-cs="retry">Try again</button><button class="csLink" data-nav="study/'+i+'">Review lessons →</button>';return}
   const item=lessons[q],picked=answers[q]
   body.innerHTML='<small>Question '+(q+1)+' of 2</small><h2>'+item[3]+'</h2>'+item[4].map((v,n)=>'<button class="csAnswer" data-answer="'+n+'" '+(picked!==undefined?'disabled':'')+'>'+v+(picked!==undefined&&item[5]===n?' ✓':picked===n?' ✗':'')+'</button>').join('')+(picked===undefined?'':'<p>'+(picked===item[5]?'সঠিক উত্তর।':'সঠিক উত্তর — '+item[4][item[5]])+'</p><button data-cs="next" class="csMain">'+(q?'See score':'Next question →')+'</button>')
   return
  }
  body.innerHTML='<div class="cmTags">'+tabs(lessons.map((_,n)=>'Lesson '+(n+1)+(st.done.includes(n)?' ✓':'')),p,'lesson')+'</div><h2>'+l[0]+'</h2><p>'+l[1]+'</p><div class="csTask"><small>Practice</small><p>'+l[2]+'</p></div><button class="csMain" data-cs="complete">'+(st.done.includes(1-p)?'Finish & take quiz':'Complete & continue →')+'</button>' +(wmBooks?.[book] && wmData.community ? '<button class="csLink" data-nav="library/'+book+'">Library · '+wmBooks[book][0]+' →</button>' : '')
 }
 function track(){st.started=true;st.time=Date.now();save()}
 if(!quiz)track()
 root.onclick=e=>{
  const d=e.target.closest('button')?.dataset;if(!d||d.nav!==undefined)return
  if(d.cs==='back'){if(csVisits.has(entry.key))history.back();else navigate('#/'+key);return}
  if(d.cs==='save')st.saved=!st.saved
  if(d.lesson!==undefined){st.page=+d.lesson;track()}
  if(d.cs==='complete'){
   if(!st.done.includes(st.page))st.done.push(st.page)
   if(st.done.length===2){save();csRun=null;navigate('#/quiz/'+i);return}
   st.page=1-st.page;track()
  }
  if(d.answer!==undefined)csRun.answers[csRun.q]=+d.answer
  if(d.cs==='next'&&++csRun.q===2){
    const score=csRun.answers.filter((v,n)=>v===lessons[n][5]).length
    st.score=Math.max(st.score||0,score)
    const {quiz,lessons:ids}=courses[i]
    ;(st.attempts??=[]).push({id:crypto.randomUUID(),quiz,score,time:Date.now(),
      answers:Object.fromEntries(ids.map((lesson,n)=>[lesson,csRun.answers[n]]))})
   }
  if(d.cs==='retry')csRun=null
  save();render();if(d.cs!=='save'&&d.answer===undefined)scrollTo(0,0)
 }
 render()
}

function unavailable(route){
  page('Content unavailable','<button class="light" data-nav="'+route+'">Back</button>')
}
async function drawRoute() {
  shell.explorer.clear()
  const {route,id:alias}=parseHash()
  document.getElementById("modalRoot").innerHTML = "";
  closeDrawer();
  document.title='WorldMirror';
  updateActiveTab(route==='write'?'book':route==='quiz'?'study':route);
  const needs = {'world-news':['news'],community:['community'],library:['library','community'],study:['courses'],quiz:['courses']}
  const missing = Object.hasOwn(needs,route) && needs[route].find(key=>!wmData[key])
  if(missing){
    page('Could not load','<p>'+missing+'.json is unavailable.</p><button class="light" data-retry>Retry</button>')
    const retry=appRoot.querySelector('[data-retry]')
    retry.onclick=async()=>{
      retry.disabled=true
      try{
        wmData[missing]=await readData(missing)
      }catch(error){
        console.error(error)
        retry.disabled=false
        return
      }
      // A late response must not replace the page the user navigated to.
      if(retry.isConnected)await renderRoute()
    }
    return
  }
  const id=resolveLink(route,alias,wmData)
  if(id===null)return unavailable(route)
  if(route==='atlas'){updateActiveTab('home');return showAtlas(id)}
  if(route==='library')return wmLibrary(id)
  if(route==='study'||route==='quiz')return showCourses(route,id)
  if(route==='community')return community(id)
  if(route==='world-news')return worldNews(id)
  if(route==='book')return book()
  if(route==='account')return account()
  if(route==='district')return district()
  if(route==='write')return write(id)
  if(route==='admin'&&cloud()&&!admin)return page('Admin panel','<p>Admin access required.</p><button class="light" data-nav="account">Account</button>')
  if (route === "home") return renderHome();
  if (route === "invalid-region") return page('Invalid region link','<button class="light" data-nav="">Home</button>')
  if (route === "region") return renderRegionPage(id);
  if (route === "admin") return renderAdmin();
  if (route === "search") return renderSearchPage();
}

// ---------------------------------------------------------------------------
// ড্রয়ার মেনু + বটম ট্যাব বার
// ---------------------------------------------------------------------------
function closeDrawer(){shell.setDrawer(false)}
function updateActiveTab(route){shell.setRoute(route==='region'?'home':route)}

// বাংলা সংখ্যা
function bn(n) {return String(n)}

// একটা রিজিয়নের সরাসরি সাব-রিজিয়ন সংখ্যা (সিংক্রোনাস — ডেমো ডেটা মেমরিতেই আছে;
// Firebase মোডে এই সাবটাইটেল স্কিপ হয়ে যাবে, আলাদা করে ফেচ করার দরকার নেই)
function west(r){while(r?.parent)r=demoRegions[r.parent];return !!r?.id.startsWith('wb-')}
function childOf(r){return r.id==='wb-district-kolkata'?'borough':r.level==='district'&&west(r)?'subdivision':CHILD_LEVEL[r.level]}
function childCountLabel(region) {
  const childLevel = childOf(region);
  if (childLevel) {
    const count = Object.values(demoRegions).filter(r => r.parent === region.id).length;
    return count ? `${bn(count)} ${LEVEL_LABEL[childLevel].toLowerCase()}${count===1?'':'s'}` : "";
  }
  if (!childLevel) {
    const count = region.contacts?.length||0;
    return count ? `${bn(count)} local contacts` : "";
  }
  return "";
}

function monogram(name, colorVar) {
  const ch = E((name || "?").trim().charAt(0) || "?");
  return `<span class="mono" style="background:${colorVar}">${ch}</span>`;
}

// ---------------------------------------------------------------------------
// ৭) হোমপেইজ
// ---------------------------------------------------------------------------
const $=s=>document.querySelector(s), E=escapeHtml, all=()=>Object.values(demoRegions), region=id=>Object.hasOwn(demoRegions,id)?demoRegions[id]:null, districtList=()=>all().filter(r=>r.level==='district').sort((a,b)=>a.name_bn.localeCompare(b.name_bn,'bn'))
const paths=['M3 10 12 3l9 7v11h-6v-8H9v8H3Z','M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M5 3h14v18H5a2 2 0 0 1 0-4h14M8 3v14m3-9h5','M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0','M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0']
paths.push(
 'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20ZM9 9a3 3 0 1 1 4.7 2.5Q12 12.5 12 14m0 3h.01',
 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1',
 'M3 4h15v15a2 2 0 0 0 4 0V8h-4M3 4v15q0 2 2 2h15M6 8h4v4H6zM13 8h2m-2 4h2m-9 4h9'
)
function icon(i){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'}
const art={
30:'M10 42h60M18 42V22h44v20M16 22h48L40 11ZM36 42V29h8v13M24 29v7m6-7v7m20-7v7m6-7v7M40 11V5l9 2-9 2',
20:'M5 40 24 16l13 16 12-21 24 29ZM16 26l8-10 8 10-8-4ZM40 26l9-15 10 15-10-5ZM16 45h48',
50:'M9 42h62M17 42V25h46v17M17 25l10-9h26l10 9M23 16h34L40 8ZM25 42V31h6v11m6 0V31h6v11m6 0V31h6v11',
40:'M14 42V22h52v20M9 42h62M14 22q8-20 16 0 10-30 20 0 8-20 16 0M20 42V31q4-8 8 0v11m8 0V31q4-8 8 0v11m8 0V31q4-8 8 0v11',
10:'M9 34q31 6 62-2l-14 9H24ZM38 35V6L17 30h21m4-19 18 18H42ZM10 45h22m9 0h23',
45:'M8 42h64M15 42V24h50v18M12 24h56M20 24V14h40v10M30 14Q40 0 50 14M22 29v13m7-13v13m7-13v13m8-13v13m7-13v13m7-13v13',
55:'M9 41h62M14 41V20h52v21M12 20h56M20 20V10h7v10m26 0V10h7v10M33 20Q40 0 47 20M20 28v8m7-8v8m26-8v8m7-8v8M35 41V30q5-9 10 0v11',
60:'M8 41Q30 14 70 37M10 31Q41 9 72 32M18 44Q37 23 66 41M29 45q16-10 27-1M49 21V10m-9 2q8-11 18 0Z'}
function drawing(d,i){return `<svg viewBox="0 0 80 52"><circle cx="40" cy="26" r="25" fill="${['#ddefe4','#faebd4','#dfeff4','#f6e4da'][i%4]}"/><path stroke="${['#216859','#986527','#37667c','#995a3c'][i%4]}" fill="none" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" d="${art[d.id.startsWith('wb-')?[45,55,40,50,20][i]:d.id.slice(4)]||art[10]}"/></svg>`}
const searchBar=`<div class="find">${icon(1)}<input id="q" type="search" placeholder="Search places" aria-label="Search"></div><div id="hits"></div>`
const norm=s=>String(s??"").normalize('NFC').toLowerCase().replace(/[\s্]/g,'')
function worldSearch(btn){
 const wrap=document.createElement('div')
 wrap.className='worldHead'
 btn.before(wrap)
 wrap.append(btn)
 wrap.insertAdjacentHTML('beforeend',searchBar+'<button type="button" class="searchToggle" aria-label="Search" title="Search" aria-expanded="false" aria-controls="q hits">'+icon(1)+'</button>')
 const input=wrap.querySelector('input'),field=input.parentElement,hits=wrap.querySelector('#hits'),toggle=wrap.querySelector('.searchToggle')
 hits.className='searchResults'
 hits.setAttribute('aria-live','polite')
 wrap.after(hits)
 field.hidden=true
 finder(input,hits)
 function expand(open,focus=true){
  field.hidden=!open;btn.hidden=open
  toggle.setAttribute('aria-expanded',String(open))
  toggle.title=open?'Close search':'Search'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.innerHTML=open?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>':icon(1)
  if(!open){input.value='';hits.replaceChildren();savePosition()}
  if(focus)(open?input:toggle).focus()
 }
 input.restoreSearch=()=>expand(true,false)
 toggle.onclick=()=>expand(field.hidden)
 wrap.onkeydown=e=>{if(e.key==='Escape'&&!field.hidden){e.preventDefault();expand(false)}}
}
function finder(input=$('#q'),hits=$('#hits')){
 input.oninput=()=>{let q=norm(input.value),out=[]
 if(q)for(let r of all()){
 let match=r.level==='district'&&r.spots?.find(s=>norm(s.name).includes(q))
 if(match||norm(r.name_bn+' '+r.name_en).includes(q))out.push([r,match])}
 const worldHits=q?[...atlas].filter(([k,a])=>k!=='world'&&(norm(a.native).includes(q)||norm(a.label).includes(q)||norm(a.en).includes(q))).sort((a,b)=>Number(b[1].type==='country')-Number(a[1].type==='country')).slice(0,10).map(([k,a])=>`<button class="row" data-nav="${atlasUrl(k)}">${icon(4)}<span><b>${E(a.label)}</b><small>${E(atlas.get(a.parent).label)}</small></span>›</button>`).join(''):''
 hits.innerHTML=worldHits+out.slice(0,50).map(([r,m])=>`<button class="row" data-nav="region/${r.id}">${icon(4)}<span><b>${E(m?m.name:regionName(r))}</b><small>${E(m?regionName(r):LEVEL_LABEL[r.level])} · ${E(regionName(region(r.parent))||(west(r)?atlas.get('inwb').label:placeLang==='bn'?'পূর্ববঙ্গ':'East Bengal'))}</small></span>›</button>`).join('')||(q?'<p>No results found</p>':'')
 }}
// Orthographic projection: sample longitude, latitude and sunlight on a unit sphere.
// Textures from https://threejs.org/examples/textures/planets/
const [zones,units]=wmData.countries.atlas;
const atlas=new Map([['world',{label:'পৃথিবী',kids:[],type:'root'}]])
function attach(key,parent,label,en,type){
 atlas.set(key,{label,en,type,parent,kids:[]});atlas.get(parent).kids.push(key)
}
function addUnit(key,parent,type){
 const [name,en,sub]=units[key];attach(key,parent,name,en,type)
 for(let child of sub)addUnit(child,key,'unit')
}
for(const [key,[name,en,x,y,groups]] of Object.entries(zones)){
 attach(key,'world',name,en,'continent')
 for(const [id,[bnName,enName,codes]] of Object.entries(groups)){
 attach(id,key,bnName,enName,'zone')
 for(const code of codes)addUnit(code,id,'country')
 }
}
const geoCodes={world:'001',Asia:'142',Europe:'150',Africa:'002',NorthAmerica:'003',SouthAmerica:'005',Antarctica:'AQ',Oceania:'009',SouthAsia:'034',SoutheastAsia:'035',EastAsia:'030',CentralAsia:'143',WestAsia:'145',NorthAfrica:'015',EastAfrica:'014',CentralAfrica:'017',SouthernAfrica:'018',WestAfrica:'011',NorthernEurope:'154',EasternEurope:'151',WesternEurope:'155',SouthernEurope:'039',NorthernAmerica:'021',CentralAmerica:'013',Caribbean:'029',AustraliaandNewZealand:'053',Melanesia:'054',Micronesia:'057',Polynesia:'061'}
const countryList=[...atlas].filter(([k,a])=>a.type==='country').sort((a,b)=>a[1].en.localeCompare(b[1].en,'en'))
const languages=new Map(countryList.map(([k,a])=>{
 a.native=a.label
 const lang=new Intl.Locale('und-'+k).maximize().language
 return [k,lang==='und'?'en':lang]
}))
const languageNames=new Intl.DisplayNames('en',{type:'language'})
for(const a of atlas.values())a.native=a.label
let selectedCountry='BD',placeLang='bn'
const regionName=r=>placeLang==='bn'?r?.name_bn:(r?.name_en||r?.name_bn)
function applyCountry(code){
 selectedCountry=languages.has(code)?code:'BD'
 placeLang=languages.get(selectedCountry)
 const names=new Intl.DisplayNames(placeLang+'-'+selectedCountry,{type:'region',fallback:'none'})
 for(const [key,a] of atlas){
  const id=a.type==='country'?key:geoCodes[key]
  const fallback=a.en||(key==='world'?'Earth':a.native)
  a.label=placeLang==='bn'?a.native:placeLang==='en'?fallback:(id&&names.of(id))||fallback
 }
 document.documentElement.dataset.places=placeLang
 shell.setCountry(selectedCountry,atlas.get(selectedCountry).en)
}
function listCountries(query){
 const q=norm(query)
 const list=countryList.filter(([code,a])=>!q||[code,a.en,a.native,a.label,languageNames.of(languages.get(code))].some(t=>norm(t).includes(q)))
 list.sort(([k],[j])=>Number(j===selectedCountry)-Number(k===selectedCountry))
 return list.map(([code,a])=>({code,name:a.en,language:languageNames.of(languages.get(code))}))
}
function selectCountry(code){
 if(!code)return
 if(code!==selectedCountry){
  applyCountry(code)
  try{vault.setCountry(code)}catch{}
  const {route}=parseHash()
  if(['home','atlas','region','search','district'].includes(route))renderRoute(positions.get(entry.key))
 }
 closeLayer()
}
shell.connect({
 openMenu(){layer(closeDrawer);shell.setDrawer(true)},
 close:()=>closeLayer(),showDialog,countries:listCountries,selectCountry
})
applyCountry('BD')

const atlasUrl=k=>k==='world'?'atlas':'atlas/'+k
function showAtlas(key='world'){
 if(!atlas.has(key))return navigate('#/atlas')
 const a=atlas.get(key),trail=[]
 for(let k=key;k;k=atlas.get(k).parent)trail.unshift({path:atlasUrl(k),label:atlas.get(k).label})
 const notice=!a.kids.length&&a.type!=='continent'&&key!=='BD'&&key!=='inwb'
  ?key==='VA'?'The Vatican is an independent city-state.':'No smaller administrative units are listed for this area.'
  :undefined
 shell.explorer.show(appRoot,{kind:'atlas',trail,title:key==='world'?'Continents':a.label,
  diary:['country','unit'].includes(a.type)?'write/geo-'+key:undefined,notice})
 personalAtlas(key)
 document.title=a.label+' — WorldMirror'
}

let preferences={}
function districtDefaults(id){
 const d=region(id)
 if(!d)return {}
 const w=west(d),p={world:'Asia',Asia:w?'IN':'BD',[d.parent]:d.id}
 if(w){p.IN='inwb';p.inwb=d.id;p['inwb:division']=d.parent}
 else p.BD=d.parent
 return p
}
async function savePlace(parent,key){
 const districtId=region(key)?.level==='district'?key:null
 const next={...preferences,...districtDefaults(districtId),[parent]:key}
 if(cloud()&&me)await fb.setDoc(doc('users',uid()),{places:next,...(districtId?{district:key}:{})},{merge:true})
 else{
  await vault.savePersonal('places',next)
  if(districtId)await vault.savePersonal('district',key)
 }
 preferences=next
 if(districtId)myDistrict=districtId
}
const myLevel=k=>({BD:'Division',IN:'State / Union territories',US:'State',AU:'State / Region',CA:'Province / Region',JP:'Prefecture',PK:'Province / Region',NP:'Province',CN:'Province / Region',DE:'State',BR:'State',inwb:'District'}[k]||'Region')
const myCountries=k=>atlas.get(k).kids.flatMap(g=>atlas.get(g).kids)

const globe=createGlobe({readData,wmData,rememberMap,record,personalWorld,atlas,region,navigate,$,
 personalButton,myCountries,atlasUrl,personalRegion,all,regionName,LEVEL_LABEL,childOf,myLevel,mapViews,currentKey:()=>entry.key})
const placeName=k=>regionName(region(k))||atlas.get(k)?.label||k
function continentIcon(key){
 const index=['Asia','Africa','Europe','NorthAmerica','SouthAmerica','Oceania','Antarctica'].indexOf(key)
 const x=-(index%4)*76, y=index>=4?-78:0
 return `<svg aria-hidden="true" viewBox="0 0 80 76"><svg width="76" height="76" overflow="hidden"><image href="${wmData.media.continents}" x="${x}" y="${y}" width="304" height="152" preserveAspectRatio="none"/></svg></svg>`
}
/* Flag icons from flag-icons
The MIT License (MIT)

Copyright (c) 2013 Panayiotis Lipiridis

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const countryFlags=wmData.countries.countryFlags;
function areaGraphic(card,row,r,i){
 const bg=['#dfefe7','#faebd4','#e1ebf8','#f6e2d8'][i%4],ink=['#186456','#975d22','#456389','#995c43'][i%4]
 if(row.path&&row.b){
  const c=document.createElement('canvas');c.width=c.height=128;c.setAttribute('aria-hidden','true');card.append(c)
  const g=c.getContext('2d'),[x,y,X,Y]=row.b,scale=98/(10000*Math.max(X-x,Y-y,.000001))
  g.fillStyle=bg;g.fillRect(0,0,128,128);g.translate(64,64);g.scale(scale,scale);g.translate(-(180+(x+X)/2)*10000,-(90-(y+Y)/2)*10000)
  g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=1.4/scale;g.lineJoin='round';g.fill(row.path,'evenodd');g.stroke(row.path);return
 }
 const d=r?.level==='village'?'M6 44h44M9 30l12-11 12 11H9Zm3 0v14m18-14v14m-12 0v-9h6v9m17 0V27m0 3c-14 0-7-19 0-19s14 19 0 19Z':r?.level==='union'?'M6 42h44M10 42V26h21v16M7 26l13-11 14 11H7Zm10 16V32h7v10m11-18 5-6 10 10H35m11 0v14m-8-10v4':'M7 44h42M10 40h36M10 21l18-10 18 10H10Zm3 4h30M16 25v15m8-15v15m8-15v15m8-15v15'
 card.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="${bg}"/><path d="${d}" stroke="${ink}" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
const mappedCounts={"BD":8,"AR":24,"UY":19,"ID":33,"MY":16,"CL":16,"BO":9,"PE":26,"-1":12,"CY":5,"IN":36,"CN":32,"IL":6,"PS":2,"LB":6,"ET":11,"SS":10,"SO":13,"KE":8,"MW":28,"TZ":30,"SY":15,"FR":101,"SR":10,"GY":10,"KR":17,"KP":11,"MA":16,"CR":7,"NI":17,"CG":12,"CD":11,"BT":20,"UA":25,"BY":7,"NA":13,"ZA":9,"AE":9,"OM":11,"UZ":14,"KZ":16,"TJ":5,"LT":10,"BR":27,"MN":22,"RU":86,"CZ":14,"DE":16,"EE":15,"LV":119,"NO":21,"SE":21,"FI":18,"VN":63,"KH":24,"LU":3,"BE":11,"GE":12,"MK":84,"AL":12,"AZ":78,"XK":30,"TR":81,"ES":52,"LA":17,"KG":8,"AM":11,"DK":5,"LY":22,"TN":23,"RO":42,"HU":43,"SK":8,"PL":16,"IE":34,"GB":232,"GR":14,"ZM":10,"SL":4,"GN":34,"LR":15,"CF":17,"SD":17,"DJ":6,"ER":6,"AT":9,"IQ":18,"IT":110,"CH":26,"IR":31,"NL":15,"LI":11,"CI":19,"RS":25,"ML":9,"SN":14,"NG":37,"BJ":12,"AO":18,"HR":21,"SI":193,"QA":7,"SA":13,"BW":15,"ZW":10,"PK":8,"BG":28,"TH":77,"SM":9,"HT":10,"DO":32,"TD":22,"KW":6,"SV":14,"GT":22,"TL":13,"BN":4,"DZ":48,"MZ":11,"SZ":4,"BI":17,"RW":5,"MM":14,"AD":7,"AF":34,"ME":21,"BA":18,"UG":112,"CU":16,"HN":18,"EC":24,"CO":34,"PY":18,"PT":20,"MD":40,"TM":5,"JO":12,"NP":14,"LS":10,"CM":10,"GA":9,"NE":8,"BF":45,"TG":5,"GH":10,"GW":9,"US":51,"CA":13,"MX":33,"BZ":6,"PA":12,"VE":26,"PG":20,"EG":27,"YE":21,"MR":13,"GQ":7,"GM":6,"HK":18,"AQ":2,"NZ":23,"NC":3,"AU":12,"MG":22,"PH":118,"LK":25,"BS":30,"TC":6,"TW":21,"JP":47,"PM":2,"IS":9,"GL":6,"PF":5,"TF":4,"SC":26,"KI":2,"MH":2,"TT":16,"GD":7,"VC":6,"BB":11,"LC":11,"DM":10,"UM":8,"MS":3,"AG":8,"KN":14,"VI":3,"AI":15,"JM":14,"BM":11,"SH":3,"MU":16,"KM":3,"ST":2,"CV":22,"MT":68,"AX":11,"SG":5,"CK":11,"FJ":5,"TO":5,"WF":3,"WS":11,"SB":10,"MV":21,"NR":14,"FM":4,"VU":6,"AS":5,"PW":16,"MP":4,"BH":5}
const landStories=wmData.countries.landStories;
function continentFeature(key){
 const {name,title,paras,pics}=landStories[key]
 const root=document.createElement('div')
 root.className='continentExtra'
 root.innerHTML=`<section><h2>Gallery</h2><div class="landPhotos"></div></section>
 <article><small>${E(name)}</small><h2>${E(title)}</h2>${paras.map(p=>'<p>'+E(p)+'</p>').join('')}</article>
 <dialog class="landViewer" aria-label="Photo"><button type="button" aria-label="Close">×</button><img alt=""><div></div></dialog>`
 const viewer=root.querySelector('dialog')
 viewer.querySelector('button').onclick=()=>viewer.close()
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
 for(const [place,caption,author,url,license,link,src] of pics){
  const btn=document.createElement('button')
  btn.type='button'
  btn.innerHTML=`<img alt="" loading="lazy" decoding="async">${E(place)}`
  btn.querySelector('img').src=src
  btn.onclick=()=>{
   const img=viewer.querySelector('img')
   img.src=src;img.alt=caption
   viewer.querySelector('div').innerHTML=`${E(place)} · ${E(caption)}
   <small><a target="_blank" rel="noopener" href="${url}">${E(author)}</a> · <a target="_blank" rel="noopener" href="${link}">${E(license)}</a> · Resized</small>`
   showDialog(viewer)
  }
  root.querySelector('.landPhotos').append(btn)
 }
 return root
}
const civicData=wmData.countries.civicData;
function civicLeaders(host,key){
 host.parentNode.querySelector('.civicPair')?.remove()
 const entry=civicData.countries[key]
 if(!entry)return
 const bar=document.createElement('section')
 bar.className='civicPair'
 bar.setAttribute('aria-label','Head of state and government')
 host.before(bar)
 const modal=document.createElement('dialog')
 modal.className='civicDialog'
 modal.setAttribute('aria-label','Leadership')
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 function detail(id,role){
  const [name,file,photo,credit,license,url]=civicData.people[id]
  modal.innerHTML='<button type="button" aria-label="Close">×</button>'
  modal.firstChild.onclick=()=>modal.close()
  function add(tag,label,href){
   const node=document.createElement(tag)
   if(href){node.href=href;node.target='_blank';node.rel='noopener noreferrer'}
   node.textContent=label;modal.append(node);return node
  }
  if(photo){const image=add('img','');image.alt=name;image.src=photo}
  add('small',role+' · '+atlas.get(key).label)
  add('a',name,'https://www.wikidata.org/wiki/'+id)
  add('small','Data collected on 21 December 2026')
  if(photo){
   add('a','Image source · '+(credit||'Wikimedia Commons'),file.startsWith('https:')?file:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file))
   add(url?'a':'small',license+' · Resized',url)
  }
  showDialog(modal)
 }
 entry.forEach((group,index)=>{
  const side=document.createElement('div')
  side.className='civicSide'
  bar.append(side)
  const label=index?'Head of government':'Head of state'
  for(const id of group.length?group:[null]){
   const row=document.createElement(id?'button':'div')
   row.className='civicPerson'
   if(id){
    row.type='button'
    row.onclick=()=>detail(id,label)
    const [name,file,src]=civicData.people[id]
    if(src){
     const img=document.createElement('img')
     img.src=src;img.alt=''
     if(id==='Q6761049'){
      const clip=document.createElement('span')
      clip.className='leviPhoto';clip.append(img);row.append(clip)
     }else row.append(img)
    }
   }
   const line=document.createElement('span'),role=document.createElement('small'),nameEl=document.createElement('b')
   role.textContent=label
   nameEl.textContent=id?civicData.people[id][0]:key==='HT'?'Vacant':'Congress of State'
   line.append(role,nameEl);row.append(line);side.append(row)
  }
 })
 bar.append(modal)
}

// Country metadata: mledoze/countries (ODbL), Unicode CLDR (bn), World Bank SP.POP.TOTL 2025; Vatican State 2024. Currency specimen sources are linked in each viewer.
const countryFacts=wmData.countries.countryFacts;
const moneyBook=wmData.countries.moneyBook;
function showCountryProfile(host,key){
 host.parentNode.querySelector('.countryProfile')?.remove()
 const info=countryFacts[key]
 if(!info)return
 const [capital,area,population,lang,currencies,phone]=info
 const section=document.createElement('section')
 section.className='countryProfile'
 const format=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:3}).format(n)
 const rows=[
 ['Capital',capital],
 ['Area',format(area)+' km²'],
 ['Population <small>('+(key==='VA'?'2024':'2025')+')</small>',format(population)+' people'],
 ['Main language',lang],
 ['Currency',currencies.map(c=>moneyBook[c][0]+' ('+c+')').join(' · ')],
 ['Calling code',bn(phone)]
 ]
 section.innerHTML=`<h2>Overview ${E(atlas.get(key).label)}</h2><dl>${rows.map(([term,value])=>'<div><dt>'+term+'</dt><dd>'+E(value)+'</dd></div>').join('')}</dl>
 <section><h2>Currency gallery</h2><div class="moneyPhotos"></div></section>
 <dialog class="cashView" aria-label="Currency gallery"><div class="moneyTop"><span></span><button type="button" aria-label="Close">×</button></div>
 <img alt=""><div class="moneyNav"><button type="button" aria-label="Previous image">‹</button><span aria-live="polite"></span><button type="button" aria-label="Next image">›</button></div><div class="moneyCredit"></div></dialog>`
 const grid=section.querySelector('.moneyPhotos'),view=section.querySelector('dialog')
 const [close,prev,next]=view.querySelectorAll('button')
 const photos=currencies.flatMap(code=>moneyBook[code][1].map(pic=>[code,...pic]))
 let current=0
 function openPhoto(i){
  current=(i+photos.length)%photos.length
  const [code,src,link,author,license,licenseURL,description]=photos[current]
  const label=moneyBook[code][0]+' ('+code+')'
  view.querySelector('.moneyTop span').textContent=label
  view.querySelector('.moneyNav span').textContent=bn(current+1)+' / '+bn(photos.length)
  const image=view.querySelector('img')
  image.alt=description||label;image.src=src
  const credit=view.querySelector('.moneyCredit')
  credit.replaceChildren()
  function note(title,url){
   const n=document.createElement(url?'a':'span')
   if(url){n.href=url;n.target='_blank';n.rel='noopener noreferrer'}
   n.textContent=title;credit.append(n)
  }
  if(description){note(description);credit.append(document.createElement('br'))}
  note(author,link)
  if(license){note(' · ');note(license,licenseURL)}
  note(' · Resized')
  if(!view.open)showDialog(view)
 }
 function addCurrency(i){
  const [code,src,,,,,caption]=photos[i]
  const button=document.createElement('button'),image=document.createElement('img')
  button.type='button';image.alt=moneyBook[code][0]+' · '+(caption||'Sample '+bn(i+1))
  image.src=src;image.decoding='async'
  button.append(image)
  if(currencies.length>1){
   const label=document.createElement('small');label.textContent=code;button.append(label)
  }
  button.onclick=()=>openPhoto(i);grid.append(button)
 }
 for(let i=0;i<Math.min(2,photos.length);i++)addCurrency(i)
 if(photos.length>2){
  const more=document.createElement('button')
  more.type='button';more.className='currencyMore';more.textContent='More'
  more.setAttribute('aria-expanded','false')
  grid.previousElementSibling.classList.add('currencyHeading')
  grid.previousElementSibling.append(more)
  more.onclick=()=>{
   const expand=more.getAttribute('aria-expanded')==='false'
   if(expand){for(let i=2;i<photos.length;i++)addCurrency(i)}
   else while(grid.childElementCount>2)grid.lastElementChild.remove()
   more.textContent=expand?'Less':'More'
   more.setAttribute('aria-expanded',String(expand))
  }
 }
 close.onclick=()=>view.close()
 prev.onclick=()=>openPhoto(current-1);next.onclick=()=>openPhoto(current+1)
 view.onkeydown=e=>{if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')prev.click()}
 view.onclick=e=>{if(e.target===view&&e.clientX>=0){const r=view.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)view.close()}}
 host.before(section)
}

function personalButton(host,parent,title,items,go,heading=placeName(parent)){
 if(!host)return
 shell.explorer.clearCards()
 host._fade?.cancel();host._fade=null;host.inert=false
 civicLeaders(host,parent)
 showCountryProfile(host,parent)
 host.parentElement.querySelector('.continentExtra')?.remove()
 if(title==='Country' && landStories[parent] && (!host.closest('.atlas') || location.hash==='#/'+atlasUrl(parent)))host.after(continentFeature(parent))
 host.replaceChildren();host.hidden=false
 const rows=items.map(a=>typeof a==='string'?{key:a,name:placeName(a)}:a)
 const saved=rows.find(r=>r.key===preferences[parent])
 const btn=document.createElement('div'),grid=document.createElement('div')
 btn.className='choose';btn.setAttribute('role','heading');btn.setAttribute('aria-level','2')
 btn.innerHTML='<b>'+E(heading)+'</b>'
 const homeCards=parent==='world'
 const countryCards=title==='Country'
 grid.className=homeCards?'placeGrid continents':countryCards?'placeGrid continents countryCards':'placeGrid locations';grid.id='myPlaceCards'
 host.append(btn,grid)
 worldSearch(btn)
 if(!items.length){grid.remove();return}
 const ordered=homeCards?rows:rows.slice().sort((a,b)=>Number(b===saved)-Number(a===saved)||a.name.localeCompare(b.name,placeLang,{numeric:true}))
 rememberOrder(parent,ordered)
 const places=ordered.map((row,i)=>{
  const k=row.key,meta=atlas.get(k),r=region(k)
  const place={id:k,name:row.name,selected:row===saved,subtitle:meta?.en||r?.name_en||''}
  if(meta?.type==='continent'){
   const count=bn(myCountries(k).length)
   place.subtitle=count+' territories'
   place.draw=target=>{
    target.innerHTML=continentIcon(k).replace(/<\/svg>$/,`<circle cx="66" cy="13" r="13" fill="#0b584a" stroke="#fff" stroke-width="2"/><text x="66" y="18.3" text-anchor="middle" fill="white" font-family="BanglaDigits,Hind,sans-serif" font-weight="700" font-size="16">${count}</text></svg>`)
   }
  }else if(meta?.type==='country'&&countryFlags[k]){
   const count=mappedCounts[k]||0
   const kind=({BD:'Division',JP:'Prefecture',DE:'State',TR:'Province',LK:'District',AF:'Province',IR:'Province'})[k]||'Region'
   place.flag=countryFlags[k];place.count=count?bn(count):'–';place.compact=count>99
   place.subtitle=count?bn(count)+' '+kind.toLowerCase()+(count===1?'':'s'):'No data'
  }else if(r?.level==='division'){
   const ix=all().filter(x=>x.level==='division'&&west(x)===west(r)).findIndex(x=>x.id===k)
   place.draw=target=>{target.innerHTML=drawing(r,ix)}
   place.subtitle=childCountLabel(r)
  }else place.draw=target=>areaGraphic(target,row,r,i)
  return place
 })
 shell.explorer.cards(grid,{places,async choose(k){
  const origin=epochNav,originKey=entry.key
  if(grid.inert)return
  grid.inert=true
  try{
   await savePlace(parent,k)
   if(host.contains(grid)&&host.isConnected&&epochNav===origin&&entry.key===originKey)await go(k)
  }catch{
   if(grid.isConnected){const msg=document.createElement('p');msg.className='warn';msg.textContent='Please try again.';host.append(msg)}
  }finally{grid.inert=false}
 }})
}
function personalRegion(host,r){
 const kids=all().filter(x=>x.parent===r.id).map(x=>x.id)
 personalButton(host,r.id,LEVEL_LABEL[childOf(r)]||'Area',kids,k=>navigate('#/region/'+k),regionName(r))
}
function personalWorld(){
 const cv=$('#planet')
 if(!cv)return
 personalButton($('#myPlace'),'world','Continents',atlas.get('world').kids,k=>{
  if(cv.enterMap)cv.enterMap(k)
  else cv.pendingPlace=k
 })
}
function personalAtlas(k){
 const a=atlas.get(k),h=$('#myPlace'),go=id=>navigate('#/'+atlasUrl(id))
 if(k==='world')personalButton(h,k,'Continents',a.kids,go)
 else if(a.type==='continent'||a.type==='zone')personalButton(h,a.type==='zone'?a.parent:k,'Country',a.type==='zone'?a.kids:myCountries(k),go,a.label)
 else if(k==='BD'||k==='inwb')personalButton(h,k==='BD'?k:'inwb:division','Division',all().filter(r=>r.level==='division'&&west(r)===(k==='inwb')).map(r=>r.id),id=>navigate('#/region/'+id),a.label)
 else personalButton(h,k,myLevel(k),a.kids,go)
}

async function renderHome(){
 shell.explorer.show(appRoot,{kind:'home'})
 personalWorld()
 const cv=$('#planet')
 cv.restorePath=entry.path
 const ready=globe(cv,87,20).catch(()=>{
  if(!cv.isConnected)return
  cv.dispatchEvent(new Event('globeerror'))
  cv.enterMap=k=>navigate('#/'+atlasUrl(k))
  cv.parentElement.onclick=()=>navigate('#/atlas')
 })
 if(cv.restorePath)await ready
}
function renderSearchPage(){appRoot.innerHTML='<main class="wrap"><h2>Search</h2>'+searchBar+'</main>';finder();if(!positions.has(entry.key))$('#q').focus({preventScroll:true})}
let me=null,myDistrict='',notes=[],admin=false,db,storage=true
const mem=new Map()
async function local(k,v){
 if(!db){if(v!==undefined)mem.set(k,v);return mem.get(k)}
 return new Promise((ok,no)=>{let t=db.transaction('data',v===undefined?'readonly':'readwrite'),s=t.objectStore('data'),r=v===undefined?s.get(k):s.put(v,k);t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error)})
}
async function digest(p,s){
 let enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits'])
 return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(s),iterations:600000,hash:'SHA-256'},key,256))).join('-')
}
const uid=()=>me?.uid||'guest', cloud=()=>backend==='firebase', doc=(...p)=>fb.doc(fb.db,...p)
async function loadUser(){
 vault.use(me?(cloud()?'auth':'demo'):'guest',me?.uid)
 applyCountry(vault.country())
 wnFollows=new Set(vault.read('news',[]))
 cm=vault.read('community',{authors:[0,1],topics:[],likes:[],saved:[],comments:{},own:[]})
 wmReading=vault.read('reading',{saved:[],pages:{},last:[]})
 csData=vault.read('courses',{})
 csRun=null
 cmType=cmTab=wmShelfType=wmShelfTab=wnTone=wnTopic=csMode=0
 wnTag=wnCountry=csQ=wmShelfQ=wmShelfFilter=''
 cmFilter=-1
 wnQuickStates.clear();cmProfileTabs.clear();cmViews.clear();wmReaderEntries.clear();csVisits.clear()
 let savedPlaces
 if(cloud()&&me){
 admin=(await me.getIdTokenResult()).claims.admin===true
 let info=await fb.getDoc(doc('users',uid()));savedPlaces=info.data()?.places;myDistrict=info.data()?.district||''
 notes=(await fb.getDocs(fb.collection(fb.db,'users',uid(),'notes'))).docs.map(d=>d.data())
 }else{
   savedPlaces=await vault.personal('places',uid())
   myDistrict=await vault.personal('district',uid())||''
   notes=me?await vault.personal('notes',uid())||[]:[]
 }
 preferences={...districtDefaults(myDistrict),...(savedPlaces||{})}
}
function page(t,body){appRoot.innerHTML=`<main class="wrap"><h2>${t}</h2>${body}</main>`;worldSearch(appRoot.querySelector("main > h2"))}
function district(){
 page('My district',`<form class="panel"><label>Choose your district<select id="dist" required><option value="">Select district</option>${[false,true].map(w=>`<optgroup label="${w?atlas.get('inwb').label:placeLang==='bn'?'পূর্ববঙ্গ':'East Bengal'}">${districtList().filter(r=>west(r)===w).map(r=>`<option value="${r.id}" ${myDistrict===r.id?'selected':''}>${E(regionName(r))}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="solid">Save</button></form>`)
 appRoot.querySelector('form').onsubmit=async e=>{e.preventDefault();let id=$('#dist').value;await savePlace(region(id).parent,id);navigate(west(region(id))?'#/region/'+encodeURIComponent(id):'#/')}
}
function account(signup=false,next='account'){
 let msg=cloud()?'':storage?'Accounts, photos and notes are stored in this browser only. Clearing browser data removes them. Use a separate test password.':'Storage is disabled. Your data will be lost when you close this page.'
 if(me){page('My account',`<section class="panel"><h3>${E(me.displayName||me.email)}</h3><p>${E(me.email)}</p><p>${msg}</p><button class="row" data-nav="district">My district · ${E(regionName(region(myDistrict))||'Select')}</button><button class="row" data-nav="book">Diary · ${bn(notes.length)} notes</button><button id="out" class="light">Sign out</button></section>`);$('#out').onclick=async()=>{if(cloud())await fb.signOut(fb.auth);if(storage&&vault.persistent)return vault.switchTo(null,'');me=null;admin=demoLoggedIn=false;await loadUser();navigate('#/')};return}
 page(signup?'Create account':'Sign in',`<form class="panel">${signup?'<label>Name<input name="nick" required maxlength="60"></label>':''}<label>Email<input type="email" name="email" required autocomplete="email"></label><label>Password<input type="password" name="pass" required minlength="6" placeholder="At least 6 characters"></label><p class="warn" id="error"></p><div class="line"><button class="solid" id="submit">${signup?'Register':'Sign in'}</button><button type="button" id="switch">${signup?'Sign in':'Create an account'}</button></div><p style="margin-top:16px;font-size:14px">${msg}</p></form>`)
 $('#switch').onclick=()=>account(!signup,next)
 appRoot.querySelector('form').onsubmit=async e=>{
 e.preventDefault();let f=new FormData(e.target),email=f.get('email').trim().toLowerCase(),p=f.get('pass'),displayName=f.get('nick')?.trim()
 $('#submit').disabled=true
 try{
 if(cloud()){let a=await (signup?fb.createUserWithEmailAndPassword:fb.signInWithEmailAndPassword)(fb.auth,email,p);me=a.user;if(signup)await fb.updateProfile(me,{displayName})}
 else{let a=await vault.registration(email)
 if(signup){if(a)throw 'This email is already registered.';let u=crypto.randomUUID();a={uid:u,email,displayName,hash:await digest(p,u)};await vault.registration(email,a)}
 if(!a||(!signup&&a.hash!==await digest(p,a.uid)))throw 'Incorrect email or password.'
 const user={uid:a.uid,email,displayName:a.displayName}
 if(storage&&vault.persistent)return await vault.switchTo(user,next)
 me=user}
 await loadUser();if(location.hash==='#/'+next)renderRoute();else navigate('#/'+next)
 }catch(err){$('#error').textContent=typeof err==='string'?err:'Check your connection or account details.';$('#submit').disabled=false}}
}
async function saveNote(n,remove=false){
 const list=notes.filter(x=>x.id!==n.id);if(!remove)list.unshift(n)
 if(cloud()){let ref=doc('users',uid(),'notes',n.id);if(remove)await fb.deleteDoc(ref);else await fb.setDoc(ref,n)}
 else await vault.savePersonal('notes',list)
 notes=list
}
function book(){
 if(!me)return account(false,'book')
 page('My travel diary',`<button class="solid" data-nav="write">＋ New note</button>`+ (notes.length?[...notes].sort((a,b)=>b.date.localeCompare(a.date)).map(n=>`<article class="panel"><div class="line"><h3>${E(n.place)}</h3><small>${new Date(n.date+'T00:00').toLocaleDateString('en-US',{dateStyle:'long'})}</small></div>${n.photo?`<img class="photo" alt="Travel photo" src="${E(n.photo)}">`:''}<p>${E(n.body)}</p><div class="line"><button class="light" data-nav="write/${n.id}">Edit</button><button class="warn" data-del="${n.id}">Delete</button></div></article>`).join(''):'<div class="panel">Write your first travel story. You can also add a photo of your area.</div>'))
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this note?')){await saveNote({id:b.dataset.del},true);book()}})
}
function write(id){
 if(!me)return account(false,'write/'+(id||''))
 let n=notes.find(x=>x.id===id),photo=n?.photo||'',r=region(id)||(id?.startsWith('geo-')&&atlas.has(id.slice(4))?{name_bn:atlas.get(id.slice(4)).label}:region(myDistrict)),now=new Date();now.setMinutes(now.getMinutes()-now.getTimezoneOffset())
 page(n?'Edit note':'New note',`<form class="panel"><label>Place or area<input id="place" required maxlength="150" value="${E(n?.place||r?.name_bn||'')}"></label><label>Date<input type="date" id="date" required value="${n?.date||now.toISOString().slice(0,10)}"></label><label>Experience<textarea id="body" rows="5" maxlength="12000" required>${E(n?.body||'').replaceAll('<br>','\n')}</textarea></label><label>Add photo<input id="file" type="file" accept="image/*"></label><img class="photo" id="preview"><button type="button" id="clear">Remove photo</button><p id="error" class="warn"></p><div class="line"><button id="save" class="solid">Save</button><button type="button" data-nav="book">Cancel</button></div></form>`)
 function show(){let img=$('#preview');if(photo)img.src=photo;else img.removeAttribute('src');$('#clear').hidden=!photo}show()
 $('#clear').onclick=()=>{photo='';$('#file').value='';show()}
 $('#file').onchange=async e=>{let f=e.target.files[0];if(!f)return;$('#save').disabled=true
 try{let im=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,1100/Math.max(im.width,im.height));c.width=im.width*scale;c.height=im.height*scale;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();let v=c.toDataURL('image/jpeg',.76);if(v.length>900000)v=c.toDataURL('image/jpeg',.48);if(v.length>900000)throw Error();photo=v;show();$('#error').textContent=''}catch{$('#error').textContent='Choose a smaller image.'}finally{$('#save').disabled=false}}
 appRoot.querySelector('form').onsubmit=async e=>{e.preventDefault();$('#save').disabled=true;try{if(cloud()&&photo.startsWith('data:')){
   $('#error').textContent='Photo upload is unavailable. Remove the photo to save without it.'
   $('#save').disabled=false
   return
  }
  await saveNote({id:n?.id||crypto.randomUUID(),place:$('#place').value,date:$('#date').value,body:$('#body').value,photo});navigate('#/book')}catch{$('#error').textContent='Could not save. Check storage or connection.';$('#save').disabled=false}}
}

async function renderRegionPage(id) {
  const serial=epochNav
  const show=view=>shell.explorer.show(appRoot,view)
  show({kind:'status',title:'Loading...',text:'Loading information...',error:false})
  let region,ancestors
  try {
    region=await Api.getRegion(id)
    if(region)ancestors=await Api.getAncestors(region)
  }catch(error){
    if(serial!==epochNav)return
    console.error(error)
    return show({kind:'status',title:'Loading...',text:'Could not load information.',error:true})
  }
  if(serial!==epochNav)return
  if(!region)return show({kind:'status',title:'Area not found',text:'No information found for this area.',error:true})
  const title=regionName(region)
  document.title=title+' — WorldMirror'
  const keys=['world','Asia','SouthAsia',...(west(region)?['IN','inwb']:['BD'])]
  const trail=[{path:'',label:'WorldMirror'},
    ...keys.map(k=>({path:atlasUrl(k),label:atlas.get(k).label})),
    ...ancestors.map(a=>({path:'region/'+a.id,label:regionName(a)}))]
  const {level,blog,gallery,spots,features}=region
  show({kind:'region',title,trail,level,tag:LEVEL_LABEL[level]||'',id:region.id,blog,gallery,spots,features})
  const main=$('#mainContent')
  personalRegion(main.querySelector('#myPlace'),region)
  const peopleSection=main.querySelector('#localContacts')
  const peopleGrid=peopleSection.querySelector('#peopleGrid')
  peopleGrid.innerHTML = `<p class="loading" style="padding:10px 0;">Loading...</p>`;
  try {
    const people = await Api.getPeople(region.id);
    if(serial!==epochNav)return
    peopleGrid.innerHTML = "";
    if(!people.length)peopleSection.hidden=true;
    if(!people.length&&!region.blog&&!region.gallery?.length&&!region.spots?.length&&!region.features?.length&&!main.querySelector('#myPlace .placeCard'))main.appendChild(el('<p class="empty-note">No local information yet.</p>'));
    if(people.length)renderPeopleExpandable(peopleGrid, peopleSection, people);
  } catch (e) {
    console.error(e);
    peopleGrid.innerHTML = `<p class="empty-note">Could not load information.</p>`;
  }
}

function renderPeopleExpandable(grid, section, people) {
  const PAGE = 8;
  let shown = 0;
  function renderNext() {
    people.slice(shown, shown + PAGE).forEach(p => {
      const card = el(`<div class="person-card"><div class="name">${E(p.name || "Unnamed")}</div>${p.role ? `<div class="role">${E(p.role)}</div>` : ""}</div>`);
      card.addEventListener("click", () => openPersonModal(p));
      grid.appendChild(card);
    });
    shown += Math.min(PAGE, people.length - shown);
    const existingBtn = section.querySelector(".show-more-btn");
    if (existingBtn) existingBtn.remove();
    if (shown < people.length) {
      const btn = el(`<button class="show-more-btn">Show more (${people.length - shown})</button>`);
      btn.addEventListener("click", renderNext);
      section.appendChild(btn);
    }
  }
  renderNext();
}

function openPersonModal(p) {
  const root = document.getElementById("modalRoot");
  const backdrop = el(`
    <div class="modal-backdrop">
      <div class="modal-sheet">
        <h3>${p.name || ""}</h3>
        ${p.role ? `<div class="modal-row"><span class="label">Role / Title</span>${E(p.role)}</div>` : ""}
        ${p.phone ? `<div class="modal-row"><span class="label">Phone</span>${E(p.phone)}</div>` : ""}
        ${p.address ? `<div class="modal-row"><span class="label">Address</span>${E(p.address)}</div>` : ""}
        ${p.details ? `<div class="modal-row"><span class="label">Details</span>${escapeHtml(p.details)}</div>` : ""}
        <button class="modal-close">Close</button>
      </div>
    </div>
  `);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeLayer(); });
  backdrop.querySelector(".modal-close").addEventListener("click", () => closeLayer());
  root.innerHTML = "";
  root.appendChild(backdrop);layer(()=>root.replaceChildren());
}

// ---------------------------------------------------------------------------
// ৯) অ্যাডমিন প্যানেল
// ---------------------------------------------------------------------------
let currentRegion = null;
let editingPersonId = null;

async function renderAdmin() {
  appRoot.innerHTML = `
    <header class="strata-header" data-level="admin">
      <div class="container" style="padding:0;">
        <div class="header-top">
          <h1 class="region-title" style="font-size:22px;">Admin panel</h1>
          <button id="logoutBtn" class="admin-btn ghost" hidden>Sign out</button>
        </div>
      </div>
    </header>
    <main class="container" id="adminRoot"></main>
  `;
  worldSearch(appRoot.querySelector(".header-top"))
  const root = document.getElementById("adminRoot");

  if (!isLoggedIn()) {
    root.innerHTML = `
      <section>
        <h2 class="section-title"><span class="bar"></span>Admin sign in</h2>
        ${!cloud() ? `<div class="empty-note" style="margin-bottom:14px;">Demo mode — Use the details below to test edits locally. Changes stay in this browser.</div>` : ""}
        <form id="loginForm" class="admin-form" style="max-width:360px;">
          <label>Email<input type="email" id="loginEmail" required placeholder="admin@example.com" value="${!cloud() ? DEMO_ADMIN.email : ""}"></label>
          <label>Password<input type="password" id="loginPassword" required value="${!cloud() ? DEMO_ADMIN.password : ""}"></label>
          <button type="submit" class="admin-btn primary">Sign in</button>
          <p id="loginError" class="error-state" style="display:none; padding:10px 0;"></p>
        </form>
      </section>
    `;
    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const ok = await doLogin(email, password);
      if (ok) renderAdmin();
      else {
        const err = document.getElementById("loginError");
        err.textContent = "Sign-in failed. Check your email and password.";
        err.style.display = "block";
      }
    });
    return;
  }

  document.getElementById("logoutBtn").hidden = false;
  document.getElementById("logoutBtn").addEventListener("click", doLogout);

  root.innerHTML = `
    <section>
      <h2 class="section-title"><span class="bar"></span>Select a region</h2>
      <div class="cascade" id="cascade">
        <select id="selDivision"><option value="">Select division</option></select>
        <select id="selDistrict" disabled><option value="">Select district</option></select>
        <select id="selUpazila" disabled><option value="">Upazila / Subdivision / Borough</option></select>
        <select id="selUnion" disabled><option value="">Union / Municipality / Block / Ward</option></select>
        <select id="selVillage" disabled><option value="">Village / Village council</option></select><select id="selWestVillage" disabled><option value="">Village</option></select>
      </div>
      <div class="admin-panel" id="editPanel" hidden></div>
    </section>
  `;

  const selectChain = [
    { select: document.getElementById("selDivision"), level: "division" },
    { select: document.getElementById("selDistrict"), level: "district" },
    { select: document.getElementById("selUpazila"), level: "upazila" },
    { select: document.getElementById("selUnion"), level: "union" },
    { select: document.getElementById("selVillage"), level: "village" },{select:document.getElementById("selWestVillage"),level:"village"},
  ];

  async function populateSelect(select, parentId) {
    select.innerHTML = `<option value="">Select</option>`;
    const children = await Api.getChildren(parentId);
    children.forEach(c => select.appendChild(el(`<option value="${c.id}">${E(regionName(c))}</option>`)));
  }

  selectChain.forEach((entry, idx) => {
    entry.select.addEventListener("change", async () => {
      const value = entry.select.value;
      for (let i = idx + 1; i < selectChain.length; i++) {
        selectChain[i].select.innerHTML = `<option value="">Select</option>`;
        selectChain[i].select.disabled = true;
      }
      if (!value) { document.getElementById("editPanel").hidden = true; return; }
      const nextEntry = childOf(region(value))?selectChain[idx + 1]:null;
      if (nextEntry) { nextEntry.select.disabled = false; await populateSelect(nextEntry.select, value); }
      loadEditPanel(value, selectChain, idx);
    });
  });

  await populateSelect(selectChain[0].select, null);
}

async function loadEditPanel(regionId, selectChain, idx) {
  currentRegion = await Api.getRegion(regionId);
  if (!currentRegion) return;
  const panel = document.getElementById("editPanel");
  panel.hidden = false;
  const childLevel = childOf(currentRegion);

  panel.innerHTML = `
    <h3 class="section-title"><span class="bar"></span>${LEVEL_LABEL[currentRegion.level]}: ${E(regionName(currentRegion))}</h3>

    ${childLevel ? `
    <div class="admin-card">
      <h4>New ${LEVEL_LABEL[childLevel]} Add</h4>
      <form id="addChildForm" class="admin-form-inline">
        <input type="text" id="newRegionBn" placeholder="Name (Bangla)" required>
        <input type="text" id="newRegionEn" placeholder="Name (English, Optional)">
        <button type="submit" class="admin-btn primary">Add</button>
      </form>
    </div>` : ""}

    <div class="admin-card">
      <h4>Description (Blog)</h4>
      <textarea id="blogInput" rows="6" placeholder="Describe this area...">${currentRegion.blog || ""}</textarea>
      <button class="admin-btn primary" id="saveBlogBtn">Save</button>
    </div>

    <div class="admin-card">
      <h4>Photo gallery (Image URL)</h4>
      <div id="galleryEditList" class="edit-list"></div>
      <div class="admin-form-inline">
        <input type="text" id="newGalleryUrl" placeholder="Image URL">
        <button class="admin-btn" id="addGalleryBtn" type="button">Add</button>
      </div>
    </div>

    <div class="admin-card">
      <h4>Attractions</h4>
      <div id="spotsEditList" class="edit-list"></div>
      <div class="admin-form-inline">
        <input type="text" id="newSpotName" placeholder="Place name">
        <input type="text" id="newSpotDesc" placeholder="Short description">
        <button class="admin-btn" id="addSpotBtn" type="button">Add</button>
      </div>
    </div>

    <div class="admin-card">
      <h4>Features</h4>
      <div id="featuresEditList" class="edit-list"></div>
      <div class="admin-form-inline">
        <input type="text" id="newFeature" placeholder="Enter a feature">
        <button class="admin-btn" id="addFeatureBtn" type="button">Add</button>
      </div>
    </div>

    <div class="admin-card">
      <h4>Local contacts</h4>
      <div id="peopleEditList" class="edit-list"></div>
      <form id="addPersonForm" class="admin-form">
        <input type="text" id="newPersonName" placeholder="Name" required>
        <input type="text" id="newPersonRole" placeholder="Role / Title">
        <input type="text" id="newPersonPhone" placeholder="Phone">
        <input type="text" id="newPersonAddress" placeholder="Address">
        <textarea id="newPersonDetails" rows="2" placeholder="Details (Optional)"></textarea>
        <button type="submit" class="admin-btn primary">Add contact</button>
      </form>
    </div>

    <div class="admin-card danger">
      <h4>Delete this region</h4>
      <p style="font-size:13px; color:#8a8f87;">This permanently deletes the region. Delete its subregions separately first.</p>
      <button class="admin-btn danger" id="deleteRegionBtn">Delete</button>
    </div>
  `;

  if (childLevel) {
    document.getElementById("addChildForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const bn = document.getElementById("newRegionBn").value.trim();
      const en = document.getElementById("newRegionEn").value.trim();
      if (!bn) return;
      await Api.createRegion({ parent: currentRegion.id, level: childLevel, name_en: en, name_bn: bn });
      const nextEntry = selectChain[idx + 1];
      if (nextEntry) {
        nextEntry.select.innerHTML = `<option value="">Select</option>`;
        const children = await Api.getChildren(currentRegion.id);
        children.forEach(c => nextEntry.select.appendChild(el(`<option value="${c.id}">${E(regionName(c))}</option>`)));
        nextEntry.select.disabled = false;
      }
      alert(`"${bn}" Added.`);
      e.target.reset();
    });
  }

  document.getElementById("saveBlogBtn").addEventListener("click", async () => {
    const value = document.getElementById("blogInput").value;
    await Api.updateRegionContent(currentRegion.id, { blog: value });
    currentRegion.blog = value;
    const btn = document.getElementById("saveBlogBtn");
    const original = btn.textContent;
    btn.textContent = "Saved ✓";
    setTimeout(() => btn.textContent = original, 1500);
  });

  renderGallery();
  renderSpots();
  renderFeatures();
  await loadPeople();

  document.getElementById("addGalleryBtn").addEventListener("click", async () => {
    const input = document.getElementById("newGalleryUrl");
    const url = input.value.trim();
    if(!/^https?:\/\//i.test(url)){alert('Enter the full image URL');return}
    currentRegion.gallery = [...(currentRegion.gallery || []), url];
    await Api.updateRegionContent(currentRegion.id, { gallery: currentRegion.gallery });
    renderGallery();
    input.value = "";
  });

  document.getElementById("addSpotBtn").addEventListener("click", async () => {
    const nameInput = document.getElementById("newSpotName");
    const descInput = document.getElementById("newSpotDesc");
    const name = nameInput.value.trim();
    if (!name) return;
    currentRegion.spots = [...(currentRegion.spots || []), { name, description: descInput.value.trim() }];
    await Api.updateRegionContent(currentRegion.id, { spots: currentRegion.spots });
    renderSpots();
    nameInput.value = ""; descInput.value = "";
  });

  document.getElementById("addFeatureBtn").addEventListener("click", async () => {
    const input = document.getElementById("newFeature");
    const value = input.value.trim();
    if (!value) return;
    currentRegion.features = [...(currentRegion.features || []), value];
    await Api.updateRegionContent(currentRegion.id, { features: currentRegion.features });
    renderFeatures();
    input.value = "";
  });

  document.getElementById("addPersonForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      name: document.getElementById("newPersonName").value.trim(),
      role: document.getElementById("newPersonRole").value.trim(),
      phone: document.getElementById("newPersonPhone").value.trim(),
      address: document.getElementById("newPersonAddress").value.trim(),
      details: document.getElementById("newPersonDetails").value.trim(),
    };
    if (!data.name) return;
    if (editingPersonId) {
      await Api.updatePerson(editingPersonId, data);
      editingPersonId = null;
      e.target.querySelector("button[type=submit]").textContent = "Add contact";
    } else {
      await Api.addPerson(currentRegion.id, data);
    }
    e.target.reset();
    loadPeople();
  });

  document.getElementById("deleteRegionBtn").addEventListener("click", async () => {
    if (!confirm(`"${E(regionName(currentRegion))}" Delete permanently? This cannot be undone.`)) return;
    await Api.deleteRegion(currentRegion.id);
    alert("Deleted.");
    renderAdmin();
  });
}

function renderGallery() {
  const box = document.getElementById("galleryEditList");
  const list = currentRegion.gallery || [];
  box.innerHTML = list.map((url, i) => `
    <div class="edit-row"><span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${E(url)}</span><button class="remove-btn" data-i="${i}">✕</button></div>
  `).join("");
  box.querySelectorAll(".remove-btn").forEach(btn => btn.addEventListener("click", async () => {
    const newList = [...currentRegion.gallery]; newList.splice(Number(btn.dataset.i), 1);
    currentRegion.gallery = newList;
    await Api.updateRegionContent(currentRegion.id, { gallery: newList });
    renderGallery();
  }));
}

function renderSpots() {
  const box = document.getElementById("spotsEditList");
  const list = currentRegion.spots || [];
  box.innerHTML = list.map((s, i) => `
    <div class="edit-row"><span><strong>${E(s.name)}</strong>${s.description ? " — " + E(s.description) : ""}</span><button class="remove-btn" data-i="${i}">✕</button></div>
  `).join("");
  box.querySelectorAll(".remove-btn").forEach(btn => btn.addEventListener("click", async () => {
    const newList = [...currentRegion.spots]; newList.splice(Number(btn.dataset.i), 1);
    currentRegion.spots = newList;
    await Api.updateRegionContent(currentRegion.id, { spots: newList });
    renderSpots();
  }));
}

function renderFeatures() {
  const box = document.getElementById("featuresEditList");
  const list = currentRegion.features || [];
  box.innerHTML = list.map((f, i) => `
    <div class="edit-row"><span>${E(f)}</span><button class="remove-btn" data-i="${i}">✕</button></div>
  `).join("");
  box.querySelectorAll(".remove-btn").forEach(btn => btn.addEventListener("click", async () => {
    const newList = [...currentRegion.features]; newList.splice(Number(btn.dataset.i), 1);
    currentRegion.features = newList;
    await Api.updateRegionContent(currentRegion.id, { features: newList });
    renderFeatures();
  }));
}

async function loadPeople() {
  const box = document.getElementById("peopleEditList");
  box.innerHTML = `<p class="empty-note">Loading...</p>`;
  const people = await Api.getPeople(currentRegion.id);
  box.innerHTML = people.length ? "" : `<p class="empty-note">No contacts yet.</p>`;
  people.forEach(p => {
    box.appendChild(el(`
      <div class="edit-row">
        <span><strong>${E(p.name)}</strong>${p.role ? " — " + E(p.role) : ""}${p.phone ? " · " + E(p.phone) : ""}</span>
        <span><button class="edit-btn" data-id="${p.id}" title="Edit">✎</button> <button class="remove-btn" data-id="${p.id}" title="Delete">✕</button></span>
      </div>
    `));
  });
  box.querySelectorAll(".remove-btn").forEach(btn => btn.addEventListener("click", async () => {
    if (!confirm("Delete this contact?")) return;
    await Api.deletePerson(btn.dataset.id);
    loadPeople();
  }));
  box.querySelectorAll(".edit-btn").forEach(btn => btn.addEventListener("click", () => {
    const person = people.find(p => p.id === btn.dataset.id);
    if (!person) return;
    editingPersonId = person.id;
    document.getElementById("newPersonName").value = person.name || "";
    document.getElementById("newPersonRole").value = person.role || "";
    document.getElementById("newPersonPhone").value = person.phone || "";
    document.getElementById("newPersonAddress").value = person.address || "";
    document.getElementById("newPersonDetails").value = person.details || "";
    document.getElementById("addPersonForm").querySelector("button[type=submit]").textContent = "Update";
    document.getElementById("addPersonForm").scrollIntoView({ behavior: "smooth", block: "center" });
  }));
}

// ---------------------------------------------------------------------------
// ১০) বুট
// ---------------------------------------------------------------------------
async function boot(){
 try{db=await new Promise((resolve,reject)=>{let r=indexedDB.open('jomindarBook',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}catch{storage=false}
 await initBackend()
 if(IS_CONFIGURED&&!cloud())throw Error('Firebase unavailable')
 if(cloud()){
 await fb.auth.authStateReady();me=fb.auth.currentUser
 for(let d of (await fb.getDocs(fb.collection(fb.db,'edits'))).docs)changes[d.id]=d.data().value
 }else{me=await vault.session();changes=await vault.publicEdits()||{}}
 for(let [id,v] of Object.entries(changes)){if(v)demoRegions[id]=v;else delete demoRegions[id]}
 await loadUser()
 await renderRoute()
}
await boot().catch(e=>{console.error(e);page('Could not load','<p>Check your connection and storage, then reopen.</p>')})

}
