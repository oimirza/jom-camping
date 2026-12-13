import {initDB} from './db.js';
const APP_URL=location.origin+location.pathname;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from({length:6},()=>ABC[Math.floor(Math.random()*ABC.length)]).join('');
const COLORS=['#e4572e','#2e86ab','#f2a541','#7b2cbf','#17a398','#d62f7f','#5c8001','#3d5a80','#c97b2a','#9b5de5'];
const CATS=['Kongsi / common area','Dapur & masak','Makanan & minuman','Lain-lain'];
const SLOTS=['Sarapan','Makan tengah hari','Minum petang','Makan malam','Supper'];
const NAME_MAX=24;
const STARTER={
 'Kongsi / common area':['Dome common area','Flysheet','Tiang flysheet','Tali flysheet','Pancang (peg)','Tukul pancang','Meja lipat','Kerusi lipat','Tikar / groundsheet','Lampu lantern','Lampu LED gantung','Bateri tambahan','Extension wire','Powerbank besar','Plastik sampah','Kotak first aid','Ubat nyamuk lingkar','Spray nyamuk','Gunting'],
 'Dapur & masak':['Dapur gas','Tin gas','Pemetik api','Kuali','Pan grill','Periuk lauk','Periuk nasi','Cerek','Senduk','Sudip / spatula','Penyepit (tongs)','Pisau dapur','Papan pemotong','Pinggan','Mangkuk','Sudu','Garfu','Cawan','Bekas air berpaip','Jerry can air','Besen basuh','Sabun pinggan','Span basuh pinggan','Kain lap','Cooler box','Ais','Arang BBQ','Aluminium foil','Bekas makanan','Tisu'],
 'Makanan & minuman':['Air mineral','Beras','Minyak masak','Garam','Gula','Kopi','Teh','Milo','Roti','Jem / kaya','Mentega / planta','Mi segera','Snek']};
const BAG_SUG=['Khemah','Sleeping bag','Tilam angin','Pam tilam','Bantal','Headlamp','Lampu suluh','Powerbank','Kabel cas','Baju salin','Seluar','Jaket / baju sejuk','Baju hujan','Tuala','Selipar','Kasut','Stokin','Berus gigi','Ubat gigi','Sabun mandi','Syampu','Ubat peribadi','Botol air','Topi','Losyen nyamuk','Sunblock','Beg plastik baju kotor','Tisu basah'];

/* ---------- scene: every camper is a tent ---------- */
function scene(tents,id){
  const g='g'+id,pos=[150,250,95,305,55,345,120,280,20],n=Math.min(tents.length,9);
  const tent=(x,c,k)=>`<g transform="translate(${x} 126) scale(${k%2?0.82:1})"><path d="M-17 0 L0-27 L17 0Z" fill="${esc(c)}"/><path d="M0-27 L-5 0 H5Z" fill="rgba(0,0,0,.35)"/></g>`;
  return `<svg class="scene" viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3d0"/><stop offset="1" stop-color="#eef8f0"/></linearGradient></defs>
  <rect width="400" height="140" fill="url(#${g})"/><circle cx="318" cy="34" r="15" fill="#ffe08a"/>
  <path d="M0 96 L48 62 L86 86 L140 40 L196 88 L240 58 L290 92 L340 50 L400 84 V140 H0Z" fill="#6aa486"/>
  <path d="M0 112 Q60 92 120 108 T240 104 T400 100 V140 H0Z" fill="#2d6a4f"/>
  <path d="M0 124 Q100 116 200 122 T400 120 V140 H0Z" fill="#1b4332"/>
  <g fill="#1b4332"><path d="M8 124 l9-30 9 30z"/><path d="M372 122 l10-34 10 34z"/><path d="M356 124 l7-22 7 22z"/></g>
  ${tents.slice(0,n).map((c,i)=>tent(pos[i],c,i)).join('')}
  <g transform="translate(200 128)"><path d="M-9 0 L9-3 M-9-3 L9 0" stroke="#4a2f1b" stroke-width="3" stroke-linecap="round"/><path d="M0-20 C7-12 6-6 0-3 C-6-6-7-12 0-20Z" fill="#ff6b1a"/><path d="M0-12 C3-8 3-5 0-4 C-3-5-3-8 0-12Z" fill="#ffd25a"/></g>
  </svg>`;
}

/* ---------- state ---------- */
let db=null,auth=null,me=null /* {uid,name,photo} */,profile=null,ready=false;
let myTrips=new Map();      // code -> {ts}
let code=null,trip=null,items=new Map(),meals=new Map(),campers=new Map(),exps=new Map(),bag=new Map(),camperId=null;
let tab='Barang',seg='kongsi',filter='all',day=1,unsubs=[],userUnsubs=[],pendingShare=false;
let cSel=new Set(),cExtra=[],cInit=false;

const sortBy=(m,f)=>[...m.values()].sort(f);
const byTs=(a,b)=>(a.ts||0)-(b.ts||0);
const cName=id=>campers.get(id)?.name||'?';
const cColor=id=>campers.get(id)?.color||'#999';
const safeImg=u=>/^https:\/\//.test(u||'')?u:'';
const avatar=(name,color,photo,lg)=>{const p=safeImg(photo);
  return p?`<img class="av${lg?' lg':''}" src="${esc(p)}" alt="" referrerpolicy="no-referrer" loading="lazy">`
    :`<span class="av${lg?' lg':''}" style="--c:${esc(color||'#888')}">${esc((String(name||'?')[0]||'?').toUpperCase())}</span>`};
const av=(id,lg)=>{const c=campers.get(id);return avatar(c?.name,c?.color,c?.photo,lg)};
const isOwner=()=>!!(trip&&me&&trip.owner===me.uid);
const parseD=s=>{if(!s)return null;const [y,m,d]=String(s).split('-').map(Number);return y?new Date(y,m-1,d):null};
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const fmtD=(d,o)=>d.toLocaleDateString('ms-MY',o||{day:'numeric',month:'short'});
function tripDays(t){const s=parseD(t?.start),e=parseD(t?.end);if(s&&e&&e>=s)return Math.min(14,Math.round((e-s)/864e5)+1);return t?.days||3}
function dateLine(t){const s=parseD(t?.start),e=parseD(t?.end);if(!s)return '';if(!e||+e===+s)return fmtD(s,{weekday:'short',day:'numeric',month:'short'});return fmtD(s)+' – '+fmtD(e,{day:'numeric',month:'short',year:'numeric'})}
function countdown(t){const s=parseD(t?.start);if(!s)return null;const e=parseD(t.end)||s,n=today(),d=Math.round((s-n)/864e5);
  if(d>1)return {t:d+' hari lagi'};if(d===1)return {t:'Esok!'};if(n<=e)return {t:+s===+e?'Hari ini!':'Hari '+(Math.round((n-s)/864e5)+1)+' sedang berjalan'};return {t:'Dah lepas',past:1}}
function dayLabel(k){const s=parseD(trip?.start);if(!s)return '';const d=new Date(s);d.setDate(d.getDate()+k-1);return fmtD(d,{weekday:'short',day:'numeric',month:'short'})}

