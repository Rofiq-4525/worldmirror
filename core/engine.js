import {createGlobe} from './explorer/globe.js'
import {createStorage} from './storage.js'
import {resolveLink,stableLink,courses,bindCatalog,convert} from './identity.js'

export async function start(wmData,readData,shell){
const vault=createStorage(local)
const remote=wmData.remote
const guest=()=>!!wmData.pilot&&!me
function googleLogin(remember=false){
 return {
  available:async()=>(await remote('googleStatus')).available,
  async start(){
   const {url}=await remote('google')
   try{
    sessionStorage.removeItem('wm-return')
    if(remember)sessionStorage.setItem('wm-return',JSON.stringify({hash:location.hash,time:Date.now()}))
   }catch{}
   return url
  }
 }
}
function invite(){shell.account.invite(googleLogin(true))}
const memberActions=[
 '[data-act="write"]','[data-act="comment"]','[data-act="edit"]','[data-act="topicFollow"]',
 '[data-act="like"]','[data-act="save"]','[data-follow]','#wnFollow','#lbSave',
 '[data-cs="save"]','[data-cs="complete"]','[data-answer]','[data-author="3"]',
 '[data-nav="book"]','[data-nav="district"]','[data-nav="write"]'
].join(',')
function requireMember(event){
 if(!guest()||!(event.target instanceof Element))return
 if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return
 if(!event.target.closest(memberActions))return
 event.preventDefault()
 event.stopImmediatePropagation()
 if(!event.repeat)invite()
}
if(wmData.pilot){
 document.addEventListener('click',requireMember,true)
 document.addEventListener('keydown',requireMember,true)
 window.addEventListener('popstate',()=>document.getElementById('joinMirror')?.close())
}
const channel=remote && typeof BroadcastChannel!=='undefined'?new BroadcastChannel('wm-auth'):null
function reloadAccount(path){
 channel?.postMessage('changed')
 document.documentElement.style.visibility='hidden'
 history.replaceState(null,'','#/'+path)
 location.reload()
}
// A callback or an account refresh can notify another tab for the same user.
// Keep its editor mounted unless the server session actually changed.
if(channel)channel.onmessage=async event=>{
 if(event.data!=='changed')return
 try{
  const {user}=await remote()
  if(user?.uid===me?.uid)return
 }catch{ /* Reload to re-establish the session before showing private content. */ }
 document.documentElement.style.visibility='hidden'
 history.replaceState(null,'','#/')
 location.reload()
}
if(remote)window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})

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
function childrenFor(parent){
 return all().filter(r=>r.parent===parent).sort((a,b)=>a.name_bn.localeCompare(b.name_bn,'bn',{numeric:true}))
}
const Api = {
  async getChildren(parent){return childrenFor(parent)},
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
 areaRows=null
 changes=next;if(value)demoRegions[id]=value;else delete demoRegions[id]
}
const DEMO_ADMIN = { email: "demo@jomin.app", password: "demo1234" };
let demoLoggedIn = false;
let currentUser = null; // firebase মোডে User অবজেক্ট থাকবে