/* ---------- toast ---------- */
let tt,undoFn=null;
function flash(msg,undo){$('toastTxt').textContent=msg;undoFn=undo||null;$('toastBtn').hidden=!undo;$('toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('show'),4000)}
$('toastBtn').addEventListener('click',()=>{if(undoFn)undoFn();undoFn=null;$('toast').classList.remove('show')});

/* ---------- writes ---------- */
function guard(){if(!db||!me){flash('Sedang menyambung, cuba sekejap lagi');return false}return true}
const onErr=e=>{const c=e&&e.code;if(c==='permission-denied')flash('Awak tak dibenarkan ubah ni');else if(c==='resource-exhausted')flash('Had harian Firebase penuh');else flash('Gagal simpan, cuba lagi')};
// Writes apply locally at once (works offline at the campsite) and sync when there is signal.
function put(path,data){try{db.doc(path).set(data).catch(onErr)}catch(e){onErr(e);return false}return true}
function del(path){try{db.doc(path).delete().catch(onErr)}catch(e){onErr(e)}}
const tp=p=>`trips/${code}/${p}`;
function saveItem(it){items.set(it.id,it);renderItems();renderStats();const {id,...d}=it;return put(tp('items/'+id),d)}
function saveMeal(m){meals.set(m.id,m);renderMenu();renderStats();const {id,...d}=m;return put(tp('meals/'+id),d)}
function saveCamper(c){campers.set(c.id,c);renderAll();const {id,...d}=c;return put(tp('campers/'+id),d)}
function saveExp(x){exps.set(x.id,x);renderMoney();const {id,...d}=x;return put(tp('expenses/'+id),d)}
const bagPath=()=>`users/${me.uid}/bags/${code}/items`;
function saveBag(b){bag.set(b.id,b);renderBag();const {id,...d}=b;put(bagPath()+'/'+id,d)}
function delBag(id){bag.delete(id);renderBag();del(bagPath()+'/'+id)}
const strip=({id,...d})=>d;

/* ---------- routing ---------- */
function show(p){for(const id of ['pLogin','pHome','pCreate','pJoin','pTrip'])$(id).hidden=id!==p;window.scrollTo(0,0)}
function route(){
  if(!ready)return;
  if(!me){closeTrip();showLogin();return}
  const m=(location.hash||'').match(/^#trip-([A-Za-z0-9]{6})$/);
  if(m){openTrip(m[1].toUpperCase());return}
  closeTrip();
  if(location.hash==='#baru'){openCreate();return}
  show('pHome');renderHome();
}
window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{if(e.target.closest('[data-home]')){if($('sheet').open)$('sheet').close();location.hash=''}});

/* ---------- login ---------- */
$('loginHero').insertAdjacentHTML('afterbegin',scene(['#e4572e','#f2a541','#2e86ab','#7b2cbf','#17a398'],'login'));
function showLogin(){
  show('pLogin');
  const invited=/^#trip-/.test(location.hash);
  $('loginTitle').textContent=invited?'Awak dijemput ke satu trip':'Log masuk untuk mula';
  $('loginSub').textContent=invited?'Log masuk dengan Google dulu, lepas tu terus join trip kawan awak.':'Guna akaun Google. Trip, nama dan gambar awak ikut akaun, jadi boleh buka di telefon dan komputer.';
}
$('loginBtn').addEventListener('click',async()=>{
  if(!auth)return;$('loginMsg').textContent='';$('loginBtn').disabled=true;
  try{await auth.signIn()}catch(e){
    const c=e&&e.code;
    $('loginMsg').textContent=c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'?'':
      c==='auth/unauthorized-domain'?'Domain app belum dibenarkan dalam Firebase (Authorized domains).':
      c==='auth/operation-not-allowed'?'Login Google belum dihidupkan dalam Firebase.':'Tak dapat log masuk. Cuba lagi.'}
  $('loginBtn').disabled=false;
});

/* ---------- account & profile ---------- */
async function onUser(u){
  userUnsubs.forEach(f=>{try{f()}catch(e){}});userUnsubs=[];myTrips=new Map();profile=null;tripCache.clear();
  me=u;
  if(!u){ready=true;route();return}
  try{const s=await db.doc('profiles/'+u.uid).get();
    if(!s.exists)put('profiles/'+u.uid,{name:(u.name||'Camper').slice(0,NAME_MAX),photo:u.photo||'',ts:Date.now()});
    else if(u.photo&&s.data().photo!==u.photo)put('profiles/'+u.uid,{...s.data(),photo:u.photo});
  }catch(e){}
  userUnsubs.push(db.doc('profiles/'+u.uid).onSnapshot(s=>{profile=s.exists?s.data():{name:u.name,photo:u.photo};drawMe()},()=>{}));
  userUnsubs.push(db.collection(`profiles/${u.uid}/trips`).onSnapshot(s=>{
    myTrips=new Map(s.docs.map(d=>[d.id,d.data()]));if(!$('pHome').hidden)renderHome()},()=>{}));
  ready=true;route();
}
const myName=()=>(profile?.name||me?.name||'Camper').slice(0,NAME_MAX);
const myPhoto=()=>profile?.photo||me?.photo||'';
function drawMe(){$('meBtn').innerHTML=me?avatar(myName(),COLORS[0],myPhoto(),1):''}
$('meBtn').addEventListener('click',()=>accountSheet());
function accountSheet(){
  openSheet(`<div class="row">${avatar(myName(),COLORS[0],myPhoto(),1)}<div class="grow"><h2 class="clip">${esc(myName())}</h2><div class="mut sm">${myTrips.size} trip</div></div></div>
   <label>Nama dalam app<input id="sMyName" maxlength="${NAME_MAX}" value="${esc(myName())}" required></label>
   <div class="mut sm">Nama ni yang kawan nampak dalam semua trip. Cuma awak boleh tukar.</div>
   <div class="foot"><button type="button" class="btn del" id="sOut">Log keluar</button><div class="row"><button type="button" class="btn" data-close>Tutup</button><button class="btn pri" type="submit">Simpan</button></div></div>`,
   ()=>{const n=sv('sMyName').slice(0,NAME_MAX);if(!n)return false;if(n!==myName())renameMe(n)});
  $('sOut').onclick=async()=>{$('sheet').close();try{await auth.signOut()}catch(e){flash('Tak dapat log keluar')}};
}
// Rename everywhere: profile + my camper entry in each trip I am in.
function renameMe(n){
  put('profiles/'+me.uid,{name:n,photo:myPhoto(),ts:profile?.ts||Date.now()});
  for(const c of myTrips.keys()){
    if(c===code&&campers.has(me.uid)){saveCamper({...campers.get(me.uid),name:n});continue}
    db.doc(`trips/${c}/campers/${me.uid}`).get().then(s=>{if(s.exists)put(`trips/${c}/campers/${me.uid}`,{...s.data(),name:n})}).catch(()=>{});
  }
  flash('Nama ditukar');
}

/* ---------- home ---------- */
$('homeHero').insertAdjacentHTML('afterbegin',scene(['#e4572e','#f2a541','#2e86ab','#7b2cbf','#17a398'],'home'));
const tripCache=new Map();
async function loadTrip(c){
  if(tripCache.has(c))return tripCache.get(c);
  try{const [s,cs]=await Promise.all([db.doc('trips/'+c).get(),db.collection(`trips/${c}/campers`).get()]);
    const v=s.exists?{...s.data(),code:c,tents:cs.docs.map(d=>d.data().color),campers:cs.docs.map(d=>({id:d.id,...d.data()}))}:{missing:1,code:c};
    tripCache.set(c,v);return v}catch(e){return null}
}
function tripCard(c,t){const cd=t&&countdown(t);
  return `<button type="button" class="tcard" data-open="${esc(c)}"><div class="pic">${scene(t?.tents||[],'h'+esc(c))}</div>
    <div class="tx"><h3 class="wrapname">${esc(t?.name||c)}</h3><div class="mut sm">${esc([dateLine(t),t?.place].filter(Boolean).join(' · ')||'Kod '+c)}</div>${cd?`<span class="cd ${cd.past?'past':''}">${esc(cd.t)}</span>`:''}</div></button>`}
async function renderHome(){
  drawMe();
  const codes=[...myTrips.keys()].sort((a,b)=>(myTrips.get(b).ts||0)-(myTrips.get(a).ts||0));
  $('tripCount').textContent=codes.length?codes.length+' trip':'';
  if(!codes.length){$('tripList').innerHTML=`<div class="card empty"><h3 style="margin-bottom:6px">Belum ada trip</h3>Buat trip baru, atau join trip kawan guna kod, link atau QR.</div>`;return}
  const draw=()=>{$('tripList').innerHTML=codes.filter(c=>!tripCache.get(c)?.missing).map(c=>tripCard(c,tripCache.get(c))).join('')||'<div class="card empty">Belum ada trip.</div>'};
  draw();
  await Promise.all(codes.map(loadTrip));
  // a trip the leader deleted: drop it from my list
  for(const c of codes)if(tripCache.get(c)?.missing)del(`profiles/${me.uid}/trips/${c}`);
  if(!$('pHome').hidden)draw();
}
$('tripList').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)location.hash='trip-'+b.dataset.open});
$('goCreate').addEventListener('click',()=>{location.hash='baru'});
$('goJoin').addEventListener('click',()=>{$('joinForm').hidden=!$('joinForm').hidden;if(!$('joinForm').hidden)$('joinCode').focus()});
$('joinForm').addEventListener('submit',e=>{e.preventDefault();const v=$('joinCode').value.trim().toUpperCase();
  const m=v.match(/TRIP-([A-Z0-9]{6})/)||v.match(/^([A-Z0-9]{6})$/);
  if(!m){$('joinMsg').textContent='Kod tak sah. Kod ada 6 huruf/nombor, cth. K7M2QX.';return}
  $('joinMsg').textContent='';$('joinCode').value='';location.hash='trip-'+m[1]});

/* ---------- create ---------- */
function openCreate(){
  show('pCreate');
  if(!cInit){cInit=true;Object.values(STARTER).flat().forEach(n=>cSel.add(n))}
  $('cPreview').innerHTML=scene([COLORS[0]],'prev');
  drawStarter();
}
function drawStarter(){
  const all=[...Object.entries(STARTER),['Lain-lain',cExtra]].filter(([,a])=>a.length);
  $('cStarter').innerHTML=all.map(([c,a])=>`<div class="row" style="justify-content:space-between;margin:6px 0"><h3>${esc(c)}</h3><button type="button" class="mini lite" data-stall="${esc(c)}">${a.every(n=>cSel.has(n))?'Buang semua':'Pilih semua'}</button></div><div class="chips">${a.map(n=>`<button type="button" class="chip" data-st="${esc(n)}" aria-pressed="${cSel.has(n)}">${cSel.has(n)?'✓ ':''}${esc(n)}</button>`).join('')}</div>`).join('');
  $('cCount').textContent=cSel.size+' dipilih';
}
$('cStarter').addEventListener('click',e=>{
  const all=e.target.closest('[data-stall]');
  if(all){const a=all.dataset.stall==='Lain-lain'?cExtra:STARTER[all.dataset.stall]||[];const on=a.every(n=>cSel.has(n));a.forEach(n=>on?cSel.delete(n):cSel.add(n));drawStarter();return}
  const b=e.target.closest('[data-st]');if(!b)return;const n=b.dataset.st;cSel.has(n)?cSel.delete(n):cSel.add(n);drawStarter()});
const addExtra=()=>{const n=$('cExtra').value.trim();if(n&&!cExtra.includes(n)){cExtra.push(n);cSel.add(n)}$('cExtra').value='';drawStarter()};
$('cExtraAdd').addEventListener('click',addExtra);
$('cExtra').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addExtra()}});
$('cStart').addEventListener('change',()=>{if(!$('cEnd').value||$('cEnd').value<$('cStart').value)$('cEnd').value=$('cStart').value});
$('createForm').addEventListener('submit',async e=>{e.preventDefault();if(!guard())return;
  const btn=$('cSubmit');btn.disabled=true;btn.textContent='Sedang buat…';
  try{
    let c=newCode();try{for(let i=0;i<3;i++){const s=await Promise.race([db.doc('trips/'+c).get(),new Promise((_,r)=>setTimeout(r,4000))]);if(!s.exists)break;c=newCode()}}catch(e){}
    const now=Date.now();
    const t={name:$('cName').value.trim(),place:$('cPlace').value.trim(),start:$('cStart').value,end:$('cEnd').value||$('cStart').value,days:3,owner:me.uid,ts:now};
    const list=[...Object.entries(STARTER),['Lain-lain',cExtra]].flatMap(([cat,a])=>a.filter(n=>cSel.has(n)).map(n=>[cat,n]));
    await db.batch([['trips/'+c,t],
      [`trips/${c}/campers/${me.uid}`,{name:myName(),photo:myPhoto(),color:COLORS[0],uid:me.uid,ts:now}],
      [`profiles/${me.uid}/trips/${c}`,{ts:now}],
      ...list.map(([cat,n],k)=>[`trips/${c}/items/${uid()}`,{name:n,cat,qty:1,who:[],note:'',ts:now+k}])],onErr);
    cSel.clear();cExtra=[];cInit=false;$('createForm').reset();
    pendingShare=true;location.hash='trip-'+c;
  }catch(err){flash('Tak dapat buat trip, cuba lagi')}
  btn.disabled=false;btn.textContent='Buat trip & dapatkan link';
});

/* ---------- open / join trip ---------- */
function closeTrip(){unsubs.forEach(u=>{try{u()}catch(e){}});unsubs=[];code=null;trip=null;items=new Map();meals=new Map();campers=new Map();exps=new Map();bag=new Map();camperId=null}
let loadTimer;
function openTrip(c){
  if(code===c&&trip)return;
  closeTrip();code=c;tab='Barang';seg='kongsi';filter='all';day=1;
  show(myTrips.has(c)?'pTrip':'pJoin');setTab('Barang');setSeg('kongsi');
  $('jHead').innerHTML='';$('jBody').innerHTML='<div class="load">Mencari trip…</div>';
  $('tHead').innerHTML='<div class="load" style="color:#fff">Memuatkan trip…</div>';$('tStats').innerHTML='';
  clearTimeout(loadTimer);loadTimer=setTimeout(()=>{if(!trip)flash('Lambat sikit… masih mencari trip')},10000);
  let gotCampers=false;
  const decide=()=>{ // which page: member → trip, else → join
    if(!trip||!gotCampers)return;
    const member=campers.has(me.uid);camperId=member?me.uid:null;
    if(member&&!$('pJoin').hidden&&!peeking)show('pTrip');
    if(!member&&!$('pTrip').hidden&&!peeking)show('pJoin');
    if(member&&!myTrips.has(c))put(`profiles/${me.uid}/trips/${c}`,{ts:Date.now()});
    renderAll();
    if(pendingShare&&member&&!$('pTrip').hidden){pendingShare=false;setTab('Campers');shareSheet()}
  };
  unsubs.push(db.doc('trips/'+c).onSnapshot(s=>{
    if(!s.exists){if(s.metadata?.fromCache)return;clearTimeout(loadTimer);trip=null;
      show('pJoin');$('jHead').innerHTML='';$('jBody').innerHTML=`<div class="card empty"><h2 style="margin-bottom:8px">Trip tak jumpa</h2>Kod <b>${esc(c)}</b> tak wujud atau dah dipadam.<br><br><button class="btn pri" type="button" data-home>Ke Trip saya</button></div>`;
      if(myTrips.has(c))del(`profiles/${me.uid}/trips/${c}`);return}
    clearTimeout(loadTimer);trip={...s.data()};tripCache.delete(c);decide();
  },()=>{clearTimeout(loadTimer);flash('Tak dapat buka trip')}));
  const coll=(p,setter,after)=>unsubs.push(db.collection(tp(p)).onSnapshot(s=>{setter(new Map(s.docs.map(d=>[d.id,{id:d.id,...d.data()}])));after()},()=>{}));
  coll('campers',m=>campers=m,()=>{gotCampers=true;decide()});
  coll('items',m=>items=m,()=>{renderItems();renderStats()});
  coll('meals',m=>meals=m,()=>{renderMenu();renderStats();renderCampers()});
  coll('expenses',m=>exps=m,renderMoney);
  unsubs.push(db.collection(bagPath()).onSnapshot(s=>{bag=new Map(s.docs.map(d=>[d.id,{id:d.id,...d.data()}]));renderBag()},()=>{}));
}
let peeking=false;
function renderJoin(){
  if(!trip)return;
  const cs=sortBy(campers,byTs),cd=countdown(trip),spots=cs.filter(c=>!c.uid);
  $('jHead').innerHTML=`${scene(cs.map(c=>c.color),'join')}<div class="in"><div class="top"><button class="ibtn" type="button" data-home aria-label="Trip saya">←</button></div>
   <div><div class="sm" style="font-weight:700;text-shadow:0 1px 8px rgba(0,0,0,.6)">Awak dijemput ke</div><h1 class="wrapname">${esc(trip.name)}</h1><div class="meta">${esc([dateLine(trip),trip.place].filter(Boolean).join(' · '))}${cd?` <span class="cd ${cd.past?'past':''}">${esc(cd.t)}</span>`:''}</div></div></div>`;
  $('jBody').innerHTML=`<div class="card" style="padding:16px;display:grid;gap:12px">
    <div class="row"><div class="avs">${cs.slice(0,8).map(c=>av(c.id)).join('')}</div><span class="mut sm">${cs.length} camper dalam trip ni</span></div>
    ${spots.length?`<h2>Nama awak dah ditambah?</h2><div class="mut sm">Ketua atau kawan mungkin dah tambah nama awak. Tekan untuk ambil tempat tu (barang yang dah dipilih untuk awak kekal).</div>
      <div class="chips">${spots.map(c=>`<button type="button" class="chip" data-claimme="${esc(c.id)}">${av(c.id)}<span class="clip">${esc(c.name)}</span></button>`).join('')}</div><div class="mut sm">Atau:</div>`:''}
    <button class="btn pri block" type="button" id="joinMe">${avatar(myName(),COLORS[0],myPhoto())} Join sebagai ${esc(myName())}</button>
  </div>
  <button class="btn ghost" type="button" id="peek">Tengok dulu tanpa join</button>`;
}
// Join (optionally taking over a name-only spot): my camper doc id is my uid.
function joinTrip(spotId){
  if(!guard()||!trip)return;
  const now=Date.now(),spot=spotId?campers.get(spotId):null,used=new Set([...campers.values()].map(c=>c.color));
  const mine={name:myName(),photo:myPhoto(),color:spot?.color||COLORS.find(x=>!used.has(x))||COLORS[campers.size%COLORS.length],uid:me.uid,ts:spot?.ts||now};
  const ops=[[tp('campers/'+me.uid),mine],[`profiles/${me.uid}/trips/${code}`,{ts:now}]];
  if(spot){
    const sw=id=>id===spotId?me.uid:id;
    for(const i of items.values())if(i.who?.includes(spotId))ops.push([tp('items/'+i.id),{...strip(i),who:i.who.map(sw)}]);
    for(const m of meals.values())if(m.cook?.includes(spotId)||m.ing?.some(g=>g.who===spotId))ops.push([tp('meals/'+m.id),{...strip(m),cook:(m.cook||[]).map(sw),ing:(m.ing||[]).map(g=>({...g,who:sw(g.who)}))}]);
    for(const x of exps.values())if(x.paid===spotId||x.split?.includes(spotId))ops.push([tp('expenses/'+x.id),{...strip(x),paid:sw(x.paid),split:(x.split||[]).map(sw)}]);
    ops.push([tp('campers/'+spotId),null]);
  }
  db.batch(ops,onErr);peeking=false;camperId=me.uid;show('pTrip');flash('Selamat datang ke '+trip.name+'!');
}
$('jBody').addEventListener('click',e=>{
  const b=e.target.closest('[data-claimme]');if(b){joinTrip(b.dataset.claimme);return}
  if(e.target.closest('#joinMe')){joinTrip(null);return}
  if(e.target.id==='peek'){peeking=true;camperId=null;show('pTrip');renderAll()}
});
const freeColor=()=>{const used=new Set([...campers.values()].map(c=>c.color));return COLORS.find(x=>!used.has(x))||COLORS[campers.size%COLORS.length]};