async function doLogin(email, password) {
  if (!cloud()) {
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
// ---------------------------------------------------------------------------
// ৬) রাউটার — #/  #/region/<id>  #/admin
// ---------------------------------------------------------------------------
const appRoot = document.getElementById("app");

function parseHash() {
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);
  if(['book','account','reset','expired','write','district','atlas','quiz','study','world-news','community','library'].includes(parts[0]))return {route:parts[0],id:parts[1]};
  if (parts.length === 0) return { route: "home" };
  if (parts[0] === "super-admin") return {route:"super-admin"};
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
 if(document.getElementById('joinMirror'))return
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
  if(q&&pos?.q)shell.pages.restore(q,pos.q)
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













function worldNews(id){
 document.title='World News — WorldMirror'
 const countries=key=>({key,label:atlas.get(key).label||key,en:atlas.get(key).en,
  native:atlas.get(key).native,flag:countryFlags[key]})
 shell.news.show(appRoot,{
  stories:wmData.news.wmStories,index:id===undefined?undefined:Number(id),
  entryKey:entry.key,selected: selectedCountry,language:placeLang,normalize:norm,
  groups:atlas.get('world').kids.map(key=>({
   name:atlas.get(key).label,countries:myCountries(key).map(countries)
  })),
  showDialog,close:()=>closeLayer(),
  open(i){navigate('#/world-news/'+i);return entry.key},
  back(fromFeed){if(fromFeed)history.back();else navigate('#/world-news')},
  save(values){try{vault.write('news',values);return true}catch{return false}}
 })
}

let activity,communityView,publicFeed
async function loadPublicFeed(){
 const service=wmData.createActivity('',(_op,{action})=>{
  if(action.kind!=='feed')throw Error('Sign in required')
  return remote('publicFeed',{offset:action.offset})
 },()=>{})
 const result=await service.community(wmData.community,null,{})
 result.data.authors=[]
 communityView=result.view
 shell.community.reset(result.data,true)
}
async function prepareActivity(section){
 await activity.ensure(section,async(raw,payload)=>{
  const catalog=wmData.pilot?{...wmData.community,...wmData.library,...wmData.courses}:await bindCatalog(raw)
  if(section==='reading'){
   wmData.library={wmBooks:catalog.wmBooks}
   wmData.community={...wmData.community,cmPeople:catalog.cmPeople}
   shell.library.reset(payload?convert(section,payload,false):{saved:[],pages:{},last:[]})
  }else if(section==='courses'){
   wmData.courses={wmCourses:catalog.wmCourses}
   if(!wmData.pilot)wmData.library={wmBooks:catalog.wmBooks}
   shell.courses.reset(payload?convert(section,payload,false):{})
  }else{
   const images=vault.read('community-images',{})
   const result=await activity.community(catalog,payload,images)
   wmData.community=catalog
   communityView=result.view
   shell.community.reset(result.data,!!wmData.pilot)
  }
 })
}
function storeActivity(section,value){
 if(guest())return
 if(!activity)return vault.write(section,value)
 if(section==='courses'){
  value=Object.fromEntries(Object.entries(value).map(([id,p])=>[id,{...p,attempts:p.attempts?.slice(-25)}]))
 }
 activity.save(section,convert(section,value,true))
}
function community(id){
 document.title='Community — WorldMirror'
 const members=communityView?.service.memberIds
 if(members&&id?.startsWith('member-')){
  const member=members.indexOf(id.slice(7))
  if(member<0)return unavailable('community')
  id='profile-'+member
 }
 if(wmData.pilot&&id?.startsWith('profile-')){
  const index=Number(id.slice(8))
  if(index<3||(index===3&&guest()))return unavailable('community')
 }
 const shown=shell.community.show(appRoot,{
  ...wmData.community,...communityView,id,publicCommunity:wmData.pilot,guest:guest(),entryKey:entry.key,showDialog,
  close:()=>closeLayer(),
  open(alias){
   const member=alias.startsWith('profile-')?Number(alias.slice(8)):-1
   navigate('#/community/'+(members&&member>=4?'member-'+members[member]:alias))
   return entry.key
  },
  feed:()=>navigate('#/community'),
  save(value,patch){
   if(guest())throw Error('Sign in required')
   if(!activity)return vault.write('community',value)
   if(patch.profile){
    const {photo,cover}=patch.profile
    vault.write('community-images',{photo,cover})
   }else if(!patch.comments&&!patch.own)activity.save('community',activity.preferences(value))
  }
 })
 if(!shown)return unavailable('community')
}

function wmLibrary(id){
 shell.library.show(appRoot,{
  samples:!!wmData.pilot,books:wmData.library.wmBooks,people:wmData.community.cmPeople,
  index:id===undefined?undefined:Number(id),entryKey:entry.key,normalize:norm,
  open(index){navigate('#/library/'+index);return entry.key},
  author:index=>navigate('#/community/profile-'+index),
  shelf:()=>navigate('#/library'),
  save:value=>storeActivity('reading',value)
 })
}

function showCourses(route,id){
 shell.courses.show(appRoot,{
  quiz:route==='quiz',index:id===undefined?undefined:Number(id),entryKey:entry.key,
  rows:wmData.courses.wmCourses,registry:courses,normalize:norm,
  titles:wmData.library?.wmBooks.map(book=>book?.[0]),
  open(path){navigate('#/'+path);return entry.key},
  save:value=>storeActivity('courses',value)
 })
}

function unavailable(route){
  page('Content unavailable',{path:route,label:'Back'})
}
async function drawRoute() {
  shell.account.clear()
  shell.notebook.clear()
  shell.courses.clear()
  shell.library.clear()
  shell.community.clear()
  shell.news.clear()
  shell.pages.clear()
  shell.details.clear()
  shell.explorer.clear()
  const {route,id:alias}=parseHash()

  closeDrawer();
  document.title='WorldMirror';
  updateActiveTab(route==='write'?'book':route==='quiz'?'study':route);
  const needs = {'world-news':['news'],community:['community'],library:['library','community'],
    study:wmData.pilot?['courses']:['courses','library'],quiz:['courses']}
  const pending=Object.hasOwn(needs,route)?needs[route].filter(key=>!wmData[key]):[]
  if(pending.length){
    const serial=epochNav
    const errors=await Promise.all(pending.map(async key=>{
      try{
        const data=await readData(key)
        wmData[key]??=data
      }catch(error){console.error(error);return key}
    }))
    if(serial!==epochNav)return
    const missing=errors.find(Boolean)
    if(missing){
      page('Could not load',{message:missing+'.json is unavailable.',retry:async retry=>{
        retry.disabled=true
        await renderRoute()
      }})
      return
    }
  }
  if(activity&&['community','library','study','quiz'].includes(route)){
    const serial=epochNav
    try{await prepareActivity(route==='library'?'reading':route==='community'?'community':'courses')}
    catch{
      if(serial===epochNav)page('Could not load',{message:'Check your connection.',retry:()=>renderRoute()})
      return
    }
    if(serial!==epochNav)return
  }
  if(guest()&&route==='community'){
    const serial=epochNav
    if(!publicFeed)publicFeed=loadPublicFeed().catch(()=>{publicFeed=null})
    await publicFeed
    if(serial!==epochNav)return
  }
  const id=resolveLink(route,alias,wmData)
  if(guest()&&['book','write','district'].includes(route))return account(false)
  if(id===null)return unavailable(route)
  if(route==='atlas'){updateActiveTab('home');return showAtlas(id)}
  if(route==='library')return wmLibrary(id)
  if(route==='study'||route==='quiz')return showCourses(route,id)
  if(route==='community')return community(id)
  if(route==='world-news')return worldNews(id)
  if(route==='book')return book()
  if(wmData.pilot&&route==='reset')return account(false)
  if(remote&&route==='reset'&&me)return shell.account.access(accountHost('New password'),{
    reset:true,signup:false,notice:'Choose a new password.',toggle:()=>navigate('#/account'),
    async authenticate({password}){await remote('password',{expected:uid(),password});reloadAccount('account')}
  })
  if(route==='expired'||route==='reset')return page('Link expired',{message:'Request a fresh link in this browser.',path:'account',label:'Account'})
  if(route==='account')return account()
  if(route==='district')return district()
  if(route==='write')return write(id)
  if(wmData.pilot&&(route==='admin'||route==='super-admin')){
    const owner=route==='super-admin'
    if(owner&&!me)return account(false)
    document.title=(owner?'Super Admin':'Admin')+' — WorldMirror'
    const country=Object.entries(wmData.countries.countryFacts).map(([id,[capital,area,population,language,,phone]])=>({
      id,name:atlas.get(id)?.label||id,defaults:{capital,area:String(area),population:String(population),language,phone}
    }))
    const region=all().map(r=>({id:r.id,name:regionName(r)+' · '+r.level,defaults:{body:r.blog||''}}))
    return shell.account.staff(appRoot,{country,region},owner?uid():undefined)
  }
  if(route==='admin'&&(remote||cloud())&&!admin)return page('Admin panel',{message:'Admin access required.',path:'account',label:'Account'})
  if (route === "home") return renderHome();
  if (route === "invalid-region") return page('Invalid region link',{path:'',label:'Home'})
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
    listAreas()
    const count = childCounts.get(region.id)||0;
    return count ? `${bn(count)} ${LEVEL_LABEL[childLevel].toLowerCase()}${count===1?'':'s'}` : "";
  }
  if (!childLevel) {
    const count = region.contacts?.length||0;
    return count ? `${bn(count)} local contacts` : "";
  }
  return "";
}

let areaRows,childCounts
function listAreas(){
 if(!areaRows){
  areaRows=Object.values(demoRegions)
  childCounts=new Map()
  for(const r of areaRows)childCounts.set(r.parent,(childCounts.get(r.parent)||0)+1)
 }
 return areaRows
}
const $=s=>document.querySelector(s), all=listAreas, region=id=>Object.hasOwn(demoRegions,id)?demoRegions[id]:null, districtList=()=>all().filter(r=>r.level==='district').sort((a,b)=>a.name_bn.localeCompare(b.name_bn,'bn'))
const art={
30:'M10 42h60M18 42V22h44v20M16 22h48L40 11ZM36 42V29h8v13M24 29v7m6-7v7m20-7v7m6-7v7M40 11V5l9 2-9 2',
20:'M5 40 24 16l13 16 12-21 24 29ZM16 26l8-10 8 10-8-4ZM40 26l9-15 10 15-10-5ZM16 45h48',
50:'M9 42h62M17 42V25h46v17M17 25l10-9h26l10 9M23 16h34L40 8ZM25 42V31h6v11m6 0V31h6v11m6 0V31h6v11',
40:'M14 42V22h52v20M9 42h62M14 22q8-20 16 0 10-30 20 0 8-20 16 0M20 42V31q4-8 8 0v11m8 0V31q4-8 8 0v11m8 0V31q4-8 8 0v11',
10:'M9 34q31 6 62-2l-14 9H24ZM38 35V6L17 30h21m4-19 18 18H42ZM10 45h22m9 0h23',
45:'M8 42h64M15 42V24h50v18M12 24h56M20 24V14h40v10M30 14Q40 0 50 14M22 29v13m7-13v13m7-13v13m8-13v13m7-13v13m7-13v13',
55:'M9 41h62M14 41V20h52v21M12 20h56M20 20V10h7v10m26 0V10h7v10M33 20Q40 0 47 20M20 28v8m7-8v8m26-8v8m7-8v8M35 41V30q5-9 10 0v11',
60:'M8 41Q30 14 70 37M10 31Q41 9 72 32M18 44Q37 23 66 41M29 45q16-10 27-1M49 21V10m-9 2q8-11 18 0Z'}
const norm=s=>String(s??"").normalize('NFC').toLowerCase().replace(/[\s্]/g,'')
function searchSource(){
 return {atlas,areas:all,url:atlasUrl,name:regionName,levels:LEVEL_LABEL,normalize:norm,save:savePosition,
  parent:r=>regionName(region(r.parent))||(west(r)?atlas.get('inwb').label:placeLang==='bn'?'পূর্ববঙ্গ':'East Bengal')}
}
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
function areaGraphic(row,r,i){
 const bg=['#dfefe7','#faebd4','#e1ebf8','#f6e2d8'][i%4],ink=['#186456','#975d22','#456389','#995c43'][i%4]
 if(row.path&&row.b)return {kind:'map',draw(c){
  const g=c.getContext('2d'),[x,y,X,Y]=row.b,scale=98/(10000*Math.max(X-x,Y-y,.000001))
  g.fillStyle=bg;g.fillRect(0,0,128,128);g.translate(64,64);g.scale(scale,scale);g.translate(-(180+(x+X)/2)*10000,-(90-(y+Y)/2)*10000)
  g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=1.4/scale;g.lineJoin='round';g.fill(row.path,'evenodd');g.stroke(row.path)
 }}
 const d=r?.level==='village'?'M6 44h44M9 30l12-11 12 11H9Zm3 0v14m18-14v14m-12 0v-9h6v9m17 0V27m0 3c-14 0-7-19 0-19s14 19 0 19Z':r?.level==='union'?'M6 42h44M10 42V26h21v16M7 26l13-11 14 11H7Zm10 16V32h7v10m11-18 5-6 10 10H35m11 0v14m-8-10v4':'M7 44h42M10 40h36M10 21l18-10 18 10H10Zm3 4h30M16 25v15m8-15v15m8-15v15m8-15v15'
 return {kind:'area',bg,ink,d}
}
const mappedCounts={"BD":8,"AR":24,"UY":19,"ID":33,"MY":16,"CL":16,"BO":9,"PE":26,"-1":12,"CY":5,"IN":36,"CN":32,"IL":6,"PS":2,"LB":6,"ET":11,"SS":10,"SO":13,"KE":8,"MW":28,"TZ":30,"SY":15,"FR":101,"SR":10,"GY":10,"KR":17,"KP":11,"MA":16,"CR":7,"NI":17,"CG":12,"CD":11,"BT":20,"UA":25,"BY":7,"NA":13,"ZA":9,"AE":9,"OM":11,"UZ":14,"KZ":16,"TJ":5,"LT":10,"BR":27,"MN":22,"RU":86,"CZ":14,"DE":16,"EE":15,"LV":119,"NO":21,"SE":21,"FI":18,"VN":63,"KH":24,"LU":3,"BE":11,"GE":12,"MK":84,"AL":12,"AZ":78,"XK":30,"TR":81,"ES":52,"LA":17,"KG":8,"AM":11,"DK":5,"LY":22,"TN":23,"RO":42,"HU":43,"SK":8,"PL":16,"IE":34,"GB":232,"GR":14,"ZM":10,"SL":4,"GN":34,"LR":15,"CF":17,"SD":17,"DJ":6,"ER":6,"AT":9,"IQ":18,"IT":110,"CH":26,"IR":31,"NL":15,"LI":11,"CI":19,"RS":25,"ML":9,"SN":14,"NG":37,"BJ":12,"AO":18,"HR":21,"SI":193,"QA":7,"SA":13,"BW":15,"ZW":10,"PK":8,"BG":28,"TH":77,"SM":9,"HT":10,"DO":32,"TD":22,"KW":6,"SV":14,"GT":22,"TL":13,"BN":4,"DZ":48,"MZ":11,"SZ":4,"BI":17,"RW":5,"MM":14,"AD":7,"AF":34,"ME":21,"BA":18,"UG":112,"CU":16,"HN":18,"EC":24,"CO":34,"PY":18,"PT":20,"MD":40,"TM":5,"JO":12,"NP":14,"LS":10,"CM":10,"GA":9,"NE":8,"BF":45,"TG":5,"GH":10,"GW":9,"US":51,"CA":13,"MX":33,"BZ":6,"PA":12,"VE":26,"PG":20,"EG":27,"YE":21,"MR":13,"GQ":7,"GM":6,"HK":18,"AQ":2,"NZ":23,"NC":3,"AU":12,"MG":22,"PH":118,"LK":25,"BS":30,"TC":6,"TW":21,"JP":47,"PM":2,"IS":9,"GL":6,"PF":5,"TF":4,"SC":26,"KI":2,"MH":2,"TT":16,"GD":7,"VC":6,"BB":11,"LC":11,"DM":10,"UM":8,"MS":3,"AG":8,"KN":14,"VI":3,"AI":15,"JM":14,"BM":11,"SH":3,"MU":16,"KM":3,"ST":2,"CV":22,"MT":68,"AX":11,"SG":5,"CK":11,"FJ":5,"TO":5,"WF":3,"WS":11,"SB":10,"MV":21,"NR":14,"FM":4,"VU":6,"AS":5,"PW":16,"MP":4,"BH":5}
const landStories=wmData.countries.landStories;
function personalButton(host,parent,title,items,go,heading=placeName(parent)){
 if(!host)return
 host._fade?.cancel();host._fade=null;host.inert=false
 const {civicData,countryFacts,moneyBook}=wmData.countries
 const showStory=title==='Country'&&(!host.closest('.atlas')||location.hash==='#/'+atlasUrl(parent))
 shell.details.show(host,{key:parent,label:atlas.get(parent)?.label,info:countryFacts[parent],
  book:moneyBook,groups:civicData.countries[parent],people:civicData.people,
  story:showStory?landStories[parent]:undefined,show:showDialog})
 host.hidden=false
 const rows=items.map(a=>typeof a==='string'?{key:a,name:placeName(a)}:a)
 const saved=rows.find(r=>r.key===preferences[parent])
 const homeCards=parent==='world'
 const gridClass=homeCards?'placeGrid continents':title==='Country'?'placeGrid continents countryCards':'placeGrid locations'
 const ordered=homeCards?rows:rows.slice().sort((a,b)=>Number(b===saved)-Number(a===saved)||a.name.localeCompare(b.name,placeLang,{numeric:true}))
 rememberOrder(parent,ordered)
 const places=ordered.map((row,i)=>{
  const k=row.key,meta=atlas.get(k),r=region(k)
  const place={id:k,name:row.name,selected:row===saved,subtitle:meta?.en||r?.name_en||''}
  if(meta?.type==='continent'){
   const count=bn(myCountries(k).length)
   place.subtitle=count+' territories'
   const index=['Asia','Africa','Europe','NorthAmerica','SouthAmerica','Oceania','Antarctica'].indexOf(k)
   place.graphic={kind:'continent',index,count,src:wmData.media.continents}
  }else if(meta?.type==='country'&&countryFlags[k]){
   const count=mappedCounts[k]||0
   const kind=({BD:'Division',JP:'Prefecture',DE:'State',TR:'Province',LK:'District',AF:'Province',IR:'Province'})[k]||'Region'
   place.flag=countryFlags[k];place.count=count?bn(count):'–';place.compact=count>99
   place.subtitle=count?bn(count)+' '+kind.toLowerCase()+(count===1?'':'s'):'No data'
  }else if(r?.level==='division'){
   const ix=all().filter(x=>x.level==='division'&&west(x)===west(r)).findIndex(x=>x.id===k)
   const d=art[r.id.startsWith('wb-')?[45,55,40,50,20][ix]:r.id.slice(4)]||art[10]
   place.graphic={kind:'division',d,bg:['#ddefe4','#faebd4','#dfeff4','#f6e4da'][ix%4],ink:['#216859','#986527','#37667c','#995a3c'][ix%4]}
   place.subtitle=childCountLabel(r)
  }else place.graphic=areaGraphic(row,r,i)
  return place
 })
 shell.pages.places(host,searchSource(),heading,gridClass,{places,async choose(k,grid){
  const origin=epochNav,originKey=entry.key
  await savePlace(parent,k)
  if(host.contains(grid)&&host.isConnected&&epochNav===origin&&entry.key===originKey)await go(k)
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
  cv.removeAttribute("aria-busy")
  if(!cv.isConnected)return
  cv.dispatchEvent(new Event('globeerror'))
  cv.enterMap=k=>navigate('#/'+atlasUrl(k))
  cv.parentElement.onclick=()=>navigate('#/atlas')
 })
 if(cv.restorePath)await ready
}
function renderSearchPage(){
 shell.pages.standalone(appRoot,searchSource())
 if(!positions.has(entry.key))$('#q').focus({preventScroll:true})
}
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
 vault.use(me?((remote||cloud())?'auth':'demo'):'guest',me?.uid)
 if(remote&&me&&new URLSearchParams(location.search).get('activity')!=='local'){
  activity=wmData.createActivity(me.uid,remote,shell.syncStatus,!!wmData.pilot)
  window.addEventListener('beforeunload',event=>{
   if(activity.pending()){event.preventDefault();event.returnValue=true}
  })
 }
 applyCountry(vault.country())
 shell.news.reset(vault.read('news',[]))
 shell.community.reset(guest()?{authors:[],topics:[],likes:[],saved:[],comments:{},own:[]}:vault.read('community',{authors:[0,1],topics:[],likes:[],saved:[],comments:{},own:[]}))
 shell.library.reset(guest()?{saved:[],pages:{},last:[]}:vault.read('reading',{saved:[],pages:{},last:[]}))
 shell.courses.reset(guest()?{}:vault.read('courses',{}))
 let savedPlaces
 if(cloud()&&me){
 admin=(await me.getIdTokenResult()).claims.admin===true
 let info=await fb.getDoc(doc('users',uid()));savedPlaces=info.data()?.places;myDistrict=info.data()?.district||''
 notes=(await fb.getDocs(fb.collection(fb.db,'users',uid(),'notes'))).docs.map(d=>d.data())
 }else{
   const owner=remote?undefined:uid()
   const values=await Promise.all([vault.personal('places',owner),vault.personal('district',owner),
    !remote&&me?vault.personal('notes',uid()):[]])
   savedPlaces=values[0]
   myDistrict=values[1]||''
   notes=values[2]||[]
 }
 preferences={...districtDefaults(myDistrict),...(savedPlaces||{})}
}
function page(title,body){shell.pages.page(appRoot,searchSource(),title,body)}
function accountHost(title){
 page(title,{slot:'account'})
 return appRoot.querySelector('[data-account]')
}
function district(){
 const districts=districtList()
 const groups=[false,true].map(w=>({
  label:w?atlas.get('inwb').label:placeLang==='bn'?'পূর্ববঙ্গ':'East Bengal',
  items:districts.filter(r=>west(r)===w).map(r=>({id:r.id,name:regionName(r)}))
 }))
 const host=accountHost('My district')
 shell.account.district(host,{
  current:myDistrict,groups,
  async save(id){
   const selected=districts.find(item=>item.id===id)
   if(!selected)throw Error('Invalid district')
   await savePlace(selected.parent,id)
   if(host.isConnected)navigate(west(selected)?'#/region/'+encodeURIComponent(id):'#/')
  }
 })
}
async function signOut(){
 if(remote){await remote('logout',{expected:uid()});return reloadAccount('')}
 if(cloud())await fb.signOut(fb.auth)
 if(storage&&vault.persistent)return vault.switchTo(null,'')
 me=null
 admin=demoLoggedIn=false
 await loadUser()
 navigate('#/')
}
async function authenticate(signup,next,{email,password,displayName}){
 if(remote){
  await remote(signup?'register':'login',{email,password,displayName})
  if(signup)return
  return reloadAccount(next)
 }
 if(cloud()){
  const action=signup?fb.createUserWithEmailAndPassword:fb.signInWithEmailAndPassword
  const result=await action(fb.auth,email,password)
  me=result.user
  if(signup)await fb.updateProfile(me,{displayName})
 }else{
  let record=await vault.registration(email)
  if(signup){
   if(record)throw 'This email is already registered.'
   const id=crypto.randomUUID()
   record={uid:id,email,displayName,hash:await digest(password,id)}
   await vault.registration(email,record)
  }
  if(!record||(!signup&&record.hash!==await digest(password,record.uid)))throw 'Incorrect email or password.'
  const user={uid:record.uid,email,displayName:record.displayName}
  if(storage&&vault.persistent)return vault.switchTo(user,next)
  me=user
 }
 await loadUser()
 if(location.hash==='#/'+next)renderRoute()
 else navigate('#/'+next)
}
async function account(signup=false,next='account'){
 let count=notes.length
 const owner=uid()
 if(remote&&me){
  const serial=epochNav
  try{count=(await remote('count',{expected:owner})).count}
  catch{return notesUnavailable(serial,owner)}
  if(serial!==epochNav||owner!==uid())return
 }
 const scope=wmData.pilot?'WorldMirror':'Staging'
 const notice=remote?(activity?scope+' · Notes, reading and course progress sync across devices. Check the audience before posting. Photos stay in this browser.':scope+' · Text notes sync across devices.'):cloud()?'':storage?'Accounts, photos and notes are stored in this browser only. Clearing browser data removes them. Use a separate test password.':'Storage is disabled. Your data will be lost when you close this page.'
 if(me)return shell.account.profile(accountHost('My account'),{
  name:me.displayName||me.email,email:me.email,notice,
  editorOwner:wmData.pilot?owner:undefined,
  manage:wmData.pilot?async change=>(await remote('pilot',{expected:owner,change})).panel:undefined,
  district:regionName(region(myDistrict))||'Select',count:bn(count),signOut
 })
 shell.account.access(accountHost(signup?'Create account':'Sign in'),{
  signup,notice,pilot:wmData.pilot,recover:remote&&!wmData.pilot?email=>remote('recover',{email}):undefined,
  google:remote?googleLogin():undefined,
  toggle(){shell.account.clear();account(!signup,next)},
  backToLogin(){shell.account.clear();account(false,next)},
  authenticate:credentials=>authenticate(signup,next,credentials)
 })
}
function notebookHost(title){
 page(title,{slot:'notebook'})
 return appRoot.querySelector('[data-notebook]')
}
function noteStore(){
 const owner=uid(),snapshot=notes
 return async (note,remove=false)=>{
  if(!me||owner!==uid())throw Error('Account changed')
  const expected=snapshot.find(item=>item.id===note.id)
  let list
  if(remote){
   const fields=remove?{}:{date:note.date,body:note.body,place:note.place}
   const match=expected?{id:expected.id,version:expected.version}:{}
   const result=await remote(remove?'delete':expected?'update':'create',{expected:owner,...match,...fields})
   list=notes.filter(x=>x.id!==note.id)
   if(!remove)list.unshift(result.note)
  }else if(cloud()){
   list=notes.filter(x=>x.id!==note.id)
   if(!remove)list.unshift(note)
   const ref=doc('users',owner,'notes',note.id)
   if(remove)await fb.deleteDoc(ref)
   else await fb.setDoc(ref,note)
  }else list=await vault.editNote(db,owner,expected,note,remove)
  if(owner===uid())notes=list
 }
}
function notesUnavailable(serial,owner){
 if(serial===epochNav&&owner===uid())page('Notes unavailable',{message:'Check your connection.',retry:()=>renderRoute()})
}
async function refreshNotes(){
 const serial=epochNav,owner=uid()
 let latest
 try{
  if(remote){
   latest=[]
   let after
   do{
    const result=await remote('list',{expected:owner,after})
    if(serial!==epochNav||uid()!==owner)return false
    if(result.next&&result.next.id===after?.id)throw Error('Invalid note cursor')
    latest.push(...result.notes)
    after=result.next
   }while(after)
  }else latest=cloud()?notes:await vault.personal('notes',owner)
 }catch(error){
  if(!remote)throw error
  notesUnavailable(serial,owner)
  return false
 }
 if(serial!==epochNav||uid()!==owner)return false
 notes=latest??[]
 return true
}
async function book(){
 if(!me)return account(false,'book')
 if(!await refreshNotes())return
 shell.notebook.list(notebookHost('My travel diary'),notes,noteStore())
}
async function write(id){
 if(!me)return account(false,'write/'+(id||''))
 if(!await refreshNotes())return
 const note=notes.find(x=>x.id===id)
 if(remote&&!note&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)){
  return page('Notes unavailable',{message:'This note is no longer available.',path:'book',label:'Diary'})
 }
 const area=region(id)||(id?.startsWith('geo-')&&atlas.has(id.slice(4))?{name_bn:atlas.get(id.slice(4)).label}:region(myDistrict))
 shell.notebook.edit(notebookHost(note?'Edit note':'New note'),{
  note,place:area?.name_bn||'',save:noteStore(),textOnly:!!remote,requiresUpload:()=>cloud(),
  done:()=>navigate('#/book')
 })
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
  const people=region.contacts||[]
  const empty=!people.length&&!blog&&!gallery?.length&&!spots?.length&&!features?.length&&!all().some(r=>r.parent===id)
  show({kind:'region',title,trail,level,tag:LEVEL_LABEL[level]||'',id:region.id,blog,gallery,spots,features,
    directory:{people,empty,layer,close:closeLayer}})
  personalRegion($('#myPlace'),region)
}