/* ---------- trip render ---------- */
function renderAll(){if(!trip)return;if(!$('pJoin').hidden){renderJoin();return}renderHead();renderStats();renderItems();renderBag();renderMenu();renderCampers();renderMoney();renderShare()}
function renderHead(){
  if(!trip||$('pTrip').hidden)return;
  const cs=sortBy(campers,byTs),cd=countdown(trip);
  const maps=trip.place?`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trip.place)}" target="_blank" rel="noopener">📍 ${esc(trip.place)}</a>`:'';
  $('tHead').innerHTML=`${scene(cs.map(c=>c.color),'trip')}<div class="in">
    <div class="top"><button class="ibtn" type="button" data-home aria-label="Trip saya">←</button>
      <button class="ibtn txt" type="button" id="hShare"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4"/></svg>Ajak geng</button></div>
    <div><h1 class="wrapname">${esc(trip.name)}</h1><div class="meta">${dateLine(trip)?`<span>${esc(dateLine(trip))}</span>`:''}${maps}${cd?`<span class="cd ${cd.past?'past':''}">${esc(cd.t)}</span>`:''}</div></div></div>
    ${peeking&&!camperId?`<div class="peekbar"><span>Awak tengah tengok je.</span><button class="btn pri" type="button" id="peekJoin">Join trip</button></div>`:''}`;
}
function renderStats(){
  if(!trip||$('pTrip').hidden)return;
  const all=[...items.values()],has=all.filter(i=>i.who?.some(id=>campers.has(id))).length;
  const ing=[...meals.values()].flatMap(m=>m.ing||[]),ingHas=ing.filter(g=>campers.has(g.who)).length;
  const planned=new Set([...meals.values()].map(m=>m.day+'|'+m.slot)).size;
  const bar=(a,b)=>`<i><u style="width:${b?Math.round(a/b*100):0}%"></u></i>`;
  $('tStats').innerHTML=`
      <div class="stat"><b>${has}/${all.length}</b><span>barang ada orang bawa</span>${bar(has,all.length)}</div>
      <div class="stat"><b>${planned}</b><span>waktu makan dirancang · ${ingHas}/${ing.length} bahan</span>${bar(ingHas,ing.length)}</div>
      <div class="stat"><b>${campers.size}</b><span>camper</span></div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('#hShare'))shareSheet();if(e.target.closest('#peekJoin')){show('pJoin');renderJoin()}});

function setTab(t){tab=t;for(const k of ['Barang','Menu','Campers'])$('tab'+k).hidden=k!==t;
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t))}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{setTab(b.dataset.tab);const y=$('tHead').offsetHeight-10;if(window.scrollY>y)window.scrollTo({top:y})}));
function setSeg(s){seg=s;document.querySelectorAll('[data-seg]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.seg===s));$('segKongsi').hidden=s!=='kongsi';$('segBeg').hidden=s!=='beg'}
document.querySelectorAll('[data-seg]').forEach(b=>b.addEventListener('click',()=>setSeg(b.dataset.seg)));

/* ---------- barang ---------- */
$('aiCat').innerHTML=CATS.map(c=>`<option>${esc(c)}</option>`).join('');
function needMe(){if(camperId&&campers.has(camperId))return true;flash('Join trip dulu');peeking=false;show('pJoin');renderJoin();return false}
const catOf=i=>CATS.includes(i.cat)?i.cat:'Lain-lain';
function renderItems(){
  if(!trip)return;
  const all=sortBy(items,(a,b)=>CATS.indexOf(catOf(a))-CATS.indexOf(catOf(b))||byTs(a,b));
  const taken=i=>i.who?.some(id=>campers.has(id));
  const open=all.filter(i=>!taken(i)).length,mineN=camperId?all.filter(i=>i.who?.includes(camperId)).length:0;
  $('itemFilters').innerHTML=[['all','Semua',all.length],['open','Belum ada orang',open],['mine','Saya bawa',mineN]].map(([k,l,n])=>`<button type="button" class="chip" data-f="${k}" aria-pressed="${filter===k}">${l} <span style="opacity:.6">${n}</span></button>`).join('');
  let arr=all;if(filter==='open')arr=arr.filter(i=>!taken(i));if(filter==='mine')arr=arr.filter(i=>i.who?.includes(camperId));
  if(!arr.length){$('itemList').innerHTML=`<div class="card empty" style="margin-top:14px">${all.length?(filter==='open'?'Semua barang dah ada orang bawa. Mantap!':'Awak belum pilih apa-apa. Tekan bulatan + pada barang.'):'Belum ada barang. Tambah di atas.'}</div>`;return}
  $('itemList').innerHTML=CATS.map(c=>[c,arr.filter(i=>catOf(i)===c)]).filter(([,a])=>a.length)
    .map(([c,a])=>`<div class="grp"><h3><span>${esc(c)}</span><span>${a.filter(taken).length}/${a.length}</span></h3><div class="list">${a.map(itemRow).join('')}</div></div>`).join('');
}
function itemRow(i){
  const who=(i.who||[]).filter(id=>campers.has(id)),isMine=camperId&&who.includes(camperId);
  let btn;
  if(isMine)btn=`<button type="button" class="claim mine taken" data-claim="${esc(i.id)}" aria-label="Batal bawa ${esc(i.name)}">${av(camperId,1)}<span class="tick">✓</span></button>`;
  else if(who.length)btn=`<button type="button" class="claim taken" data-claim="${esc(i.id)}" aria-label="Saya pun bawa ${esc(i.name)}">${av(who[0],1)}</button>`;
  else btn=`<button type="button" class="claim" data-claim="${esc(i.id)}" aria-label="Saya bawa ${esc(i.name)}">+</button>`;
  return `<div class="it"><button type="button" class="tx" data-edit="${esc(i.id)}"><span class="nm">${esc(i.name)}${i.qty>1?` <span class="mut">×${esc(i.qty)}</span>`:''}</span>
   <span class="sub">${who.length?`<span class="who">${who.map(id=>esc(cName(id))).join(', ')}</span>`:'<span class="none">Belum ada orang bawa</span>'}${i.note?` · ${esc(i.note)}`:''}</span></button>${btn}</div>`;
}
$('itemFilters').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;if(b.dataset.f==='mine'&&!needMe())return;filter=b.dataset.f;renderItems()});
$('itemList').addEventListener('click',e=>{
  const c=e.target.closest('[data-claim]');
  if(c){if(!guard()||!needMe())return;const it=items.get(c.dataset.claim);if(!it)return;const who=[...(it.who||[])],k=who.indexOf(camperId);
    if(k>=0)who.splice(k,1);else who.push(camperId);saveItem({...it,who});if(k<0)flash('✓ '+it.name+' masuk senarai awak');return}
  const ed=e.target.closest('[data-edit]');if(ed){if(needMe())itemSheet(ed.dataset.edit)}
});
$('addItem').addEventListener('submit',e=>{e.preventDefault();if(!guard()||!needMe())return;const n=$('aiName').value.trim();if(!n)return;
  saveItem({id:uid(),name:n,cat:$('aiCat').value,qty:1,who:[],note:'',ts:Date.now()});$('aiName').value='';$('aiName').focus()});

/* beg saya */
function renderBag(){
  if(!trip)return;
  const all=sortBy(bag,(a,b)=>(a.done-b.done)||byTs(a,b)),done=all.filter(b=>b.done).length;
  $('bagList').innerHTML=all.length?`<div class="grp" style="margin-top:6px"><h3><span>Dalam beg</span><span>${done}/${all.length} dah packing</span></h3><div class="list">${all.map(b=>`<div class="it ${b.done?'done':''}"><button type="button" class="chk ${b.done?'on':''}" data-bagt="${esc(b.id)}" aria-label="Tanda ${esc(b.name)}">${b.done?'✓':''}</button><span class="tx"><span class="nm">${esc(b.name)}</span></span><button type="button" class="x" data-bagx="${esc(b.id)}" aria-label="Buang ${esc(b.name)}">×</button></div>`).join('')}</div></div>`:'<div class="card empty">Beg masih kosong. Tekan cadangan di bawah untuk mula.</div>';
  const have=new Set(all.map(b=>b.name.toLowerCase()));
  $('bagSug').innerHTML=BAG_SUG.filter(s=>!have.has(s.toLowerCase())).map(s=>`<button type="button" class="chip sug" data-bags="${esc(s)}">+ ${esc(s)}</button>`).join('')||'<span class="mut sm">Semua cadangan dah ditambah.</span>';
}
$('bagList').addEventListener('click',e=>{const t=e.target.closest('[data-bagt]');if(t){const b=bag.get(t.dataset.bagt);if(b)saveBag({...b,done:!b.done});return}
  const x=e.target.closest('[data-bagx]');if(x){const b=bag.get(x.dataset.bagx);delBag(x.dataset.bagx);if(b)flash(`"${b.name}" dibuang`,()=>saveBag(b))}});
$('bagSug').addEventListener('click',e=>{const s=e.target.closest('[data-bags]');if(s)saveBag({id:uid(),name:s.dataset.bags,done:false,ts:Date.now()})});
$('addBag').addEventListener('submit',e=>{e.preventDefault();const n=$('abName').value.trim();if(!n)return;saveBag({id:uid(),name:n,done:false,ts:Date.now()});$('abName').value=''});

/* ---------- menu ---------- */
const mealsSorted=()=>sortBy(meals,(a,b)=>a.day-b.day||SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)||byTs(a,b));
const allIng=()=>mealsSorted().flatMap(m=>(m.ing||[]).map((g,i)=>({...g,i,meal:m})));
const nDays=()=>{let n=tripDays(trip);meals.forEach(m=>{if(m.day>n)n=m.day});return n};
const mealLabel=m=>`Hari ${m.day}, ${String(m.slot).toLowerCase()}`;
function buyBtn(m,g,i){const w=campers.has(g.who)?g.who:'';
  if(w&&w===camperId)return `<button type="button" class="mini on" data-buy="${i}" data-mid="${esc(m.id)}">✓ Saya beli</button>`;
  if(w)return `<span class="person">${av(w)}<span class="clip">${esc(cName(w))}</span></span>`;
  return `<button type="button" class="mini" data-buy="${i}" data-mid="${esc(m.id)}">Saya beli</button>`}
function renderMenu(){
  if(!trip)return;
  const n=nDays();if(day!=='shop'&&day>n)day=1;
  $('dayBar').innerHTML=Array.from({length:n},(_,k)=>{const cnt=[...meals.values()].filter(m=>m.day===k+1).length;
    return `<button type="button" class="chip" data-day="${k+1}" aria-pressed="${day===k+1}">Hari ${k+1}<small>${esc(dayLabel(k+1)||cnt+' menu')}</small></button>`}).join('')
    +`<button type="button" class="chip" data-day="shop" aria-pressed="${day==='shop'}">🛒 Bahan<small>semua hari</small></button>`;
  if(day==='shop'){
    const g=allIng();
    if(!g.length){$('menuBody').innerHTML='<div class="card empty" style="margin-top:10px">Belum ada bahan. Tambah bahan dalam setiap menu.</div>';return}
    const open=g.filter(x=>!campers.has(x.who)).length;
    $('menuBody').innerHTML=`<div class="row" style="justify-content:space-between;margin:10px 4px"><span class="sm">${g.length} bahan · ${open?`<b style="color:var(--warn)">${open} belum ada orang beli</b>`:'semua dah ada orang beli'}</span><button type="button" class="mini" id="copyShop">Copy senarai</button></div>
      <div class="meal ing">${g.map(x=>`<div><span class="grow">${esc(x.name)} ${x.qty?`<span class="mut">${esc(x.qty)}</span>`:''}<br><span class="mut sm">${esc(x.meal.dish)} · ${esc(mealLabel(x.meal))}</span></span>${buyBtn(x.meal,x,x.i)}</div>`).join('')}</div>`;
    return}
  const dm=mealsSorted().filter(m=>m.day===day);let h='';
  for(const s of SLOTS){const list=dm.filter(m=>m.slot===s);
    if(!list.length){h+=`<div class="slotempty"><span><b class="slot">${esc(s)}</b> · belum ada menu</span><button type="button" class="mini" data-new="${esc(s)}">+ Menu</button></div>`;continue}
    for(const m of list){const cook=(m.cook||[]).filter(id=>campers.has(id)),ing=m.ing||[],iCook=camperId&&cook.includes(camperId);
      h+=`<div class="meal" data-id="${esc(m.id)}"><div class="mh"><span class="slot">${esc(m.slot)}</span><button type="button" class="mini lite" data-medit>Edit</button></div>
       <div class="dish">${esc(m.dish)}</div>
       <div class="row sm">🍳 ${cook.length?cook.map(id=>`<span class="person">${av(id)}<span class="clip">${esc(cName(id))}</span></span>`).join(''):'<span style="color:var(--warn);font-weight:700">Belum ada tukang masak</span>'}
         <button type="button" class="mini ${iCook?'on':''}" data-cook>${iCook?'✓ Saya masak':'Saya masak'}</button></div>
       ${ing.length?`<div class="ing">${ing.map((g,i)=>`<div><span class="grow">${esc(g.name)} ${g.qty?`<span class="mut">${esc(g.qty)}</span>`:''}</span>${buyBtn(m,g,i)}</div>`).join('')}</div>`:'<div class="mut sm">Belum ada bahan. Tekan Edit untuk tambah.</div>'}</div>`}}
  $('menuBody').innerHTML=h+`<button type="button" class="btn ghost block" data-new="" style="margin-top:12px">+ Tambah menu Hari ${day}</button>`;
}
$('dayBar').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;day=b.dataset.day==='shop'?'shop':+b.dataset.day;renderMenu()});
$('menuBody').addEventListener('click',e=>{const t=e.target;
  if(t.id==='copyShop'){copy(shopText());return}
  const nb=t.closest('[data-new]');if(nb){if(guard()&&needMe())mealSheet(null,nb.dataset.new);return}
  const bb=t.closest('[data-buy]');
  if(bb){if(!guard()||!needMe())return;const m=meals.get(bb.dataset.mid),i=+bb.dataset.buy;if(!m||!m.ing?.[i])return;const ing=m.ing.map(x=>({...x}));ing[i].who=ing[i].who===camperId?'':camperId;saveMeal({...m,ing});return}
  const card=t.closest('.meal[data-id]');if(!card)return;const m=meals.get(card.dataset.id);if(!m)return;
  if(t.closest('[data-cook]')){if(!guard()||!needMe())return;const c=[...(m.cook||[])],k=c.indexOf(camperId);if(k>=0)c.splice(k,1);else c.push(camperId);saveMeal({...m,cook:c})}
  else if(t.closest('[data-medit]')){if(needMe())mealSheet(m.id)}
});

/* ---------- campers & money ---------- */
function tasksOf(id){return {its:sortBy(items,byTs).filter(i=>i.who?.includes(id)),ck:mealsSorted().filter(m=>m.cook?.includes(id)),by:allIng().filter(g=>g.who===id)}}
function renderCampers(){
  if(!trip)return;
  $('campList').innerHTML=sortBy(campers,byTs).map(c=>{const t=tasksOf(c.id);return `<button type="button" class="cc" data-camper="${esc(c.id)}">${av(c.id,1)}<span class="nm">${esc(c.name)}</span>
    <span class="row" style="gap:4px">${c.id===camperId?'<span class="tag">Awak</span>':''}${c.uid&&c.uid===trip.owner?'<span class="tag alt">Ketua</span>':''}${!c.uid?'<span class="tag alt">Tiada akaun</span>':''}</span>
    <span class="mut sm">${t.its.length} barang · ${t.ck.length} masak · ${t.by.length} bahan</span></button>`}).join('')
    +(camperId?`<button type="button" class="cc addc" id="addCamper"><span style="font-size:28px;line-height:1">+</span>Tambah camper<span class="sm" style="font-weight:500">kawan lama atau nama sahaja</span></button>`:'');
  $('editTrip').hidden=!isOwner();
  $('leaveTrip').textContent=isOwner()?'Padam trip ni':'Keluar dari trip ni';
  $('leaveTrip').hidden=!camperId;
}
$('campList').addEventListener('click',e=>{if(e.target.closest('#addCamper')){if(guard())addCamperSheet();return}const b=e.target.closest('[data-camper]');if(b)camperSheet(b.dataset.camper)});
const rm=n=>'RM'+(Math.round(n*100)/100).toFixed(2).replace(/\.00$/,'');
function balances(){const b=new Map([...campers.keys()].map(k=>[k,0]));let total=0;
  for(const x of exps.values()){const a=+x.amt||0;if(!a||!campers.has(x.paid))continue;total+=a;let sp=(x.split||[]).filter(id=>campers.has(id));if(!sp.length)sp=[...campers.keys()];
    b.set(x.paid,b.get(x.paid)+a);sp.forEach(id=>b.set(id,b.get(id)-a/sp.length))}
  const cr=[...b].filter(([,v])=>v>0.005).sort((a,b)=>b[1]-a[1]),dr=[...b].filter(([,v])=>v<-0.005).map(([k,v])=>[k,-v]).sort((a,b)=>b[1]-a[1]),moves=[];
  let i=0,j=0;while(i<dr.length&&j<cr.length){const m=Math.min(dr[i][1],cr[j][1]);moves.push([dr[i][0],cr[j][0],m]);dr[i][1]-=m;cr[j][1]-=m;if(dr[i][1]<0.005)i++;if(cr[j][1]<0.005)j++}
  return {b,total,moves}}
function renderMoney(){
  if(!trip)return;
  const {b,total,moves}=balances(),list=sortBy(exps,(a,b)=>b.ts-a.ts),n=campers.size||1,inT=camperId&&campers.has(camperId),myBal=inT?b.get(camperId)||0:0;
  $('money').innerHTML=`<div class="money"><div class="card"><span class="mut sm">Jumlah belanja</span><b>${rm(total)}</b><span class="mut sm">≈ ${rm(total/n)} seorang</span></div>
    <div class="card"><span class="mut sm">${inT?'Baki awak':'Camper'}</span><b style="color:${myBal<-0.005?'var(--bad)':myBal>0.005?'var(--ok)':'inherit'}">${inT?(myBal<-0.005?'−'+rm(-myBal):rm(myBal)):campers.size}</b><span class="mut sm">${inT?(myBal<-0.005?'awak kena bayar':myBal>0.005?'orang kena bayar awak':'langsai'):'orang'}</span></div></div>
    ${moves.length?`<div class="grp"><h3><span>Siapa bayar siapa</span></h3><div class="list settle">${moves.map(([f,t,a])=>`<div>${av(f)}<b class="clip">${esc(cName(f))}</b><span class="mut">→</span>${av(t)}<b class="clip grow">${esc(cName(t))}</b><span class="amt">${rm(a)}</span></div>`).join('')}</div></div>`:''}
    ${list.length?`<div class="grp"><h3><span>Senarai belanja</span><span>${list.length}</span></h3><div class="list">${list.map(x=>`<div class="it"><button type="button" class="tx" data-exp="${esc(x.id)}"><span class="nm">${esc(x.desc)}</span><span class="sub">Dibayar oleh <span class="who">${esc(cName(x.paid))}</span>${x.split?.length?' · '+x.split.length+' orang kongsi':' · semua kongsi'}</span></button><span class="amt" style="padding-right:6px">${rm(+x.amt||0)}</span></div>`).join('')}</div></div>`
      :'<div class="card empty" style="margin-top:10px">Belum ada belanja. Rekod sewa tapak, barang dapur atau minyak kereta, app kira siapa kena bayar siapa.</div>'}`;
}
$('money').addEventListener('click',e=>{const b=e.target.closest('[data-exp]');if(b&&needMe())expSheet(b.dataset.exp)});
$('addExp').addEventListener('click',()=>{if(guard()&&needMe())expSheet(null)});

/* share */
const tripLink=()=>`${APP_URL}#trip-${code}`;
function qrSvg(){if(!window.qrcode)return '';try{const q=window.qrcode(0,'M');q.addData(tripLink());q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){return ''}}
function renderShare(){if(trip&&code)$('shareCard').innerHTML=shareHtml()}
function shareHtml(){const svg=qrSvg();return `${svg?`<div class="qr">${svg}</div>`:''}<div class="mut sm">Kod trip</div><div class="code">${esc(code)}</div>
  <div class="mut sm" style="max-width:34ch">Kawan scan QR ni guna kamera, buka link, atau masukkan kod dalam <b>Join trip</b>.</div>
  <div class="row" style="justify-content:center">${navigator.share?'<button type="button" class="btn pri" data-native>Kongsi…</button>':''}<button type="button" class="btn ${navigator.share?'':'pri'}" data-copylink>Copy link</button><button type="button" class="btn" data-copyinv>Copy jemputan</button></div>
  <div class="mut sm" style="word-break:break-all">${esc(tripLink())}</div>`}
async function copy(t){try{await navigator.clipboard.writeText(t);flash('Dah copy')}catch(e){
  const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();
  try{document.execCommand('copy');flash('Dah copy')}catch(_){flash('Tak dapat copy')}a.remove()}}
const invite=()=>`⛺ Jom join trip "${trip.name}"${dateLine(trip)?' ('+dateLine(trip)+')':''}${trip.place?' di '+trip.place:''}!\nPilih barang yang awak nak bawa kat sini:\n${tripLink()}\nKod trip: ${code}`;
document.addEventListener('click',e=>{if(e.target.closest('[data-copylink]'))copy(tripLink());if(e.target.closest('[data-copyinv]'))copy(invite());
  if(e.target.closest('[data-native]'))navigator.share({title:trip.name,text:invite().replace(/\n?https?:\S+/,''),url:tripLink()}).catch(()=>{})});
$('copyWa').addEventListener('click',()=>copy(waText()));
$('editTrip').addEventListener('click',()=>{if(guard()&&isOwner())tripSheet()});
$('leaveTrip').addEventListener('click',()=>{
  if(isOwner()){openSheet(`<h2>Padam trip ni?</h2><div class="mut">Semua barang, menu, campers dan belanja dalam <b>${esc(trip.name)}</b> akan dipadam untuk semua orang. Tak boleh undo.</div>
    <label>Taip <b>PADAM</b> untuk sahkan<input id="sConfirm" autocomplete="off"></label>${foot('','Padam trip')}`,()=>{if(sv('sConfirm').toUpperCase()!=='PADAM'){flash('Taip PADAM untuk sahkan');return false}deleteTrip()});return}
  openSheet(`<h2>Keluar dari trip?</h2><div class="mut">Nama awak akan dibuang dari trip ni. Awak boleh join semula guna kod <b>${esc(code)}</b>.</div>${foot('','Keluar')}`,
    ()=>{db.batch([[tp('campers/'+me.uid),null],[`profiles/${me.uid}/trips/${code}`,null]],onErr);location.hash=''})});
function deleteTrip(){
  const c=code,ops=[];
  for(const x of campers.values())if(x.uid)ops.push([`profiles/${x.uid}/trips/${c}`,null]);
  for(const [col,m] of [['items',items],['meals',meals],['expenses',exps]])for(const id of m.keys())ops.push([`trips/${c}/${col}/${id}`,null]);
  for(const id of campers.keys())if(id!==me.uid)ops.push([`trips/${c}/campers/${id}`,null]);
  ops.push([`trips/${c}/campers/${me.uid}`,null],['trips/'+c,null]);
  db.batch(ops,onErr);tripCache.delete(c);location.hash='';flash('Trip dipadam');
}

function shopText(){const g=allIng();if(!g.length)return '';let t=`🛒 Bahan ${trip.name}\n\n`;const by=new Map();
  for(const x of g){const k=campers.has(x.who)?cName(x.who):'❓ Belum ada orang';if(!by.has(k))by.set(k,[]);by.get(k).push(x)}
  for(const [k,a] of by)t+=`*${k}*\n`+a.map(x=>`- ${x.name}${x.qty?' '+x.qty:''} (${x.meal.dish})`).join('\n')+'\n\n';return t.trim()}
function waText(){
  const names=a=>(a||[]).filter(id=>campers.has(id)).map(cName).join(', ');
  let t=`⛺ *${trip.name}*\n${[dateLine(trip),trip.place].filter(Boolean).join(' · ')}\n${tripLink()}\n\n*BARANG*\n`;
  for(const c of CATS){const a=sortBy(items,byTs).filter(i=>catOf(i)===c);if(!a.length)continue;t+=`_${c}_\n`+a.map(i=>`- ${i.name}${i.qty>1?' ×'+i.qty:''}: ${names(i.who)||'❓'}`).join('\n')+'\n'}
  const ms=mealsSorted();if(ms.length){t+=`\n*MENU*\n`;let d=0;for(const m of ms){if(m.day!==d){d=m.day;t+=`_Hari ${d}${dayLabel(d)?' · '+dayLabel(d):''}_\n`}t+=`- ${m.slot}: ${m.dish}${names(m.cook)?' (🍳 '+names(m.cook)+')':''}\n`}}
  const s=shopText();if(s)t+='\n'+s.replace(/^🛒 Bahan .*\n\n/,'*BAHAN*\n');
  const {moves}=balances();if(moves.length)t+=`\n\n*DUIT*\n`+moves.map(([f,to,a])=>`- ${cName(f)} → ${cName(to)}: ${rm(a)}`).join('\n');
  return t.trim()}

/* ---------- bottom sheets ---------- */
let sheetSubmit=null;
function openSheet(html,onSubmit){$('sheetForm').innerHTML='<div class="grab"></div>'+html;sheetSubmit=onSubmit;if(!$('sheet').open)$('sheet').showModal()}
$('sheetForm').addEventListener('submit',async e=>{e.preventDefault();if(!sheetSubmit){$('sheet').close();return}const ok=await sheetSubmit(e);if(ok!==false)$('sheet').close()});
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')||e.target.closest('[data-close]')){$('sheet').close();return}
  const t=e.target.closest('[data-tog]');if(t){if(t.hasAttribute('data-single'))t.parentElement.querySelectorAll('[data-tog]').forEach(x=>x!==t&&x.setAttribute('aria-pressed','false'));t.setAttribute('aria-pressed',t.getAttribute('aria-pressed')!=='true')}});
const picked=box=>[...$('sheetForm').querySelectorAll(`#${box} [data-tog][aria-pressed=true]`)].map(b=>b.dataset.tog);
const camperChips=(box,sel,single)=>`<div class="chips" id="${box}">${sortBy(campers,byTs).map(c=>`<button type="button" class="chip" data-tog="${esc(c.id)}" ${single?'data-single':''} aria-pressed="${sel.includes(c.id)}">${av(c.id)}<span class="clip">${esc(c.name)}</span></button>`).join('')||'<span class="mut sm">Belum ada camper.</span>'}</div>`;
const sv=id=>($(id)?.value||'').trim();
const foot=(delBtn,ok='Simpan')=>`<div class="foot">${delBtn?`<button type="button" class="btn del" id="sDel">${delBtn}</button>`:'<span></span>'}<div class="row"><button type="button" class="btn" data-close>Batal</button><button class="btn pri" type="submit">${ok}</button></div></div>`;

function itemSheet(id){const it=items.get(id);if(!it)return;
  openSheet(`<h2>Edit barang</h2>
   <label>Nama barang<input id="sName" required maxlength="60" value="${esc(it.name)}"></label>
   <div class="g2"><label>Kategori<select id="sCat">${CATS.map(c=>`<option ${c===catOf(it)?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Kuantiti<input id="sQty" type="number" min="1" max="99" value="${esc(it.qty||1)}"></label></div>
   <label>Nota<input id="sNote" maxlength="80" value="${esc(it.note||'')}" placeholder="cth. saiz besar, 2 tong"></label>
   <div><div class="lbl">Siapa bawa?</div>${camperChips('sWho',it.who||[])}</div>${foot('Padam barang')}`,
   ()=>{if(!guard())return false;const name=sv('sName');if(!name)return false;saveItem({...it,name,cat:sv('sCat'),qty:Math.max(1,+sv('sQty')||1),note:sv('sNote'),who:picked('sWho')})});
  $('sDel').onclick=()=>{if(!guard())return;$('sheet').close();items.delete(id);renderItems();renderStats();del(tp('items/'+id));flash(`"${it.name}" dipadam`,()=>saveItem(it))};
}

let mIng=[];
function mealSheet(id,slot){const m=id?meals.get(id):null,n=nDays(),d0=m?m.day:(day==='shop'?1:day);
  mIng=(m?.ing||[]).map(x=>({...x}));if(!mIng.length)mIng=[{name:'',qty:'',who:''}];
  openSheet(`<h2>${m?'Edit menu':'Menu baru'}</h2>
   <div class="g2"><label>Hari<select id="sDay">${Array.from({length:n},(_,k)=>`<option value="${k+1}" ${d0===k+1?'selected':''}>Hari ${k+1}${dayLabel(k+1)?' · '+esc(dayLabel(k+1)):''}</option>`).join('')}</select></label>
   <label>Waktu<select id="sSlot">${SLOTS.map(s=>`<option ${s===(m?m.slot:(slot||'Makan malam'))?'selected':''}>${s}</option>`).join('')}</select></label></div>
   <label>Menu<input id="sDish" required maxlength="80" value="${esc(m?.dish||'')}" placeholder="cth. Nasi lemak + ayam goreng"></label>
   <div><div class="lbl">Tukang masak</div>${camperChips('sCook',m?.cook||[])}</div>
   <div><div class="lbl">Bahan &amp; siapa beli</div><div id="sIng" style="display:grid;gap:8px"></div><button type="button" class="btn" id="sIngAdd" style="margin-top:8px">+ Bahan</button></div>${foot(m?'Padam menu':'')}`,
   ()=>{if(!guard())return false;const dish=sv('sDish');if(!dish)return false;readIng();const d=+sv('sDay');day=d;
     saveMeal({id:m?m.id:uid(),day:d,slot:sv('sSlot'),dish,cook:picked('sCook'),ing:mIng.filter(g=>g.name),ts:m?m.ts:Date.now()})});
  drawIng();
  $('sIngAdd').onclick=()=>{readIng();mIng.push({name:'',qty:'',who:''});drawIng();const r=$('sIng').querySelectorAll('.n');r[r.length-1].focus()};
  $('sIng').onclick=e=>{const x=e.target.closest('[data-x]');if(!x)return;readIng();mIng.splice(+x.dataset.x,1);drawIng()};
  $('sIng').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();$('sIngAdd').click()}};
  if(m)$('sDel').onclick=()=>{if(!guard())return;$('sheet').close();meals.delete(m.id);renderMenu();renderStats();del(tp('meals/'+m.id));flash(`"${m.dish}" dipadam`,()=>saveMeal(m))};
  if(!m)$('sDish').focus();
}
function readIng(){mIng=[...$('sIng').querySelectorAll('.ingrow')].map(r=>({name:r.querySelector('.n').value.trim(),qty:r.querySelector('.qq').value.trim(),who:r.querySelector('select').value}))}
function drawIng(){const cs=sortBy(campers,byTs);
  $('sIng').innerHTML=mIng.map((g,i)=>`<div class="ingrow"><input class="n" placeholder="Bahan, cth. beras" maxlength="60" value="${esc(g.name)}" aria-label="Nama bahan"><input class="qq" placeholder="2 kg" maxlength="20" value="${esc(g.qty)}" aria-label="Kuantiti">
   <select aria-label="Siapa beli"><option value="">Siapa beli?</option>${cs.map(c=>`<option value="${esc(c.id)}" ${c.id===g.who?'selected':''}>${esc(c.name)}</option>`).join('')}</select><button type="button" class="x" data-x="${i}" aria-label="Buang bahan">×</button></div>`).join('')}

function expSheet(id){const x=id?exps.get(id):null;
  openSheet(`<h2>${x?'Edit belanja':'Belanja baru'}</h2>
   <label>Untuk apa?<input id="sDesc" required maxlength="60" value="${esc(x?.desc||'')}" placeholder="cth. Sewa tapak, barang dapur"></label>
   <label>Jumlah (RM)<input id="sAmt" type="number" inputmode="decimal" min="0" step="0.01" required value="${esc(x?.amt??'')}"></label>
   <div><div class="lbl">Siapa bayar?</div>${camperChips('sPaid',[x?x.paid:(camperId||'')],1)}</div>
   <div><div class="lbl">Kongsi dengan siapa? <span style="font-weight:400">(kosong = semua)</span></div>${camperChips('sSplit',x?.split||[])}</div>${foot(x?'Padam':'')}`,
   ()=>{if(!guard())return false;const desc=sv('sDesc'),amt=Math.round(parseFloat(sv('sAmt'))*100)/100,paid=picked('sPaid')[0];
     if(!desc||!(amt>0)){flash('Isi untuk apa dan jumlah');return false}if(!paid){flash('Pilih siapa bayar');return false}
     saveExp({id:x?x.id:uid(),desc,amt,paid,split:picked('sSplit'),ts:x?x.ts:Date.now()})});
  if(x)$('sDel').onclick=()=>{if(!guard())return;$('sheet').close();exps.delete(x.id);renderMoney();del(tp('expenses/'+x.id));flash(`"${x.desc}" dipadam`,()=>saveExp(x))};
}

/* add camper: friends from earlier trips, or a name-only spot */
async function friendList(){
  const out=new Map();
  await Promise.all([...myTrips.keys()].filter(c=>c!==code).map(async c=>{const t=await loadTrip(c);
    for(const p of t?.campers||[])if(p.uid&&p.uid!==me.uid&&!campers.has(p.uid)&&!out.has(p.uid))out.set(p.uid,{uid:p.uid,name:p.name,photo:p.photo||'',color:p.color})}));
  return [...out.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
}
async function addCamperSheet(){
  openSheet(`<h2>Tambah camper</h2><div class="lbl">Kawan dari trip lepas</div><div id="sFriends" class="chips"><span class="mut sm">Mencari…</span></div>
   <div class="lbl" style="margin-top:6px">Kawan yang tak guna app</div>
   <div class="row"><input id="sCN" class="grow" maxlength="${NAME_MAX}" placeholder="Nama"><button type="submit" class="btn pri">Tambah</button></div>
   <div class="mut sm">Kawan baru yang ada akaun: hantar link atau QR trip (tab Campers → Ajak kawan).</div>
   <div class="foot"><span></span><button type="button" class="btn" data-close>Tutup</button></div>`,
   ()=>{const name=sv('sCN').slice(0,NAME_MAX);if(!name){flash('Masukkan nama');return false}if(!guard())return false;
     saveCamper({id:'n'+uid(),name,photo:'',color:freeColor(),uid:'',ts:Date.now()});flash(name+' ditambah')});
  const fr=await friendList();
  const box=$('sFriends');if(!box)return;
  box.innerHTML=fr.length?fr.map(f=>`<button type="button" class="chip" data-friend="${esc(f.uid)}">${avatar(f.name,f.color,f.photo)}<span class="clip">${esc(f.name)}</span> <span class="mut">+</span></button>`).join(''):'<span class="mut sm">Belum ada. Kawan yang pernah join trip dengan awak akan muncul di sini.</span>';
  box.onclick=e=>{const b=e.target.closest('[data-friend]');if(!b||!guard())return;const f=fr.find(x=>x.uid===b.dataset.friend);if(!f)return;
    const now=Date.now();
    db.batch([[tp('campers/'+f.uid),{name:f.name,photo:f.photo,color:freeColor(),uid:f.uid,ts:now}],[`profiles/${f.uid}/trips/${code}`,{ts:now,by:me.uid}]],onErr);
    campers.set(f.uid,{id:f.uid,name:f.name,photo:f.photo,color:freeColor(),uid:f.uid,ts:now});renderAll();
    b.remove();flash(f.name+' dimasukkan ke trip');};
}

function camperSheet(id){const c=campers.get(id);if(!c)return;
  const t=tasksOf(id),li=[...t.its.map(i=>`🎒 ${esc(i.name)}${i.qty>1?' ×'+esc(i.qty):''}`),...t.ck.map(m=>`🍳 Masak ${esc(m.dish)} <span class="mut">(${esc(mealLabel(m))})</span>`),...t.by.map(g=>`🛒 ${esc(g.name)}${g.qty?' '+esc(g.qty):''}`)];
  const self=id===me.uid,spot=!c.uid,canRename=self||(spot&&camperId),canRemove=!self&&camperId&&(isOwner()||spot);
  openSheet(`<div class="row">${av(id,1)}<h2 class="grow clip">${esc(c.name)}</h2>${self?'<span class="cd">Awak</span>':''}</div>
   ${c.uid&&!self?`<button type="button" class="btn ghost" id="sProfile">Lihat profile ${esc(c.name)}</button>`:''}
   <div class="lbl" style="margin:0">Dalam trip ni</div>
   ${li.length?`<div class="list">${li.map(x=>`<div class="it" style="min-height:48px"><span class="tx">${x}</span></div>`).join('')}</div>`:'<div class="card empty">Belum pilih apa-apa lagi.</div>'}
   ${canRename?`<label>${self?'Nama awak':'Tukar nama'}<input id="sCN" maxlength="${NAME_MAX}" value="${esc(c.name)}"></label>`:(c.uid?'<div class="mut sm">Cuma tuan punya akaun boleh tukar nama ni.</div>':'')}
   <div class="foot">${canRemove?'<button type="button" class="btn del" id="sDel">Buang dari trip</button>':'<span></span>'}<div class="row"><button type="button" class="btn" data-close>Tutup</button>${canRename?'<button class="btn pri" type="submit">Simpan</button>':''}</div></div>`,
   ()=>{if(!canRename)return;const name=sv('sCN').slice(0,NAME_MAX);if(!name||name===c.name)return;if(!guard())return false;
     if(self)renameMe(name);else saveCamper({...c,name})});
  const pb=$('sProfile');if(pb)pb.onclick=()=>profileSheet(c.uid,c);
  const d=$('sDel');if(d)d.onclick=()=>{if(!guard())return;$('sheet').close();
    const ops=[[tp('campers/'+id),null]];if(c.uid)ops.push([`profiles/${c.uid}/trips/${code}`,null]);
    campers.delete(id);renderAll();db.batch(ops,onErr);flash(`${c.name} dibuang dari trip`)};
}
async function profileSheet(u,fallback){
  openSheet(`<div class="row">${avatar(fallback?.name,fallback?.color,fallback?.photo,1)}<div class="grow"><h2 class="clip" id="pName">${esc(fallback?.name||'')}</h2><div class="mut sm" id="pCount">…</div></div></div>
   <div class="lbl" style="margin:0">Trip</div><div id="pTrips" class="trips"><div class="load" style="padding:20px">Memuatkan…</div></div>
   <div class="foot"><span></span><button type="button" class="btn" data-close>Tutup</button></div>`,null);
  try{
    const [p,ts]=await Promise.all([db.doc('profiles/'+u).get(),db.collection(`profiles/${u}/trips`).get()]);
    if(!$('pTrips'))return;
    if(p.exists)$('pName').textContent=p.data().name||fallback?.name||'';
    const codes=ts.docs.map(d=>d.id);
    const trips=(await Promise.all(codes.map(loadTrip))).filter(t=>t&&!t.missing).sort((a,b)=>(b.start||'').localeCompare(a.start||''));
    $('pCount').textContent=trips.length+' trip';
    $('pTrips').innerHTML=trips.map(t=>tripCard(t.code,t)).join('')||'<div class="mut sm">Tiada trip.</div>';
    $('pTrips').onclick=e=>{const b=e.target.closest('[data-open]');if(b){$('sheet').close();location.hash='trip-'+b.dataset.open}};
  }catch(e){if($('pTrips'))$('pTrips').innerHTML='<div class="mut sm">Tak dapat muat profile.</div>'}
}

function tripSheet(){const t=trip;
  openSheet(`<h2>Edit trip</h2>
   <label>Nama trip<input id="sTN" required maxlength="50" value="${esc(t.name)}"></label>
   <label>Lokasi<input id="sTP" maxlength="60" value="${esc(t.place||'')}"></label>
   <div class="g2"><label>Tarikh pergi<input id="sTS" type="date" value="${esc(t.start||'')}"></label><label>Tarikh balik<input id="sTE" type="date" value="${esc(t.end||'')}"></label></div>
   <label>Bilangan hari (kalau tiada tarikh)<input id="sTD" type="number" min="1" max="14" value="${esc(t.days||3)}"></label>${foot('')}`,
   ()=>{if(!guard())return false;const name=sv('sTN');if(!name)return false;const s=sv('sTS');let e=sv('sTE');if(s&&(!e||e<s))e=s;
     const nt={...trip,name,place:sv('sTP'),start:s,end:e,days:Math.min(14,Math.max(1,+sv('sTD')||3))};trip=nt;renderAll();put('trips/'+code,nt)});
}
function shareSheet(){if(!trip)return;openSheet(`<h2 style="text-align:center">Ajak geng ke ${esc(trip.name)}</h2><div class="share" style="padding:0">${shareHtml()}</div><div class="foot"><span></span><button type="button" class="btn" data-close>Tutup</button></div>`,null)}

/* ---------- install (PWA) ---------- */
let deferredPrompt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function drawInstall(){$('installBox').hidden=standalone()||ls.get('camp.noinstall',false)||!(deferredPrompt||isIOS)}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;drawInstall()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;drawInstall()});
$('installBtn').addEventListener('click',async()=>{
  if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice.catch(()=>{});deferredPrompt=null;drawInstall();return}
  openSheet(`<h2>Pasang di iPhone / iPad</h2><ol style="margin:0;padding-left:20px;line-height:1.9"><li>Buka page ni dalam <b>Safari</b></li><li>Tekan butang <b>Share</b> (kotak dengan anak panah ke atas)</li><li>Pilih <b>Add to Home Screen</b></li><li>Tekan <b>Add</b></li></ol><div class="foot"><span></span><button type="button" class="btn pri" data-close>OK</button></div>`,null)});
$('installX').addEventListener('click',()=>{ls.set('camp.noinstall',true);drawInstall()});
drawInstall();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

/* ---------- boot ---------- */
show('pLogin');$('loginBtn').disabled=true;$('loginSub').textContent='Memuatkan…';
(async()=>{
  const r=await initDB();db=r.db;auth=r.auth;$('loginBtn').disabled=false;showLogin();
  if(r.db.mode==='local'){$('demoBar').hidden=false;$('demoBar').textContent=r.error?'Tak dapat sambung ke server, guna mod peranti ni sahaja buat sementara.':'Mod demo: data disimpan dalam peranti ni sahaja.'}
  if(auth.redirectError&&auth.redirectError.code!=='auth/no-auth-event')$('loginMsg').textContent='Tak dapat log masuk. Cuba lagi.';
  auth.onChange(u=>{onUser(u)});
})();