function renderAdmin(){
 shell.pages.admin(appRoot,{
  source:searchSource(),loggedIn:isLoggedIn(),demo:cloud()?undefined:DEMO_ADMIN,
  login:doLogin,logout:doLogout,get:region,child:childOf,name:regionName,levels:LEVEL_LABEL,
  childrenOf:childrenFor,api:Api
 })
}

async function boot(){
 try{db=await new Promise((resolve,reject)=>{let r=indexedDB.open('jomindarBook',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}catch{storage=false}
 if(!remote)await initBackend()
 if(!remote&&IS_CONFIGURED&&!cloud())throw Error('Firebase unavailable')
 if(remote){
  const session=await wmData.session
  if(session&&'error' in session)throw session.error
  me=(session?session.value:await remote()).user
  delete wmData.session
  if(me&&['#/reset','#/account'].includes(location.hash))channel?.postMessage('changed')
  if(wmData.pilot&&location.hash==='#/account'){
   try{
    const saved=JSON.parse(sessionStorage.getItem('wm-return')||'null')
    sessionStorage.removeItem('wm-return')
    if(me&&saved&&Date.now()-saved.time<600000&&typeof saved.hash==='string'&&saved.hash.startsWith('#/'))
      history.replaceState(entry,'',saved.hash)
   }catch{}
  }
 }else if(cloud()){
 await fb.auth.authStateReady();me=fb.auth.currentUser
 for(let d of (await fb.getDocs(fb.collection(fb.db,'edits'))).docs)changes[d.id]=d.data().value
 }else{me=await vault.session();changes=await vault.publicEdits()||{}}
 for(let [id,v] of Object.entries(changes)){if(v)demoRegions[id]=v;else delete demoRegions[id]}
 areaRows=null
 await loadUser()
 await renderRoute()
}
await boot().catch(e=>{console.error(e);page('Could not load',{message:'Check your connection and storage, then reopen.'})})

}
