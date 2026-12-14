// Load the other modules with the same ?v= this file was loaded with (set in index.html).
const V=new URL(import.meta.url).search;
const [{initDB},{t,lang,setLang,locale,starter,bagIdeas,gearIdeas,applyStatic}]=await Promise.all([import('./db.js'+V),import('./i18n.js'+V)]);
const APP_URL=location.origin+location.pathname;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from({length:6},()=>ABC[Math.floor(Math.random()*ABC.length)]).join('');
const COLORS=['#e07a5f','#3d8bbf','#f2b84b','#8e6cb8','#2a9d8f','#d1495b','#6a994e','#4f6d9a','#c97b2a','#b5838d'];
// Categories and meal times are stored as fixed keys so only their labels change language.
const CATS=['common','kitchen','food','other'];
const OLD_CAT={'Kongsi / common area':'common','Dapur & masak':'kitchen','Makanan & minuman':'food','Lain-lain':'other'};
const SLOTS=['breakfast','lunch','tea','dinner','supper'];
const OLD_SLOT={'Sarapan':'breakfast','Makan tengah hari':'lunch','Minum petang':'tea','Makan malam':'dinner','Supper':'supper'};
const catOf=i=>CATS.includes(i.cat)?i.cat:(OLD_CAT[i.cat]||'other');
const slotOf=m=>SLOTS.includes(m.slot)?m.slot:(OLD_SLOT[m.slot]||'dinner');
const catL=c=>t('cat.'+c),slotL=s=>t('slot.'+s);
const NAME_MAX=24,MSG_MAX=1000;
// Achievements, worked out from a person's own camping history.
const BADGES=[
  {id:'first',icon:'tent',k:'camped',n:1},{id:'certified',icon:'award',k:'camped',n:3},{id:'veteran',icon:'mountain',k:'camped',n:10},
  {id:'leader',icon:'compass',k:'led',n:1},{id:'cooker',icon:'chef',k:'cooked',n:5},{id:'provider',icon:'backpack',k:'brought',n:20},
  {id:'runner',icon:'cart',k:'bought',n:10},{id:'banker',icon:'wallet',k:'paid',n:5},{id:'squad',icon:'users',k:'mates',n:10},
  {id:'longhaul',icon:'sunrise',k:'longest',n:4},{id:'stargazer',icon:'star',k:'nights',n:10}];
const badge=id=>BADGES.find(b=>b.id===id);

/* ---------- scene: every camper is a tent ---------- */
// Hero art: a sunny valley with layered green hills, pines, the campers' tents and a fire.
let sceneN=0; // unique gradient ids: the same trip can be drawn on a hidden page too
// Cover art: a calm daytime valley with the crew's tents grouped around one campfire.
// It sits in its own rounded card; titles go below it, never on top.
function scene(tents,id){
  const g='g'+(++sceneN),n=Math.min(tents.length,8),off=[-30,30,-62,62,-94,94,-126,126];
  const tent=(x,c,k)=>`<g transform="translate(${200+x} 132) scale(${k<2?1:k<4?.9:.8})"><path d="M-18 0 L0-28 L18 0Z" fill="${esc(c)}"/><path d="M0-28 L-6 0 H6Z" fill="rgba(0,0,0,.22)"/></g>`;
  const pine=(x,y,h,c)=>`<path d="M${x} ${y} l${h*.3}-${h} ${h*.3} ${h}z" fill="${c}"/>`;
  return `<svg class="scene" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe2f0"/><stop offset="1" stop-color="#eef7e8"/></linearGradient></defs>
  <rect width="400" height="150" fill="url(#${g})"/><circle cx="318" cy="38" r="15" fill="#ffe7a0"/><circle cx="318" cy="38" r="24" fill="#ffe7a0" opacity=".35"/>
  <path d="M0 96 L60 60 L104 84 L162 44 L214 86 L262 62 L310 90 L360 56 L400 80 V150 H0Z" fill="#b5d8b4"/>
  <path d="M0 112 Q80 92 160 108 T320 102 T400 100 V150 H0Z" fill="#7fb58a"/>
  <g>${pine(14,128,34,'#3f7f55')}${pine(40,130,24,'#3f7f55')}${pine(352,126,38,'#3f7f55')}${pine(378,130,26,'#3f7f55')}</g>
  <path d="M0 128 Q100 118 200 124 T400 122 V150 H0Z" fill="#4f9663"/>
  <path d="M0 140 Q120 134 220 139 T400 137 V150 H0Z" fill="#3d7f52"/>
  ${tents.slice(0,n).map((c,i)=>({c,i,x:off[i]})).sort((p,q)=>Math.abs(q.x)-Math.abs(p.x)).map(o=>tent(o.x,o.c,o.i)).join('')}
  <g transform="translate(200 135)"><path d="M-8 0 L8-3 M-8-3 L8 0" stroke="#6b4426" stroke-width="3" stroke-linecap="round"/><path d="M0-19 C7-11 6-5 0-2 C-6-5-7-11 0-19Z" fill="#ff8a3a"/><path d="M0-11 C3-7 3-4 0-3 C-3-4-3-7 0-11Z" fill="#ffd66b"/></g>
  </svg>`;
}

// A trip or profile can have its own cover photo; otherwise the drawing.
// Line icons (24x24 strokes) used across the app instead of emoji.
const ICONS={tent:'<path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  backpack:'<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M8 10h8M8 18h8M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
  lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  pot:'<path d="M2 12h20M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M4 8l16-4M8.86 6.78l-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8"/>',
  cup:'<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
  sunrise:'<path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  utensils:'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  car:'<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  crown:'<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zM5 20h14"/>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  cart:'<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  award:'<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  mountain:'<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  compass:'<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>',
  chef:'<path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.46.32-.84.73-1.04a4 4 0 0 0-2.14-7.59 5 5 0 0 0-9.18 0 4 4 0 0 0-2.14 7.59c.41.2.73.58.73 1.04V20a1 1 0 0 0 1 1Z"/><path d="M6 17h12"/>',
  wallet:'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  star:'<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  chat:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  image:'<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  undo:'<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  waves:'<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  dice:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
  pray:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4M21 5h-4"/>',
  film:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4"/>',
  fish:'<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5M16 17.93a9.77 9.77 0 0 1 0-11.86M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>',
  bed:'<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
  dot:'<circle cx="12" cy="12" r="4"/>',
  check:'<path d="M20 6 9 17l-5-5"/>'};
const ic=(n,cls='')=>ICONS[n]?`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`:'';
// a plan activity icon: one of ours, or what someone typed in older versions
const ACT_ICONS=['pin','waves','dice','pray','film','mountain','flame','fish','tent','car','bed','utensils','star','users'];
// activities saved by older versions carry an emoji; show the matching line icon instead
const OLD_ICO={'📍':'pin','🏞️':'waves','🏞':'waves','🎲':'dice','🕌':'pray','🎬':'film','🥾':'mountain','🔥':'flame','🎣':'fish','⛺':'tent','🚗':'car','😴':'bed'};
const actIco=k=>ICONS[k]?ic(k):OLD_ICO[k]?ic(OLD_ICO[k]):ic('dot');
const BRAND='<span class="brand jcb"><span class="blogo" aria-hidden="true"><svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3.5 21 14 3\"/><path d=\"M20.5 21 10 3\"/><path d=\"M15.5 21 12 15l-3.5 6\"/><path d=\"M2 21h20\"/></svg></span>Jom Camping</span>';
const coverArt=(cover,tents,id)=>safeImg(cover)?`<img class="coverimg" src="${esc(cover)}" alt="">`:scene(tents,id);

/* ---------- state ---------- */
let db=null,auth=null,me=null /* {uid,name,photo} from Google */,profile=null,profileChecked=false,ready=false;
let myTrips=new Map(),tripsReady=false;      // code -> {ts}
let code=null,trip=null,items=new Map(),meals=new Map(),campers=new Map(),exps=new Map(),bag=new Map(),msgs=new Map(),plan=new Map(),checks=new Map(),vouches=new Map(),camperId=null;
let tab='Barang',seg='kongsi',filter='all',gcat='common',day=1,unsubs=[],userUnsubs=[],chatUnsub=null,pendingShare=false;
let cSel=new Set(),cExtra=[],cInit=false;

const sortBy=(m,f)=>[...m.values()].sort(f);
const byTs=(a,b)=>(a.ts||0)-(b.ts||0);
const cName=id=>campers.get(id)?.name||'?';
const safeImg=u=>/^https:\/\//.test(u||'')||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u||'')?u:'';
const avatar=(name,color,photo,size)=>{const p=safeImg(photo),cls='av'+(size===1?' lg':size===2?' xl':'');
  return p?`<img class="${cls}" src="${esc(p)}" alt="" referrerpolicy="no-referrer" loading="lazy">`
    :`<span class="${cls}" style="--c:${esc(color||'#888')}">${esc((String(name||'?')[0]||'?').toUpperCase())}</span>`};
const av=(id,lg)=>{const c=campers.get(id);return avatar(c?.name,c?.color,c?.photo,lg?1:0)};
const isOwner=()=>!!(trip&&me&&trip.owner===me.uid);
const parseD=s=>{if(!s)return null;const [y,m,d]=String(s).split('-').map(Number);return y?new Date(y,m-1,d):null};
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const fmtD=(d,o)=>d.toLocaleDateString(locale(),o||{day:'numeric',month:'short'});
function tripDays(tr){const s=parseD(tr?.start),e=parseD(tr?.end);if(s&&e&&e>=s)return Math.min(14,Math.round((e-s)/864e5)+1);return tr?.days||3}
function dateLine(tr){const s=parseD(tr?.start),e=parseD(tr?.end);if(!s)return '';if(!e||+e===+s)return fmtD(s,{weekday:'short',day:'numeric',month:'short',year:'numeric'});return fmtD(s)+' – '+fmtD(e,{day:'numeric',month:'short',year:'numeric'})}
function countdown(tr){const s=parseD(tr?.start);if(!s)return null;const e=parseD(tr.end)||s,n=today(),d=Math.round((s-n)/864e5);
  if(d>1)return {t:t('cd.in',{n:d})};if(d===1)return {t:t('cd.tomorrow')};if(n<=e)return {t:+s===+e?t('cd.today'):t('cd.dayOf',{n:Math.round((n-s)/864e5)+1})};return {t:t('cd.past'),past:1}}
function dayLabel(k){const s=parseD(trip?.start);if(!s)return '';const d=new Date(s);d.setDate(d.getDate()+k-1);return fmtD(d,{weekday:'short',day:'numeric',month:'short'})}

/* ---------- toast ---------- */
let tt,undoFn=null;
function flash(msg,undo){$('toastTxt').textContent=msg;undoFn=undo||null;$('toastBtn').hidden=!undo;$('toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('show'),4000)}
$('toastBtn').addEventListener('click',()=>{if(undoFn)undoFn();undoFn=null;$('toast').classList.remove('show')});

/* ---------- writes ---------- */
function guard(){if(!db||!me){flash(t('err.connecting'));return false}return true}
const onErr=e=>{const c=e&&e.code;if(c==='permission-denied')flash(t('err.denied'));else if(c==='resource-exhausted')flash(t('err.quota'));else flash(t('err.save'))};
// Writes apply locally at once (works offline at the campsite) and sync when there is signal.
/* ---------- camp check-in (proof of camping) ---------- */
// A trip counts as camped when you checked in with GPS during the trip dates and at least one
// other camper checked in near you (or a crewmate who is verified vouches for you).
const GRACE=4*864e5,NEAR=1000;
const dkey=ms=>{const d=new Date(ms);return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
const skey=s=>s?Number(String(s).replace(/-/g,''))||0:0;
const tsMs=v=>v&&typeof v.toMillis==='function'?v.toMillis():typeof v==='number'?v:null;
function geoD(a,b){const r=x=>x*Math.PI/180,dl=r(b.lat-a.lat),dn=r(b.lng-a.lng);
  const h=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dn/2)**2;return 2*6371e3*Math.asin(Math.min(1,Math.sqrt(h)))}
// uid -> 'gps' (verified), 'vouch' (verified by a crewmate), 'alone' (checked in, nobody near yet)
function verify(tr,cs,cks,vs){
  const s=skey(tr?.start),e=skey(tr?.end||tr?.start),ok=new Map(),res=new Map();
  if(!s)return res;
  for(const c of cks){const at=c.at,st=tsMs(c.st),u=c.uid||c.id;
    if(typeof at!=='number'||typeof c.lat!=='number'||typeof c.lng!=='number')continue;
    const k=dkey(at);if(k<s||k>e)continue;
    if(st!=null&&(st<at-6e5||st>at+GRACE))continue;   // the server's time has to agree with the phone's
    ok.set(u,c)}
  const solo=cs.filter(c=>c.uid).length<=1;
  for(const [u,c] of ok){const near=[...ok].some(([v,d])=>v!==u&&geoD(c,d)<=NEAR+Math.min((c.acc||0)+(d.acc||0),NEAR));
    res.set(u,near||solo?'gps':'alone')}
  for(const v of vs)if(res.get(v.by)==='gps'&&res.get(v.to)!=='gps')res.set(v.to,'vouch');
  return res}
const isVer=x=>x==='gps'||x==='vouch';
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

/* ---------- language ---------- */
const langSwitch=()=>`<div class="langsw" role="group" aria-label="${esc(t('lang.label'))}"><button type="button" class="chip" data-lang="en" aria-pressed="${lang()==='en'}">English</button><button type="button" class="chip" data-lang="ms" aria-pressed="${lang()==='ms'}">Bahasa Melayu</button></div>`;
function drawLangs(){document.querySelectorAll('.langslot').forEach(el=>{el.innerHTML=langSwitch()})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b||b.dataset.lang===lang())return;setLang(b.dataset.lang);relabel()});
function relabel(){
  applyStatic();drawLangs();renderItems();
  // starter suggestions follow the language; picks already typed by hand stay
  cSel.clear();cInit=false;cExtra.forEach(n=>cSel.add(n));
  if(!$('pLogin').hidden)showLogin();
  else if(!$('pName').hidden)drawNamePreview();
  else if(!$('pHome').hidden)renderHome();
  else if(!$('pCreate').hidden)openCreate();
  else if(!$('pProfile').hidden){openProfile(prUid);if($('sheet').open&&setState){setState.name=sv('sMyName')||setState.name;settingsSheet(true)}}
  else if(trip)renderAll();
}

/* ---------- routing ---------- */
const PAGES=['pLogin','pName','pHome','pProfile','pCreate','pJoin','pTrip'];
function show(p){for(const id of PAGES)$(id).hidden=id!==p;
  const main=p==='pHome'||(p==='pProfile'&&prUid===me?.uid);$('mainDock').hidden=!main;
  document.querySelectorAll('[data-main]').forEach(b=>b.setAttribute('aria-selected',(b.dataset.main==='home'&&p==='pHome')||(b.dataset.main==='me'&&p==='pProfile')));
  document.body.classList.toggle('chatting',p==='pTrip'&&tab==='Chat');
  window.scrollTo(0,0)}
const needsName=()=>profileChecked&&!profile?.named;
function route(){
  if(!ready)return;
  if(!me){closeTrip();showLogin();return}
  if(needsName()){closeTrip();showName();return}
  const h=location.hash||'';
  const m=h.match(/^#trip-([A-Za-z0-9]{6})$/);
  if(m){openTrip(m[1].toUpperCase());return}
  closeTrip();
  if(h==='#new'||h==='#baru'){openCreate();return}
  if(h==='#me'){openProfile(me.uid);return}
  const u=h.match(/^#u-([A-Za-z0-9_-]{1,128})$/);
  if(u){openProfile(u[1]);return}
  show('pHome');renderHome();
}
let inAppNav=0; // hash changes made inside the app; 0 means we were opened straight on this page
window.addEventListener('hashchange',()=>{inAppNav++;route()});
document.addEventListener('click',e=>{if(e.target.closest('[data-home]')){if($('sheet').open)$('sheet').close();location.hash=''}
  const mb=e.target.closest('[data-main]');if(mb)location.hash=mb.dataset.main==='me'?'me':''});

/* ---------- login ---------- */
$('loginHero').insertAdjacentHTML('beforeend','<div class="cover">'+scene(['#e4572e','#f2a541','#2e86ab','#7b2cbf','#17a398'],'login')+'</div>');
function showLogin(){
  show('pLogin');drawLangs();
  const invited=/^#trip-/.test(location.hash);
  $('loginTitle').textContent=t(invited?'login.invitedTitle':'login.title');
  $('loginSub').textContent=t(invited?'login.invitedSub':'login.sub');
}
$('loginBtn').addEventListener('click',async()=>{
  if(!auth)return;$('loginMsg').textContent='';$('loginBtn').disabled=true;
  try{await auth.signIn()}catch(e){
    const c=e&&e.code;
    $('loginMsg').textContent=c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'?'':
      c==='auth/unauthorized-domain'?t('login.err.domain'):c==='auth/operation-not-allowed'?t('login.err.off'):t('login.err.other')}
  $('loginBtn').disabled=false;
});

/* ---------- first sign-in: pick a name ---------- */
$('nameHero').insertAdjacentHTML('beforeend','<div class="cover">'+scene(['#17a398','#f2a541','#e4572e'],'name')+'</div>');
function showName(){
  show('pName');drawLangs();
  $('nmPhotoRow').hidden=!safeImg(me.photo);
  drawNamePreview();
}
function drawNamePreview(){const n=$('nmInput').value.trim()||'?';$('nmAv').innerHTML=avatar(n,COLORS[0],$('nmPhoto').checked?me?.photo:'',2)}
$('nmInput').addEventListener('input',drawNamePreview);$('nmPhoto').addEventListener('change',drawNamePreview);
$('nameForm').addEventListener('submit',e=>{e.preventDefault();if(!guard())return;
  const n=$('nmInput').value.trim().slice(0,NAME_MAX);if(!n){$('nmInput').focus();return}
  updateMe({name:n,photoMode:$('nmPhoto').checked&&safeImg(me.photo)?'google':'none',named:true},true);
  $('nmInput').value='';flash(t('name.welcome',{name:n}));route()});

/* ---------- account & profile doc ---------- */
async function onUser(u){
  userUnsubs.forEach(f=>{try{f()}catch(e){}});userUnsubs=[];myTrips=new Map();tripsReady=false;profile=null;profileChecked=false;tripCache.clear();
  me=u;
  if(!u){ready=true;route();return}
  try{const s=await db.doc('profiles/'+u.uid).get();profile=s.exists?s.data():null;profileChecked=true;
    // keep the Google photo fresh, unless the person chose not to show it
    if(profile?.named&&photoMode(profile)==='google'&&u.photo&&profile.photo!==u.photo){profile={...profile,photo:u.photo};put('profiles/'+u.uid,profile)}
  }catch(e){}
  userUnsubs.push(db.doc('profiles/'+u.uid).onSnapshot(s=>{
    if(s.exists){profile=s.data();profileChecked=true}else if(!s.metadata?.fromCache){profile=null;profileChecked=true}
    drawMe();if(!$('pName').hidden&&!needsName())route()},()=>{}));
  userUnsubs.push(db.collection(`profiles/${u.uid}/trips`).onSnapshot(s=>{
    myTrips=new Map(s.docs.map(d=>[d.id,d.data()]));const first=!tripsReady;tripsReady=true;if(!$('pHome').hidden)renderHome();schedulePub(first?0:4000)},()=>{}));
  ready=true;route();
}
const myName=()=>(profile?.name||me?.name||'Camper').slice(0,NAME_MAX);
// Profile picture: 'google' (Google photo), 'custom' (uploaded, kept small on the profile) or 'none' (initial letter).
const photoMode=p=>p?.photoMode||(p?.usePhoto===false?'none':'google');
const myPhoto=()=>profile?.photo||'';
function drawMe(){} // profile lives in the bottom tab bar only
// Change my name / photo everywhere: profile + my camper entry in each trip I am in.
function updateMe(patch,quiet){
  const p={...(profile||{}),...patch},mode=photoMode(p);
  profile={...p,photoMode:mode,usePhoto:mode!=='none',pic:mode==='custom'?(p.pic||''):'',photo:mode==='custom'?(p.pic||''):mode==='google'?(me.photo||''):'',ts:profile?.ts||Date.now()};
  profileChecked=true;put('profiles/'+me.uid,profile);drawMe();
  const n=myName(),ph=myPhoto();
  for(const c of myTrips.keys()){
    if(c===code&&campers.has(me.uid)){saveCamper({...campers.get(me.uid),name:n,photo:ph});continue}
    db.doc(`trips/${c}/campers/${me.uid}`).get().then(s=>{if(s.exists&&(s.data().name!==n||s.data().photo!==ph))put(`trips/${c}/campers/${me.uid}`,{...s.data(),name:n,photo:ph})}).catch(()=>{});
  }
  tripCache.clear();
  if(!quiet)flash(t('pr.saved'));
}

/* ---------- home ---------- */
const tripCache=new Map(),lastMsg=new Map(); // code -> newest chat message {uid, ts}
async function loadTrip(c){
  if(tripCache.has(c))return tripCache.get(c);
  try{const [s,cs]=await Promise.all([db.doc('trips/'+c).get(),db.collection(`trips/${c}/campers`).get()]);
    const v=s.exists?{...s.data(),code:c,tents:cs.docs.map(d=>d.data().color),campers:cs.docs.map(d=>({id:d.id,...d.data()}))}:{missing:1,code:c};
    tripCache.set(c,v);return v}catch(e){return null}
}
const unread=c=>{const m=lastMsg.get(c);return !!m&&m.uid!==me?.uid&&(m.ts||0)>ls.get('camp.seen.'+c,0)};
function tripCard(c,tr,locked){const cd=tr&&countdown(tr);
  const inner=`<div class="pic">${coverArt(tr?.cover,tr?.tents||[],'h'+esc(c))}${!locked&&unread(c)?`<span class="tdot" title="${esc(t('home.newMsg'))}" aria-label="${esc(t('home.newMsg'))}"></span>`:''}</div>
    <div class="tx"><h3 class="wrapname">${esc(tr?.name||c)}</h3><div class="mut sm">${esc([dateLine(tr),tr?.place].filter(Boolean).join(' · ')||t('code.n',{code:c}))}</div>${cd?`<span class="cd ${cd.past?'past':''}">${esc(cd.t)}</span>`:''}${tr?.ver?`<span class="vchip">✓ ${esc(t('ck.verified'))}</span>`:''}${locked?`<span class="mut sm lock">${ic('lock')} ${esc(t('pr.private'))}</span>`:''}</div>`;
  return locked?`<div class="tcard">${inner}</div>`:`<button type="button" class="tcard" data-open="${esc(c)}">${inner}</button>`}
// Home is about now and next: the trip happening now (or the next one) with what still needs doing,
// big New trip / Join buttons, then other trips coming up. Past trips live in the profile.
const gearOpenCache=new Map();
function tripPhase(tr){const s=parseD(tr?.start),e=parseD(tr?.end)||s,n=today();if(!s)return 'nodate';if(n<s)return 'soon';if(n<=e)return 'now';return 'past'}
async function renderHome(){
  drawMe();
  $('homeHi').textContent=t('home.hi',{n:myName()});
  const codes=[...myTrips.keys()];
  const draw=()=>{
    const live=codes.map(c=>[c,tripCache.get(c)]).filter(([c,tr])=>tr&&!tr.missing);
    const by=p=>live.filter(([c,tr])=>tripPhase(tr)===p);
    const now=by('now').sort((a,b)=>(a[1].start||'').localeCompare(b[1].start||''));
    const soon=by('soon').sort((a,b)=>(a[1].start||'').localeCompare(b[1].start||''));
    const nodate=by('nodate').sort((a,b)=>(myTrips.get(b[0])?.ts||0)-(myTrips.get(a[0])?.ts||0));
    const past=by('past');
    const order=[...now,...soon,...nodate],feat=order[0];
    $('nowCard').innerHTML=feat?nowCard(feat[0],feat[1]):!codes.length?`<div class="card empty nowempty"><h3>${esc(t('home.emptyTitle'))}</h3><div class="mut sm">${esc(t('home.empty'))}</div></div>`
      :live.length?`<div class="card empty nowempty"><div class="mut">${esc(t('home.noNext'))}</div></div>`:'';
    const rest=order.slice(1);
    $('upHead').hidden=!rest.length;$('tripCount').textContent=rest.length?String(rest.length):'';
    $('tripList').innerHTML=rest.map(([c,tr])=>tripCard(c,{...tr,ver:myVer.get(c)})).join('');
    $('pastHint').innerHTML=past.length?`<a class="pasthint" href="#me">${esc(t('home.pastHint',{n:past.length}))} →</a>`:'';
    if(feat)loadGearOpen(feat[0]);
  };
  if(codes.some(c=>tripCache.has(c)))draw();else if(codes.length)$('nowCard').innerHTML=`<div class="load">${esc(t('login.loading'))}</div>`;else draw();
  await Promise.all(codes.map(loadTrip));
  draw();
  // newest chat message of each trip, for the unread dot (one read per trip)
  await Promise.all(codes.filter(c=>!tripCache.get(c)?.missing).map(async c=>{try{const m=await db.collection(`trips/${c}/messages`).latest('ts');if(m)lastMsg.set(c,{uid:m.uid,ts:m.ts});else lastMsg.delete(c)}catch(e){}}));
  // a trip the leader deleted: drop it from my list
  for(const c of codes)if(tripCache.get(c)?.missing)del(`profiles/${me.uid}/trips/${c}`);
  if(!$('pHome').hidden)draw();
}
// how many shared items nobody is bringing yet, for the featured trip (one read, cached a minute)
async function loadGearOpen(c){
  const g=gearOpenCache.get(c);if(g&&Date.now()-g.at<6e4)return;
  gearOpenCache.set(c,{n:g?.n,at:Date.now()});
  try{const s=await db.collection(`trips/${c}/items`).get();const n=s.docs.filter(d=>!(d.data().who||[]).length).length;
    gearOpenCache.set(c,{n,total:s.docs.length,at:Date.now()});
    const el=document.querySelector(`#nowCard [data-gear="${c}"]`);if(el)el.outerHTML=gearPill(c)}catch(e){}}
function gearPill(c){const g=gearOpenCache.get(c);if(!g||g.n==null||!g.total)return `<span data-gear="${esc(c)}"></span>`;
  return g.n?`<span class="npill warn" data-gear="${esc(c)}">${ic('backpack')} ${esc(t('now.gearOpen',{n:g.n}))}</span>`:`<span class="npill ok" data-gear="${esc(c)}">✓ ${esc(t('now.allGear'))}</span>`}
function nowCard(c,tr){const cd=countdown(tr),ph=tripPhase(tr),ver=myVer.get(c);
  const ck=ph==='now'?(ver?`<span class="npill ok">✓ ${esc(t('ck.verified'))}</span>`:`<button type="button" class="btn pri nck" data-nowck="${esc(c)}">${ic('pin')} ${esc(t('ck.btn'))}</button>`):'';
  return `<div class="nowcard">
    <button type="button" class="nowpic" data-open="${esc(c)}" aria-label="${esc(tr.name)}">${coverArt(tr.cover,tr.tents||[],'n'+esc(c))}</button>
    <div class="nowtx">
      <div class="nowk">${esc(ph==='now'?(cd?.t||''):t('now.next')+(cd?' · '+cd.t:''))}</div>
      <button type="button" class="nowname" data-open="${esc(c)}"><h3 class="wrapname">${esc(tr.name)}</h3></button>
      <div class="mut sm">${esc([dateLine(tr),tr.place].filter(Boolean).join(' · '))}</div>
      <div class="npills">${gearPill(c)}${unread(c)?`<span class="npill info">${ic('chat')} ${esc(t('home.newMsg'))}</span>`:''}</div>
      <div class="nowacts">${ck}<button type="button" class="btn" data-open="${esc(c)}">${esc(t('now.open'))} →</button></div>
    </div></div>`}
let pendingCk=false;
document.addEventListener('click',e=>{const b=e.target.closest('[data-nowck]');if(b){pendingCk=true;location.hash='trip-'+b.dataset.nowck}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){if($('sheet').open)$('sheet').close();location.hash='trip-'+b.dataset.open}});
$('goCreate').addEventListener('click',()=>{location.hash='new'});
$('goJoin').addEventListener('click',()=>{$('joinForm').hidden=!$('joinForm').hidden;if(!$('joinForm').hidden)$('joinCode').focus()});
$('joinForm').addEventListener('submit',e=>{e.preventDefault();const v=$('joinCode').value.trim().toUpperCase();
  const m=v.match(/TRIP-([A-Z0-9]{6})/)||v.match(/^([A-Z0-9]{6})$/);
  if(!m){$('joinMsg').textContent=t('home.joinBad');return}
  $('joinMsg').textContent='';$('joinCode').value='';location.hash='trip-'+m[1]});

/* ---------- profile page ---------- */
let prUid=null,prSeq=0;
// What other people see about me lives on my profile doc ("pub"): trip names, places,
// dates and totals, but never trip codes, so nobody can open a trip from a profile.
async function loadFull(c){
  try{const [s,...q]=await Promise.all([db.doc('trips/'+c).get(),...['campers','items','meals','expenses','checkins','vouches'].map(k=>db.collection(`trips/${c}/${k}`).get().catch(()=>({docs:[]})))]);
    if(!s.exists)return null;const m=x=>x.docs.map(d=>({id:d.id,...d.data()}));
    return {code:c,trip:s.data(),campers:m(q[0]),items:m(q[1]),meals:m(q[2]),exps:m(q[3]),cks:m(q[4]),vs:m(q[5])}}catch(e){return null}}
async function computeMine(){
  const all=(await Promise.all([...myTrips.keys()].map(loadFull))).filter(Boolean),n=today(),id=me.uid,mates=new Set(),trips=[];
  const st={camped:0,upcoming:0,unver:0,nights:0,led:0,cooked:0,brought:0,bought:0,paid:0,mates:0,longest:0};myVer=new Map();
  for(const d of all){const tr=d.trip,s=parseD(tr.start),days=tripDays(tr),ver=isVer(verify(tr,d.campers,d.cks,d.vs).get(id));
    myVer.set(d.code,ver);
    // only finished trips go on my public profile: upcoming or ongoing ones would tell people when I'm away and where
    const ended=s&&(parseD(tr.end)||s)<n;
    if(ended)trips.push({n:String(tr.name||'').slice(0,50),p:String(tr.place||'').slice(0,60),s:tr.start||'',e:tr.end||'',k:d.campers.length,lead:tr.owner===id,v:ver?1:0});
    if(s&&s>n){st.upcoming++;continue}
    // only trips proven with a check-in count towards stats and badges
    if(!ver){if(s)st.unver++;continue}
    if(s){st.camped++;st.nights+=Math.max(0,days-1);st.longest=Math.max(st.longest,days);if(tr.owner===id)st.led++;
      d.campers.forEach(x=>{if(x.uid&&x.uid!==id)mates.add(x.uid)})}
    st.brought+=d.items.filter(i=>i.who?.includes(id)).length;
    st.cooked+=d.meals.filter(m=>m.cook?.includes(id)).length;
    st.bought+=d.meals.reduce((a,m)=>a+(m.ing||[]).filter(g=>g.who===id).length,0);
    st.paid+=d.exps.filter(x=>x.paid===id&&x.kind!=='pay').length}
  st.mates=mates.size;
  trips.sort((a,b)=>(b.s||'').localeCompare(a.s||''));
  return {stats:st,trips:trips.slice(0,60),earned:BADGES.filter(b=>st[b.k]>=b.n).map(b=>b.id)};
}
let pubBusy=null,pubTimer,myVer=new Map();
// Only once my trip list has loaded, or an empty list would wipe my stats.
function syncPub(){
  if(!tripsReady)return Promise.resolve(null);
  if(pubBusy)return pubBusy;
  pubBusy=(async()=>{try{const pub=await computeMine();
    if(profile?.named&&JSON.stringify(pub)!==JSON.stringify(profile.pub||null)){profile={...profile,pub};put('profiles/'+me.uid,profile)}
    if(me&&prUid===me.uid&&!$('pProfile').hidden)renderProfile(true,profile,pub);
    if(!$('pHome').hidden)renderHome();
    return pub}catch(e){return null}finally{pubBusy=null}})();
  return pubBusy}
function schedulePub(ms=4000){clearTimeout(pubTimer);pubTimer=setTimeout(()=>{if(me&&profile?.named)syncPub()},ms)}

async function openProfile(u){
  prUid=u;const seq=++prSeq,own=u===me.uid;show('pProfile');
  if(own){renderProfile(true,profile,null);syncPub();return}
  $('prHero').innerHTML=`<div class="in"><div class="top"><button class="ibtn" type="button" id="prBack" aria-label="${esc(t('trip.back'))}">←</button></div></div>`;
  $('prBody').innerHTML=`<div class="load">${esc(t('pr.loading'))}</div>`;
  try{const s=await db.doc('profiles/'+u).get();if(seq!==prSeq)return;
    if(!s.exists||!s.data().name){$('prBody').innerHTML=`<div class="card empty">${esc(t('pr.notFound'))}</div>`;return}
    renderProfile(false,s.data(),null)}
  catch(e){if(seq===prSeq)$('prBody').innerHTML=`<div class="card empty">${esc(t('pr.fail'))}</div>`}
}
function renderProfile(own,p,fresh){
  const pub=fresh||p?.pub||{},st=pub.stats||{},earned=new Set(pub.earned||[]),shown=(p?.show||[]).filter(x=>earned.has(x)&&badge(x));
  const name=own?myName():p?.name||'?',photo=own?myPhoto():p?.photo;
  const trips=pub.trips||[],tents=trips.slice(0,9).map((x,i)=>COLORS[i%COLORS.length]);
  $('prHero').innerHTML=`<div class="hbar">${own?BRAND:''}${own?`<button class="ibtn" type="button" id="prSet" aria-label="${esc(t('pr.settings'))}" title="${esc(t('pr.settings'))}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>`:`<button class="ibtn" type="button" id="prBack" aria-label="${esc(t('trip.back'))}">←</button>`}${own?'':BRAND+'<span class="hsp"></span>'}</div><div class="in">
    <div class="cover">${coverArt(own?profile?.cover:p?.cover,tents.length?tents:[COLORS[0]],'pr')}</div>
    <div class="who">${avatar(name,COLORS[0],photo,2)}<div class="grow"><h1 class="wrapname">${esc(name)}</h1>
      ${shown.length?`<div class="titles">${shown.map(x=>`<span class="title">${ic(badge(x).icon)} ${esc(t('b.'+x))}</span>`).join('')}</div>`:''}</div></div></div>`;
  const num=(v,l)=>`<div class="stat"><b>${esc(v??0)}</b><span>${esc(l)}</span></div>`;
  let h=`<div class="stats">${num(st.camped,t('pr.camped'))}${num(st.nights,t('pr.nights'))}${num(own?st.upcoming:st.led,own?t('pr.upcoming'):t('pr.led'))}</div>`;
  h+=`<div class="vnote mut sm">✓ ${esc(t(own&&st.unver?'ck.prUnver':'ck.prNote',{n:st.unver||0}))}</div>`;
  // achievements: a row of small icons; tap one for its name, rule and progress
  const list=own?BADGES:shown.map(badge);prStats=st;prEarned=earned;prOwn=own;
  h+=`<div class="sect"><div class="row"><h2>${esc(t('pr.badges'))}</h2>${own?`<span class="mut sm">${earned.size}/${BADGES.length}</span>`:''}</div>
    ${list.length?`<div class="bicons">${list.map(b=>{const got=earned.has(b.id),on=shown.includes(b.id);
      return `<button type="button" class="bic${got?' got':''}${own&&on?' on':''}" data-bdg="${b.id}" title="${esc(t('b.'+b.id))}" aria-label="${esc(t('b.'+b.id))}">${ic(b.icon)}</button>`}).join('')}</div>`
      :`<div class="mut sm" style="margin-top:6px">${esc(t('pr.noBadgesShown'))}</div>`}</div>`;
  // trip history: what others see on my profile (mine can be opened)
  {h+=`<div class="sect"><div class="row"><h2>${esc(t('pr.trips'))}</h2><span class="mut sm">${esc(t('trips.n',{n:own?myTrips.size:trips.length}))}</span></div><div class="trips" id="prTrips">`;
  if(own){const codes=[...myTrips.keys()].sort((a,b)=>(tripCache.get(b)?.start||'').localeCompare(tripCache.get(a)?.start||''));
    h+=codes.filter(c=>!tripCache.get(c)?.missing).map(c=>tripCard(c,{...tripCache.get(c),ver:myVer.get(c)})).join('')||`<div class="card empty">${esc(t('pr.noTrips'))}</div>`}
  else h+=trips.map((x,i)=>tripCard('p'+i,{name:x.n,place:x.p,start:x.s,end:x.e,ver:!!x.v,tents:Array.from({length:Math.min(x.k||1,9)},(_,k)=>COLORS[k%COLORS.length])},true)).join('')||`<div class="card empty">${esc(t('pr.noTrips'))}</div>`;
  h+='</div></div>'}
  $('prBody').innerHTML=h;drawLangs();
  if(own){Promise.all([...myTrips.keys()].filter(c=>!tripCache.has(c)).map(loadTrip)).then(r=>{if(r.some(Boolean)&&prUid===me.uid&&!$('pProfile').hidden)renderProfile(true,profile,fresh)})}
}
let prStats={},prEarned=new Set(),prOwn=false;
function badgeSheet(id){const b=badge(id);if(!b)return;const got=prEarned.has(id),on=(profile?.show||[]).includes(id),v=Math.min(prStats[b.k]||0,b.n);
  openSheet(`<div class="bsheet"><span class="bic big${got?' got':''}">${ic(b.icon)}</span><h2>${esc(t('b.'+id))}</h2><div class="mut">${esc(t('bd.'+id,{n:b.n}))}</div>
    ${prOwn&&!got?`<div class="bprog"><i><u style="width:${Math.round(v/b.n*100)}%"></u></i><span class="mut sm">${esc(t('pr.locked',{a:v,b:b.n}))}</span></div>`:''}
    ${prOwn&&got?`<button type="button" class="btn ${on?'':'pri'}" id="sShowB">${esc(t(on?'pr.shown':'pr.show'))}</button>`:''}</div>${closeFoot()}`,null);
  const sb=$('sShowB');if(sb)sb.onclick=()=>{if(!guard())return;const cur=(profile?.show||[]).filter(x=>x!==id);if(!on)cur.push(id);
    profile={...profile,show:cur};put('profiles/'+me.uid,profile);$('sheet').close();renderProfile(true,profile,null)};
}
$('pProfile').addEventListener('click',async e=>{
  if(e.target.closest('#prBack')){if(inAppNav>0)history.back();else location.hash='';return}
  const bi=e.target.closest('[data-bdg]');if(bi){badgeSheet(bi.dataset.bdg);return}
  if(e.target.closest('#prSet'))settingsSheet();
});

/* photo editor: pick a photo, drag it into place, zoom, and crop it on the phone */
const pickFile=()=>new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>res(i.files&&i.files[0]||null);i.click()});
function cropSheet(file,{aspect,outW,round,title,maxLen},done,back){
  const url=URL.createObjectURL(file),img=new Image();
  img.onerror=()=>{URL.revokeObjectURL(url);flash(t('set.bad'));back&&back()};
  img.onload=()=>{
    openSheet(`<h2>${esc(title)}</h2><div class="mut sm" style="margin-top:-6px">${esc(t('crop.hint'))}</div>
      <div class="crop${round?' round':''}" id="cFrame" style="aspect-ratio:${aspect}"><img id="cImg" src="${url}" alt="" draggable="false"></div>
      <label class="zoomrow">${ic('search')}<input id="cZoom" type="range" min="1" max="3" step="0.01" value="1" aria-label="${esc(t('crop.zoom'))}"></label>
      <div class="foot"><span></span><div class="row"><button type="button" class="btn" id="cBack">${esc(t('sheet.cancel'))}</button><button class="btn pri" type="submit">${esc(t('crop.use'))}</button></div></div>`,
      ()=>{const c=document.createElement('canvas'),outH=Math.round(outW/aspect);c.width=outW;c.height=outH;
        c.getContext('2d').drawImage(img,-st.x/st.s,-st.y/st.s,st.W/st.s,st.H/st.s,0,0,outW,outH);
        let q=.82,d=c.toDataURL('image/jpeg',q);while(d.length>maxLen&&q>.4){q-=.08;d=c.toDataURL('image/jpeg',q)}
        URL.revokeObjectURL(url);if(d.length>maxLen){flash(t('set.bad'));return false}
        setTimeout(()=>done(d));return false});
    const fr=$('cFrame'),im=$('cImg'),st={x:0,y:0,s:1,z:1,W:0,H:0};
    const clamp=()=>{const dw=img.naturalWidth*st.s,dh=img.naturalHeight*st.s;st.x=Math.min(0,Math.max(st.W-dw,st.x));st.y=Math.min(0,Math.max(st.H-dh,st.y))};
    const draw=()=>{im.style.width=img.naturalWidth*st.s+'px';im.style.height=img.naturalHeight*st.s+'px';im.style.transform=`translate(${st.x}px,${st.y}px)`};
    const zoomTo=z=>{const cx=(st.W/2-st.x)/st.s,cy=(st.H/2-st.y)/st.s;st.z=z;st.s=Math.max(st.W/img.naturalWidth,st.H/img.naturalHeight)*z;st.x=st.W/2-cx*st.s;st.y=st.H/2-cy*st.s;clamp();draw()};
    requestAnimationFrame(()=>{st.W=fr.clientWidth;st.H=fr.clientHeight;st.s=Math.max(st.W/img.naturalWidth,st.H/img.naturalHeight);
      st.x=(st.W-img.naturalWidth*st.s)/2;st.y=(st.H-img.naturalHeight*st.s)/2;draw()});
    let drag=null;
    fr.onpointerdown=e=>{drag={px:e.clientX,py:e.clientY,x:st.x,y:st.y};fr.setPointerCapture(e.pointerId)};
    fr.onpointermove=e=>{if(!drag)return;st.x=drag.x+e.clientX-drag.px;st.y=drag.y+e.clientY-drag.py;clamp();draw()};
    fr.onpointerup=fr.onpointercancel=()=>{drag=null};
    $('cZoom').oninput=e=>zoomTo(+e.target.value);
    $('cBack').onclick=()=>{URL.revokeObjectURL(url);back?back():$('sheet').close()};
  };
  img.src=url;
}
const COVER={trip:{aspect:2.4,outW:1080,maxLen:260000},me:{aspect:3,outW:1080,maxLen:220000}};
async function tripCover(){if(!guard()||!isOwner())return;const f=await pickFile();if(!f)return;
  cropSheet(f,{...COVER.trip,title:t('crop.cover')},d=>{const nt={...trip,cover:d};trip=nt;renderAll();put('trips/'+code,nt);$('sheet').close();flash(t('cover.saved'))})}

/* settings pop-up: picture, name, language, sign out */
let setState=null;
async function shrinkPic(file){ // centre-crop to a small square JPEG (~10 KB) so it fits on the profile doc
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
    const S=192,c=document.createElement('canvas'),k=Math.min(img.naturalWidth,img.naturalHeight);c.width=c.height=S;
    c.getContext('2d').drawImage(img,(img.naturalWidth-k)/2,(img.naturalHeight-k)/2,k,k,0,0,S,S);return c.toDataURL('image/jpeg',0.82)}
  finally{URL.revokeObjectURL(url)}}
function settingsSheet(keep){
  if(!keep)setState={mode:photoMode(profile),pic:profile?.pic||'',cover:profile?.cover||'',name:myName()};
  const st=setState,hasG=!!safeImg(me.photo),pic=st.mode==='custom'?st.pic:st.mode==='google'?me.photo:'';
  const opt=(m,l)=>`<button type="button" class="chip" data-pm="${m}" aria-pressed="${st.mode===m}">${esc(l)}</button>`;
  openSheet(`<h2>${esc(t('pr.settings'))}</h2>
   <div class="setpic"><div id="sAv">${avatar(st.name,COLORS[0],pic,2)}</div>
     <div><div class="lbl">${esc(t('set.photo'))}</div><div class="chips">${opt('custom',t('set.upload'))}${hasG?opt('google',t('set.google')):''}${opt('none',t('set.none'))}</div></div>
     <input type="file" id="sFile" accept="image/*" hidden></div>
   <div><div class="lbl">${esc(t('cover.label'))}</div><div class="setcover"><div class="cover">${coverArt(st.cover,[COLORS[0],COLORS[1],COLORS[2]],'set')}</div>
     <div class="chips"><button type="button" class="chip" id="sCov">${esc(t(st.cover?'cover.changeShort':'cover.upload'))}</button>${st.cover?`<button type="button" class="chip" id="sNoCov">${esc(t('cover.drawing'))}</button>`:''}</div></div></div>
   <label>${esc(t('name.label'))}<input id="sMyName" maxlength="${NAME_MAX}" value="${esc(st.name)}" required></label>
   <div class="mut sm" style="margin-top:-8px">${esc(t('pr.nameHint'))}</div>
   <div><div class="lbl">${esc(t('lang.label'))}</div><div class="langslot"></div></div>
   <div class="setlinks"><button type="button" class="linkbtn" data-privacy>${ic('lock')} ${esc(t('priv.link'))}</button><button type="button" class="linkbtn bad" id="sDelAcc">${esc(t('acc.del'))}</button></div>
   <div class="foot"><button type="button" class="btn del" id="sOut">${esc(t('pr.signOut'))}</button><div class="row"><button type="button" class="btn" data-close>${esc(t('sheet.cancel'))}</button><button class="btn pri" type="submit">${esc(t('sheet.save'))}</button></div></div>`,
   ()=>{if(!guard())return false;const n=sv('sMyName').slice(0,NAME_MAX);if(!n)return false;
     if(st.mode==='custom'&&!st.pic){flash(t('set.bad'));return false}
     updateMe({name:n,photoMode:st.mode,pic:st.mode==='custom'?st.pic:'',cover:st.cover||''});setState=null;renderProfile(true,profile,null)});
  drawLangs();
  const redraw=()=>{st.name=sv('sMyName')||st.name;settingsSheet(true)};
  $('sMyName').oninput=()=>{st.name=$('sMyName').value};
  $('sheetForm').querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{
    if(b.dataset.pm==='custom'){pickFile().then(f=>{if(!f)return;st.name=sv('sMyName')||st.name;
      cropSheet(f,{aspect:1,outW:256,round:true,maxLen:60000,title:t('crop.pic')},d=>{st.pic=d;st.mode='custom';settingsSheet(true)},()=>settingsSheet(true))});return}
    st.mode=b.dataset.pm;redraw()});
  $('sCov').onclick=()=>pickFile().then(f=>{if(!f)return;st.name=sv('sMyName')||st.name;
    cropSheet(f,{...COVER.me,title:t('crop.cover')},d=>{st.cover=d;settingsSheet(true)},()=>settingsSheet(true))});
  if($('sNoCov'))$('sNoCov').onclick=()=>{st.cover='';redraw()};
  $('sFile').onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;
    try{st.pic=await shrinkPic(f);st.mode='custom';redraw()}catch(_){flash(t('set.bad'))}};
  $('sOut').onclick=async()=>{$('sheet').close();setState=null;try{await auth.signOut()}catch(_){flash(t('pr.signOutFail'))}};
  $('sDelAcc').onclick=()=>{setState=null;delAccSheet()};
}

/* privacy note: shown from the sign-in card and from Settings */
function privacySheet(){
  const pts=['store','members','public','sell','maker','delete'].map(k=>`<li>${t('priv.'+k)}</li>`).join('');
  openSheet(`<h2>${esc(t('priv.title'))}</h2><ul class="privlist">${pts}</ul><div class="mut sm">${esc(t('priv.google'))}</div>${closeFoot()}`,null);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-privacy]'))privacySheet()});

/* delete my account: my data goes, trips I lead pass to another member (or go, if I'm alone) */
function delAccSheet(){
  const w=t('trip.deleteWord');
  openSheet(`<h2>${esc(t('acc.title'))}</h2><ul class="privlist">${['gone','lead','alone','others'].map(k=>`<li>${t('acc.'+k)}</li>`).join('')}</ul>
    <label>${t('trip.deleteType',{w:esc(w)})}<input id="sConfirm" autocomplete="off"></label>${foot('',t('acc.btn'))}`,
    ()=>{if(sv('sConfirm').toUpperCase()!==w){flash(t('trip.deleteNeed',{w}));return false}deleteAccount();});
}
async function deleteAccount(){
  const uid=me.uid;
  try{await auth.reauth()}catch(e){flash(t('acc.reauth'));return}   // must start straight from the tap (pop-up)
  flash(t('acc.working'));
  try{
    const ids=async p=>(await db.collection(p).get()).docs;
    const codes=(await ids(`profiles/${uid}/trips`)).map(d=>d.id);
    for(const c of codes){
      const ts=await db.doc('trips/'+c).get(),ops=[];
      if(ts.exists){const tr=ts.data(),cs=(await ids(`trips/${c}/campers`)).map(d=>({id:d.id,...d.data()}));
        const others=cs.filter(x=>x.uid&&x.uid!==uid).sort((a,b)=>(a.ts||0)-(b.ts||0)),mine=cs.some(x=>x.id===uid);
        if(tr.owner===uid&&!others.length){   // I'm the only account in it: the trip goes
          for(const col of ['items','meals','expenses','plan','messages','checkins','vouches'])for(const d of await ids(`trips/${c}/${col}`))ops.push([`trips/${c}/${col}/${d.id}`,null]);
          for(const x of cs)if(x.id!==uid)ops.push([`trips/${c}/campers/${x.id}`,null]);
          if(mine)ops.push([`trips/${c}/campers/${uid}`,null]);ops.push(['trips/'+c,null]);
        }else{
          if(tr.owner===uid)await db.commit([['trips/'+c,{...tr,owner:others[0].uid}]]);   // hand the trip over
          if(mine){for(const d of await ids(`trips/${c}/messages`))if(d.data().uid===uid)ops.push([`trips/${c}/messages/${d.id}`,null]);
            ops.push([`trips/${c}/checkins/${uid}`,null]);   // my location goes with my account
            for(const d of await ids(`trips/${c}/vouches`))if(d.data().by===uid)ops.push([`trips/${c}/vouches/${d.id}`,null]);
            ops.push([`trips/${c}/campers/${uid}`,null])}
        }}
      for(const d of await ids(`users/${uid}/bags/${c}/items`))ops.push([`users/${uid}/bags/${c}/items/${d.id}`,null]);
      ops.push([`profiles/${uid}/trips/${c}`,null]);
      await db.commit(ops);
    }
    await db.commit([[`profiles/${uid}`,null]]);
    await auth.deleteAccount();
  }catch(e){console.error(e);flash(t('acc.fail'))}
}

/* ---------- create ---------- */
function openCreate(){
  show('pCreate');
  if(!cInit){cInit=true;Object.values(starter()).flat().forEach(n=>cSel.add(n))}
  $('cPreview').innerHTML=scene([COLORS[0]],'prev');
  drawStarter();
}
const starterGroups=()=>[...Object.entries(starter()),['other',cExtra]].filter(([,a])=>a.length);
function drawStarter(){
  $('cStarter').innerHTML=starterGroups().map(([c,a])=>`<div class="row" style="justify-content:space-between;margin:6px 0"><h3>${esc(catL(c))}</h3><button type="button" class="mini lite" data-stall="${esc(c)}">${esc(t(a.every(n=>cSel.has(n))?'create.allOff':'create.allOn'))}</button></div><div class="chips">${a.map(n=>`<button type="button" class="chip" data-st="${esc(n)}" aria-pressed="${cSel.has(n)}">${cSel.has(n)?'✓ ':''}${esc(n)}</button>`).join('')}</div>`).join('');
  $('cCount').textContent=t('create.selected',{n:cSel.size});
}
$('cStarter').addEventListener('click',e=>{
  const all=e.target.closest('[data-stall]');
  if(all){const a=all.dataset.stall==='other'?cExtra:starter()[all.dataset.stall]||[];const on=a.every(n=>cSel.has(n));a.forEach(n=>on?cSel.delete(n):cSel.add(n));drawStarter();return}
  const b=e.target.closest('[data-st]');if(!b)return;const n=b.dataset.st;cSel.has(n)?cSel.delete(n):cSel.add(n);drawStarter()});
const addExtra=()=>{const n=$('cExtra').value.trim();if(n&&!cExtra.includes(n)){cExtra.push(n);cSel.add(n)}$('cExtra').value='';drawStarter()};
$('cExtraAdd').addEventListener('click',addExtra);
$('cExtra').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addExtra()}});
$('cStart').addEventListener('change',()=>{if(!$('cEnd').value||$('cEnd').value<$('cStart').value)$('cEnd').value=$('cStart').value});
$('createForm').addEventListener('submit',async e=>{e.preventDefault();if(!guard())return;
  const btn=$('cSubmit');btn.disabled=true;btn.textContent=t('create.busy');
  try{
    let c=newCode();try{for(let i=0;i<3;i++){const s=await Promise.race([db.doc('trips/'+c).get(),new Promise((_,r)=>setTimeout(r,4000))]);if(!s.exists)break;c=newCode()}}catch(e){}
    const now=Date.now();
    const tr={name:$('cName').value.trim(),place:$('cPlace').value.trim(),start:$('cStart').value,end:$('cEnd').value||$('cStart').value,checkin:$('cIn').value,checkout:$('cOut').value,days:3,owner:me.uid,ts:now};
    const list=starterGroups().flatMap(([cat,a])=>a.filter(n=>cSel.has(n)).map(n=>[cat,n]));
    await db.batch([['trips/'+c,tr],
      [`trips/${c}/campers/${me.uid}`,{name:myName(),photo:myPhoto(),color:COLORS[0],uid:me.uid,ts:now}],
      [`profiles/${me.uid}/trips/${c}`,{ts:now}],
      ...list.map(([cat,n],k)=>[`trips/${c}/items/${uid()}`,{name:n,cat,qty:1,who:[],note:'',ts:now+k}])],onErr);
    cSel.clear();cExtra=[];cInit=false;$('createForm').reset();
    pendingShare=true;location.hash='trip-'+c;
  }catch(err){flash(t('create.fail'))}
  btn.disabled=false;btn.textContent=t('create.submit');
});

/* ---------- open / join trip ---------- */
function closeTrip(){unsubs.forEach(u=>{try{u()}catch(e){}});unsubs=[];stopChat();code=null;trip=null;items=new Map();meals=new Map();campers=new Map();exps=new Map();bag=new Map();plan=new Map();checks=new Map();vouches=new Map();camperId=null}
let loadTimer;
function openTrip(c){
  if(code===c&&trip){if($('pTrip').hidden&&$('pJoin').hidden)show(camperId?'pTrip':'pJoin');return}
  closeTrip();code=c;tab='Barang';seg='kongsi';filter='all';gcat='common';day=1;
  show(myTrips.has(c)?'pTrip':'pJoin');setTab('Barang');setSeg('kongsi');
  $('jHead').innerHTML='';$('jBody').innerHTML=`<div class="load">${esc(t('trip.finding'))}</div>`;
  $('tHead').innerHTML=`<div class="load" style="color:#fff">${esc(t('trip.loading'))}</div>`;$('tStats').innerHTML='';
  clearTimeout(loadTimer);loadTimer=setTimeout(()=>{if(!trip)flash(t('trip.slow'))},10000);
  let gotCampers=false;
  const decide=()=>{ // which page: member → trip, else → join
    if(!trip||!gotCampers)return;
    const member=campers.has(me.uid);camperId=member?me.uid:null;
    if(member&&!$('pJoin').hidden&&!peeking)show('pTrip');
    if(!member&&!$('pTrip').hidden&&!peeking)show('pJoin');
    if(member&&!myTrips.has(c))put(`profiles/${me.uid}/trips/${c}`,{ts:Date.now()});
    if(member)startChat();else stopChat();
    renderAll();
    if(pendingShare&&member&&!$('pTrip').hidden){pendingShare=false;shareSheet()}
    if(pendingCk&&member&&!$('pTrip').hidden){pendingCk=false;const k=ckState();if(k.open&&!k.have)checkIn()}
  };
  unsubs.push(db.doc('trips/'+c).onSnapshot(s=>{
    if(!s.exists){if(s.metadata?.fromCache)return;clearTimeout(loadTimer);trip=null;
      show('pJoin');$('jHead').innerHTML='';$('jBody').innerHTML=`<div class="card empty"><h2 style="margin-bottom:8px">${esc(t('trip.notFound'))}</h2>${t('trip.notFoundSub',{code:esc(c)})}<br><br><button class="btn pri" type="button" data-home>${esc(t('trip.toMine'))}</button></div>`;
      if(myTrips.has(c))del(`profiles/${me.uid}/trips/${c}`);return}
    clearTimeout(loadTimer);trip={...s.data()};tripCache.delete(c);decide();
  },()=>{clearTimeout(loadTimer);flash(t('trip.cantOpen'))}));
  const coll=(p,setter,after)=>unsubs.push(db.collection(tp(p)).onSnapshot(s=>{setter(new Map(s.docs.map(d=>[d.id,{id:d.id,...d.data()}])));after()},()=>{}));
  coll('campers',m=>campers=m,()=>{gotCampers=true;decide()});
  coll('items',m=>items=m,()=>{renderItems();renderStats()});
  coll('meals',m=>meals=m,()=>{renderMenu();renderStats();renderCampers();renderPlan()});
  coll('expenses',m=>exps=m,renderMoney);
  coll('plan',m=>plan=m,renderPlan);
  coll('checkins',m=>checks=m,ckChanged);
  coll('vouches',m=>vouches=m,ckChanged);
  unsubs.push(db.collection(bagPath()).onSnapshot(s=>{bag=new Map(s.docs.map(d=>[d.id,{id:d.id,...d.data()}]));renderBag()},()=>{}));
}
let peeking=false;
function renderJoin(){
  if(!trip)return;
  const cs=sortBy(campers,byTs),cd=countdown(trip),spots=cs.filter(c=>!c.uid);
  $('jHead').innerHTML=`<div class="in"><div class="top"><button class="ibtn" type="button" data-home aria-label="${esc(t('trip.back'))}">←</button></div>
   <div class="cover">${coverArt(trip.cover,cs.map(c=>c.color),'join')}</div>
   <div><div class="sm" style="font-weight:700;color:var(--acc)">${esc(t('join.invitedTo'))}</div><h1 class="wrapname">${esc(trip.name)}</h1><div class="meta">${esc([dateLine(trip),trip.place].filter(Boolean).join(' · '))}${cd?` <span class="cd ${cd.past?'past':''}">${esc(cd.t)}</span>`:''}</div></div></div>`;
  $('jBody').innerHTML=`<div class="card" style="padding:16px;display:grid;gap:12px">
    <div class="row"><div class="avs">${cs.slice(0,8).map(c=>av(c.id)).join('')}</div><span class="mut sm">${esc(t('join.count',{n:cs.length}))}</span></div>
    ${spots.length?`<h2>${esc(t('join.spotsTitle'))}</h2><div class="mut sm">${esc(t('join.spotsSub'))}</div>
      <div class="chips">${spots.map(c=>`<button type="button" class="chip" data-claimme="${esc(c.id)}">${av(c.id)}<span class="clip">${esc(c.name)}</span></button>`).join('')}</div><div class="mut sm">${esc(t('join.or'))}</div>`:''}
    <button class="btn pri block" type="button" id="joinMe">${avatar(myName(),COLORS[0],myPhoto())} ${esc(t('join.as',{name:myName()}))}</button>
  </div>
  <button class="btn ghost" type="button" id="peek">${esc(t('join.peek'))}</button>`;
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
  db.batch(ops,onErr);peeking=false;camperId=me.uid;show('pTrip');flash(t('join.welcome',{name:trip.name}));
}
$('jBody').addEventListener('click',e=>{
  const b=e.target.closest('[data-claimme]');if(b){joinTrip(b.dataset.claimme);return}
  if(e.target.closest('#joinMe')){joinTrip(null);return}
  if(e.target.id==='peek'){peeking=true;camperId=null;show('pTrip');renderAll()}
});
const freeColor=()=>{const used=new Set([...campers.values()].map(c=>c.color));return COLORS.find(x=>!used.has(x))||COLORS[campers.size%COLORS.length]};

/* ---------- trip render ---------- */
function renderAll(){if(!trip)return;if(!$('pJoin').hidden){renderJoin();return}renderHead();renderStats();renderItems();renderBag();renderMenu();renderPlan();renderCampers();renderMoney();renderShare();renderChat()}
function renderHead(){
  if(!trip||$('pTrip').hidden)return;
  const cs=sortBy(campers,byTs),cd=countdown(trip);
  const sd=parseD(trip.start),ed=parseD(trip.end);
  const when=sd?fmtD(sd)+(ed&&+ed!==+sd?' – '+fmtD(ed):''):'';
  // slim bar on every tab; the full details open from the name
  $('tHead').innerHTML=`<div class="tbar">
    <button class="ibtn" type="button" data-home aria-label="${esc(t('trip.back'))}">←</button>
    <button class="tinfo" type="button" id="hInfo" aria-label="${esc(t('trip.details'))}">
      <span class="tthumb">${coverArt(trip.cover,cs.map(c=>c.color),'trip')}</span>
      <span class="tt"><b>${esc(trip.name)}</b><small>${esc([when,cd?.t].filter(Boolean).join(' · ')||t('trip.details'))}</small></span>
    </button>
    ${ckBtn()}</div>
    ${peeking&&!camperId?`<div class="peekbar"><span>${esc(t('trip.peeking'))}</span><button class="btn pri" type="button" id="peekJoin">${esc(t('join.join'))}</button></div>`:''}`;
}
function tripSums(){
  const all=[...items.values()],has=all.filter(i=>i.who?.some(id=>campers.has(id))).length;
  const planned=new Set([...meals.values()].map(m=>m.day+'|'+slotOf(m))).size;
  return {has,gear:all.length,planned,campers:campers.size};
}
function infoSheet(){
  if(!trip)return;const cs=sortBy(campers,byTs),cd=countdown(trip),s=tripSums();
  const times=[trip.checkin&&t('create.checkin')+' '+trip.checkin,trip.checkout&&t('create.checkout')+' '+trip.checkout].filter(Boolean).join(' · ');
  openSheet(`<div class="infocover">${coverArt(trip.cover,cs.map(c=>c.color),'trip')}</div>
    <h2 class="wrapname">${esc(trip.name)}</h2>
    <div class="infolist">
      ${dateLine(trip)?`<div>${ic('calendar')} ${esc(dateLine(trip))}${cd?` <span class="cd ${cd.past?'past':''}">${esc(cd.t)}</span>`:''}</div>`:''}
      ${times?`<div>${ic('clock')} ${esc(times)}</div>`:''}
      ${trip.place?`<div><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trip.place)}" target="_blank" rel="noopener">${ic('pin')} ${esc(trip.place)}</a></div>`:''}
      <div>${ic('backpack')} ${esc(t('info.sum',{a:s.has,b:s.gear,m:s.planned,c:s.campers}))}</div>
    </div>
    ${ckBox()}
    ${tmenuHtml()}
    ${closeFoot()}`,null);
  const cb=$('sheetForm').querySelector('.ckbox');if(cb)cb.onclick=ckClick;
  $('sheetForm').querySelector('.tmenu').onclick=tmenuClick;
}
// Check-in is open on the trip's own days (phone's local date). It can be saved without signal
// and goes up later; the rules accept it until a few days after the trip.
function ckState(){
  const s=skey(trip?.start),e=skey(trip?.end||trip?.start),k=dkey(Date.now());
  const res=verify(trip,[...campers.values()],[...checks.values()],[...vouches.values()]);
  return {res,open:!!s&&k>=s&&k<=e,started:!!s&&k>=s,after:!!s&&k>e,mine:camperId?res.get(camperId):undefined,have:checks.has(me?.uid)}}
// The button on the right of the trip bar: grey outside the trip dates, green when you can check in,
// then your status (waiting for a crewmate / verified).
function ckBtn(){
  if(!trip||!camperId)return '<span class="ckbtn-sp"></span>';const c=ckState();
  const pin='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  if(isVer(c.mine))return `<button type="button" class="ckbtn ok" data-ck="info">✓ ${esc(t('ck.verified'))}</button>`;
  if(c.open&&c.have)return `<button type="button" class="ckbtn wait" data-ck="info">${ic('clock')}${esc(t('ck.waitShort'))}</button>`;
  if(c.open)return `<button type="button" class="ckbtn go" data-ck="go">${pin}${esc(t('ck.btn'))}</button>`;
  return `<button type="button" class="ckbtn off" data-ck="off" aria-disabled="true">${pin}${esc(t('ck.btn'))}</button>`}
function ckBox(){
  if(!trip||!trip.start)return '';const c=ckState();
  if(!c.started)return `<div class="ckbox"><h3>${esc(t('ck.title'))}</h3><div class="mut sm">${esc(t('ck.opens',{d:dateLine({start:trip.start})}))}</div></div>`;
  const vouchOk=c.mine==='gps'&&(c.open||c.after&&Date.now()<+parseD(trip.end||trip.start)+GRACE-864e5);
  const rows=sortBy(campers,byTs).filter(x=>x.uid).map(x=>{const r=c.res.get(x.uid),mine=x.uid===me.uid;
    const by=[...vouches.values()].find(v=>v.to===x.uid&&c.res.get(v.by)==='gps');
    const st=r==='gps'?`<span class="ckst ok">✓ ${esc(t('ck.verified'))}</span>`
      :r==='vouch'?`<span class="ckst ok">✓ ${esc(t('ck.vouchedBy',{n:campers.get(by?.by)?.name||'?'}))}</span>`
      :r==='alone'?`<span class="ckst">${esc(t('ck.alone'))}</span>`:`<span class="ckst no">${esc(t('ck.notYet'))}</span>`;
    const myV=vouches.get(x.uid+'_'+me.uid);
    const act=mine?(c.open&&!isVer(r)?`<button type="button" class="btn pri sm" data-ck="go">${esc(t(checks.has(me.uid)?'ck.again':'ck.btn'))}</button>`:'')
      :myV?`<button type="button" class="btn sm" data-ck="unvouch" data-u="${esc(x.uid)}">${esc(t('ck.unvouch'))}</button>`
      :vouchOk&&!isVer(r)?`<button type="button" class="btn sm" data-ck="vouch" data-u="${esc(x.uid)}">${esc(t('ck.vouch'))}</button>`:'';
    return `<div class="ckrow">${av(x.id)}<div class="grow"><b>${esc(x.name)}${mine?' · '+esc(t('camp.you')):''}</b>${st}</div>${act}</div>`}).join('');
  return `<div class="ckbox"><h3>${esc(t('ck.title'))}</h3><div class="mut sm">${esc(t('ck.how'))}</div>${rows}</div>`}
function ckChanged(){renderHead();if($('sheet').open&&$('sheetForm').querySelector('.ckbox'))infoSheet();if(me)schedulePub()}
let ckBusy=false;
function checkIn(){
  if(!guard()||!camperId||ckBusy)return;
  if(!navigator.geolocation){flash(t('ck.noGeo'));return}
  ckBusy=true;flash(t('ck.locating'));
  navigator.geolocation.getCurrentPosition(p=>{ckBusy=false;const c=p.coords,r=x=>Math.round(x*1e5)/1e5;
    if(!ckState().open){flash(t('ck.closed'));return}
    put(tp('checkins/'+me.uid),{uid:me.uid,lat:r(c.latitude),lng:r(c.longitude),acc:Math.round(c.accuracy||0),at:Date.now(),st:db.now()});
    flash(t(navigator.onLine===false?'ck.savedOff':'ck.saved'))},
    e=>{ckBusy=false;flash(t(e.code===1?'ck.denied':'ck.noFix'))},
    {enableHighAccuracy:true,timeout:60000,maximumAge:120000})}
function ckClick(e){const b=e.target.closest('[data-ck]');if(!b)return;const k=b.dataset.ck,u=b.dataset.u;
  if(k==='go')checkIn();
  else if(k==='info'){infoSheet();requestAnimationFrame(()=>$('sheetForm').querySelector('.ckbox')?.scrollIntoView({block:'start',behavior:'smooth'}))}
  else if(k==='off'){const c=ckState();flash(!trip.start?t('ck.offNoDate'):c.after?t('ck.offAfter'):t('ck.offBefore',{d:dateLine({start:trip.start})}))}
  else if(k==='vouch'&&guard()){put(tp('vouches/'+u+'_'+me.uid),{to:u,by:me.uid,st:db.now()});flash(t('ck.vouched',{n:campers.get(u)?.name||''}))}
  else if(k==='unvouch'&&guard())del(tp('vouches/'+u+'_'+me.uid))}
document.addEventListener('click',e=>{if(e.target.closest('#tHead [data-ck]'))ckClick(e)});
function renderStats(){$('tStats').innerHTML=''}  // the stat cards moved into the trip details sheet
document.addEventListener('click',e=>{if(e.target.closest('#hInfo'))infoSheet();if(e.target.closest('#hShare'))shareSheet();if(e.target.closest('#hCal'))calSheet();if(e.target.closest('#hMore'))tripMenu();if(e.target.closest('#peekJoin')||e.target.closest('#chatJoin')){show('pJoin');renderJoin()}});

const TABS=['Barang','Menu','Plan','Money','Chat'];
function setTab(x){tab=x;for(const k of TABS)$('tab'+k).hidden=k!==x;
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===x));
  document.body.classList.toggle('chatting',x==='Chat'&&!$('pTrip').hidden);
  if(x==='Chat'){chatFirst=true;renderChat();requestAnimationFrame(()=>window.scrollTo(0,document.body.scrollHeight))}}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{setTab(b.dataset.tab);if(tab==='Chat')return;const y=$('tHead').offsetHeight-10;if(window.scrollY>y)window.scrollTo({top:y})}));
function setSeg(s){seg=s;document.querySelectorAll('[data-seg]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.seg===s));$('segKongsi').hidden=s!=='kongsi';$('segBeg').hidden=s!=='beg'}
document.querySelectorAll('[data-seg]').forEach(b=>b.addEventListener('click',()=>setSeg(b.dataset.seg)));

/* ---------- list rows: swipe left to delete, hold to move ---------- */
const byOrd=(a,b)=>(a.ord!=null&&b.ord!=null)?a.ord-b.ord:(a.ord!=null?-1:b.ord!=null?1:byTs(a,b));
const swRow=(id,html)=>`<div class="sw" data-sid="${esc(id)}"><div class="swbg" aria-hidden="true">${ic('trash')} ${esc(t('item.del'))}</div>${html}</div>`;
function rowGestures(box,{canMove,onDelete,onMove}){
  let st=null,quiet=0;const DEL=110;
  const end=()=>{if(!st)return;clearTimeout(st.timer);const {sw,row,mode}=st;
    if(mode==='swipe'){quiet=Date.now();if(st.dx<-DEL){row.style.transition='transform .18s';row.style.transform='translateX(-105%)';const id=sw.dataset.sid;setTimeout(()=>onDelete(id),170)}else{row.style.transition='transform .2s';row.style.transform='';sw.classList.remove('arm')}}
    if(mode==='move'){quiet=Date.now();sw.classList.remove('lift');sw.style.transform='';document.body.classList.remove('moving');
      // the list may have been redrawn (a live update) while the row was held
      if(!sw.isConnected){st=null;return}
      const ids=[...sw.parentNode.querySelectorAll(':scope > .sw')].map(x=>x.dataset.sid);if(ids.join()!==st.before)onMove(ids)}
    st=null};
  box.addEventListener('pointerdown',e=>{const sw=e.target.closest('.sw');if(!sw||e.button>0||st)return;
    const row=sw.querySelector('.it');st={sw,row,x:e.clientX,y:e.clientY,cy:e.clientY,dx:0,mode:null,pid:e.pointerId};
    if(canMove())st.timer=setTimeout(()=>{if(!st||st.mode)return;st.mode='move';st.y0=st.cy;st.before=[...sw.parentNode.querySelectorAll(':scope > .sw')].map(x=>x.dataset.sid).join();
      sw.classList.add('lift');document.body.classList.add('moving');navigator.vibrate?.(15)},450)});
  window.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.pid)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;st.cy=e.clientY;
    if(!st.mode){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3){st.mode='swipe';clearTimeout(st.timer)}else if(Math.abs(dy)>8||Math.abs(dx)>10){clearTimeout(st.timer);st=null;return}else return}
    if(st.mode==='swipe'){st.dx=Math.min(0,dx);st.row.style.transition='none';st.row.style.transform=`translateX(${st.dx}px)`;st.sw.classList.toggle('arm',st.dx<-DEL);return}
    const sw=st.sw;if(!sw.isConnected)return;let ty=e.clientY-st.y0;
    const nx=sw.nextElementSibling,pv=sw.previousElementSibling;
    if(nx?.classList.contains('sw')&&ty>nx.offsetHeight/2){sw.parentNode.insertBefore(nx,sw);st.y0+=nx.offsetHeight;ty=e.clientY-st.y0}
    else if(pv?.classList.contains('sw')&&ty<-pv.offsetHeight/2){sw.parentNode.insertBefore(sw,pv);st.y0-=pv.offsetHeight;ty=e.clientY-st.y0}
    sw.style.transform=`translateY(${ty}px)`});
  window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  box.addEventListener('touchmove',e=>{if(st?.mode)e.preventDefault()},{passive:false});
  box.addEventListener('contextmenu',e=>{if(e.target.closest('.sw'))e.preventDefault()});
  box.addEventListener('click',e=>{if(Date.now()-quiet<400){e.stopPropagation();e.preventDefault()}},true);
}

/* ---------- gear ---------- */
const CAT_ICO={common:'tent',kitchen:'pot',food:'cup',other:'backpack'};
function needMe(){if(camperId&&campers.has(camperId))return true;flash(t('join.first'));peeking=false;show('pJoin');renderJoin();return false}
function renderItems(){
  if(!trip)return;
  const all=sortBy(items,(a,b)=>CATS.indexOf(catOf(a))-CATS.indexOf(catOf(b))||byOrd(a,b));
  const taken=i=>i.who?.some(id=>campers.has(id));
  // one tab per category; the filters and the add row work inside the open tab
  $('gearCats').innerHTML=CATS.map(c=>{const a=all.filter(i=>catOf(i)===c);
    return `<button type="button" role="tab" class="gcat" data-gcat="${c}" aria-selected="${gcat===c}"><span class="gi">${ic(CAT_ICO[c])}</span><span class="gl">${esc(t('catS.'+c))}</span><span class="gn">${a.filter(taken).length}/${a.length}</span></button>`}).join('');
  const ph=t('gear.addIn',{cat:t('catS.'+gcat)});$('aiName').placeholder=ph;$('aiName').setAttribute('aria-label',ph);
  drawAddHelp();
  const inCat=all.filter(i=>catOf(i)===gcat);
  const open=inCat.filter(i=>!taken(i)).length,mineN=camperId?inCat.filter(i=>i.who?.includes(camperId)).length:0;
  $('itemFilters').innerHTML=[['all','gear.all',inCat.length],['open','gear.open',open],['mine','gear.mine',mineN]].map(([k,l,n])=>`<button type="button" class="chip" data-f="${k}" aria-pressed="${filter===k}">${esc(t(l))} <span style="opacity:.6">${n}</span></button>`).join('');
  let arr=inCat;if(filter==='open')arr=arr.filter(i=>!taken(i));if(filter==='mine')arr=arr.filter(i=>i.who?.includes(camperId));
  $('itemList').innerHTML=arr.length?arr.map(i=>swRow(i.id,itemRow(i))).join('')+`<div class="swhint">${esc(t(filter==='all'?'gear.hint':'gear.hintFilter'))}</div>`
    :`<div class="gempty">${esc(t(inCat.length?(filter==='open'?'gear.allTaken':'gear.noneMine'):'gear.catEmpty'))}</div>`;
}
function itemRow(i){
  const who=(i.who||[]).filter(id=>campers.has(id)),isMine=camperId&&who.includes(camperId),nm={name:i.name};
  let btn;
  if(isMine)btn=`<button type="button" class="claim mine taken" data-claim="${esc(i.id)}" aria-label="${esc(t('gear.unclaim',nm))}">${av(camperId,1)}<span class="tick">✓</span></button>`;
  else if(who.length)btn=`<button type="button" class="claim taken" data-claim="${esc(i.id)}" aria-label="${esc(t('gear.claimToo',nm))}">${av(who[0],1)}</button>`;
  else btn=`<button type="button" class="claim" data-claim="${esc(i.id)}" aria-label="${esc(t('gear.claim',nm))}">+</button>`;
  return `<div class="it"><button type="button" class="tx" data-edit="${esc(i.id)}"><span class="nm">${esc(i.name)}${i.qty>1?` <span class="mut">×${esc(i.qty)}</span>`:''}</span>
   <span class="sub">${who.length?`<span class="who">${who.map(id=>esc(cName(id))).join(', ')}</span>`:`<span class="none">${esc(t('gear.nobody'))}</span>`}${i.note?` · ${esc(i.note)}`:''}</span></button>${btn}</div>`;
}
$('gearCats').addEventListener('click',e=>{const b=e.target.closest('[data-gcat]');if(!b)return;gcat=b.dataset.gcat;renderItems()});
function removeItem(id){const it=items.get(id);if(!it||!guard())return;items.delete(id);renderItems();renderStats();del(tp('items/'+id));flash(t('item.deleted',{name:it.name}),()=>saveItem(it))}
rowGestures($('itemList'),{canMove:()=>filter==='all',
  onDelete:id=>{if(needMe())removeItem(id)},
  onMove:ids=>{if(!guard())return;ids.forEach((id,k)=>{const it=items.get(id);if(!it||it.ord===k)return;const n={...it,ord:k};items.set(id,n);const {id:_,...d}=n;put(tp('items/'+id),d)});renderItems()}});
$('itemFilters').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;if(b.dataset.f==='mine'&&!needMe())return;filter=b.dataset.f;renderItems()});
$('itemList').addEventListener('click',e=>{
  const c=e.target.closest('[data-claim]');
  if(c){if(!guard()||!needMe())return;const it=items.get(c.dataset.claim);if(!it)return;const who=[...(it.who||[])],k=who.indexOf(camperId);
    if(k>=0)who.splice(k,1);else who.push(camperId);saveItem({...it,who});if(k<0)flash(t('gear.added',{name:it.name}));return}
  const ed=e.target.closest('[data-edit]');if(ed){if(needMe())itemSheet(ed.dataset.edit)}
});
/* smart add row: ideas for the open tab, a quantity, "I'll bring it", and a nudge when the item is already listed */
let aiQ=1;
const norm=s=>(s||'').toLowerCase().replace(/\s+/g,' ').trim();
$('aiMine').checked=ls.get('camp.bringIt',false);
$('aiMine').addEventListener('change',()=>ls.set('camp.bringIt',$('aiMine').checked));
function dupOf(q){
  q=norm(q);if(q.length<2)return null;const all=[...items.values()];
  return all.find(i=>norm(i.name)===q)||(q.length>=3?all.find(i=>norm(i.name).includes(q)||(norm(i.name).length>=4&&q.includes(norm(i.name)))):null)||null;
}
function drawAddHelp(){
  const q=$('aiName').value,nq=norm(q),have=new Set([...items.values()].map(i=>norm(i.name)));
  $('aiQty').hidden=!nq;$('aiQtyN').textContent=aiQ;
  const listed=n=>{n=norm(n);return have.has(n)||[...have].some(h=>h.length>=4&&(h.includes(n)||n.includes(h)))};
  let ideas=gearIdeas(gcat).filter(n=>!listed(n));
  if(nq)ideas=ideas.filter(n=>norm(n).includes(nq)&&norm(n)!==nq);
  $('aiIdeas').innerHTML=ideas.length?`<span class="il">${esc(t('gear.ideas'))}</span>`+ideas.slice(0,nq?6:14).map(n=>`<button type="button" class="chip sug" data-idea="${esc(n)}">+ ${esc(n)}</button>`).join('')
    :(nq?'':`<span class="il done">${esc(t('gear.ideasDone'))}</span>`);
  const d=dupOf(q);$('aiDup').hidden=!d;
  if(d){const who=(d.who||[]).filter(id=>campers.has(id)),mine=camperId&&who.includes(camperId);
    $('aiDup').innerHTML=`<span class="dt">${esc(t('gear.dupHas',{name:d.name}))} · <span class="mut">${esc(catL(catOf(d)))} · ${esc(mine?t('gear.dupMine'):who.length?t('gear.dupWho',{who:who.map(cName).join(', ')}):t('gear.dupNobody'))}</span></span>`+
      (mine?'':`<button type="button" class="mini" data-dupbring="${esc(d.id)}">${esc(t('gear.dupBring'))}</button>`);}
}
function addGear(name){
  if(!guard()||!needMe())return;name=name.trim();if(!name)return;
  const who=$('aiMine').checked&&camperId?[camperId]:[];
  saveItem({id:uid(),name,cat:gcat,qty:aiQ,who,note:'',ts:Date.now()});
  flash(who.length?t('gear.added',{name}):'✓ '+name);
  aiQ=1;$('aiName').value='';drawAddHelp();
}
$('aiName').addEventListener('input',()=>{drawAddHelp();setAddOpen()});
function setAddOpen(){$('addItem').classList.toggle('open',document.activeElement===$('aiName')||!!$('aiName').value.trim())}
$('aiName').addEventListener('focus',setAddOpen);
$('aiName').addEventListener('blur',()=>setTimeout(setAddOpen,150));
// taps on the extras keep the keyboard up
$('aiMore').addEventListener('pointerdown',e=>{if(!e.target.closest('input'))e.preventDefault()});
$('aiQty').addEventListener('pointerdown',e=>e.preventDefault());
$('aiQty').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;aiQ=Math.min(99,Math.max(1,aiQ+ +b.dataset.q));$('aiQtyN').textContent=aiQ});
$('aiIdeas').addEventListener('click',e=>{const b=e.target.closest('[data-idea]');if(b)addGear(b.dataset.idea)});
$('aiDup').addEventListener('click',e=>{const b=e.target.closest('[data-dupbring]');if(!b||!guard()||!needMe())return;const it=items.get(b.dataset.dupbring);if(!it)return;
  saveItem({...it,who:[...new Set([...(it.who||[]),camperId])]});flash(t('gear.added',{name:it.name}));aiQ=1;$('aiName').value='';drawAddHelp()});
$('addItem').addEventListener('submit',e=>{e.preventDefault();const v=$('aiName').value.trim();if(v)addGear(v);$('aiName').focus();setAddOpen()});

/* my bag */
function renderBag(){
  if(!trip)return;
  const all=sortBy(bag,(a,b)=>(a.done-b.done)||byOrd(a,b)),done=all.filter(b=>b.done).length;
  $('bagList').innerHTML=all.length?`<div class="grp" style="margin-top:6px"><h3><span>${esc(t('bag.inBag'))}</span><span>${esc(t('bag.packed',{a:done,b:all.length}))}</span></h3><div class="list">${all.map(b=>swRow(b.id,`<div class="it ${b.done?'done':''}"><button type="button" class="chk ${b.done?'on':''}" data-bagt="${esc(b.id)}" aria-label="${esc(t('bag.mark',{name:b.name}))}">${b.done?'✓':''}</button><span class="tx"><span class="nm">${esc(b.name)}</span></span></div>`)).join('')}<div class="swhint">${esc(t('gear.hint'))}</div></div></div>`:`<div class="card empty">${esc(t('bag.empty'))}</div>`;
  const have=new Set(all.map(b=>b.name.toLowerCase()));
  $('bagSug').innerHTML=bagIdeas().filter(s=>!have.has(s.toLowerCase())).map(s=>`<button type="button" class="chip sug" data-bags="${esc(s)}">+ ${esc(s)}</button>`).join('')||`<span class="mut sm">${esc(t('bag.sugDone'))}</span>`;
}
$('bagList').addEventListener('click',e=>{const x0=e.target.closest('[data-bagt]');if(x0){const b=bag.get(x0.dataset.bagt);if(b)saveBag({...b,done:!b.done});return}
  const x=e.target.closest('[data-bagx]');if(x){const b=bag.get(x.dataset.bagx);delBag(x.dataset.bagx);if(b)flash(t('bag.removed',{name:b.name}),()=>saveBag(b))}});
rowGestures($('bagList'),{canMove:()=>true,
  onDelete:id=>{const b=bag.get(id);delBag(id);if(b)flash(t('bag.removed',{name:b.name}),()=>saveBag(b))},
  onMove:ids=>{ids.forEach((id,k)=>{const b=bag.get(id);if(!b||b.ord===k)return;const n={...b,ord:k};bag.set(id,n);const {id:_,...d}=n;put(bagPath()+'/'+id,d)});renderBag()}});
$('bagSug').addEventListener('click',e=>{const s=e.target.closest('[data-bags]');if(s)saveBag({id:uid(),name:s.dataset.bags,done:false,ts:Date.now()})});
$('addBag').addEventListener('submit',e=>{e.preventDefault();const n=$('abName').value.trim();if(!n)return;saveBag({id:uid(),name:n,done:false,ts:Date.now()});$('abName').value=''});

/* ---------- menu ---------- */
const mealsSorted=()=>sortBy(meals,(a,b)=>a.day-b.day||SLOTS.indexOf(slotOf(a))-SLOTS.indexOf(slotOf(b))||byTs(a,b));
const allIng=()=>mealsSorted().flatMap(m=>(m.ing||[]).map((g,i)=>({...g,i,meal:m})));
const nDays=()=>{let n=tripDays(trip);meals.forEach(m=>{if(m.day>n)n=m.day});return n};
const mealLabel=m=>t('menu.label',{d:m.day,slot:slotL(slotOf(m)).toLowerCase()});
function buyBtn(m,g,i){const w=campers.has(g.who)?g.who:'';
  if(w&&w===camperId)return `<button type="button" class="mini on" data-buy="${i}" data-mid="${esc(m.id)}">${esc(t('menu.iBuyOn'))}</button>`;
  if(w)return `<span class="person">${av(w)}<span class="clip">${esc(cName(w))}</span></span>`;
  return `<button type="button" class="mini" data-buy="${i}" data-mid="${esc(m.id)}">${esc(t('menu.iBuy'))}</button>`}
function renderMenu(){
  if(!trip)return;
  const n=nDays();if(day!=='shop'&&day>n)day=1;
  $('dayBar').innerHTML=Array.from({length:n},(_,k)=>{const cnt=[...meals.values()].filter(m=>m.day===k+1).length;
    return `<button type="button" class="chip" data-day="${k+1}" aria-pressed="${day===k+1}">${esc(t('menu.day',{n:k+1}))}<small>${esc(dayLabel(k+1)||t('menu.nMeals',{n:cnt}))}</small></button>`}).join('')
    +`<button type="button" class="chip" data-day="shop" aria-pressed="${day==='shop'}">${esc(t('menu.shop'))}<small>${esc(t('menu.allDays'))}</small></button>`;
  if(day==='shop'){
    const g=allIng();
    if(!g.length){$('menuBody').innerHTML=`<div class="card empty" style="margin-top:10px">${esc(t('menu.noIng'))}</div>`;return}
    const open=g.filter(x=>!campers.has(x.who)).length;
    $('menuBody').innerHTML=`<div class="row" style="justify-content:space-between;margin:10px 4px"><span class="sm">${esc(t('menu.ingCount',{n:g.length}))} · ${open?`<b style="color:var(--warn)">${esc(t('menu.ingOpen',{n:open}))}</b>`:esc(t('menu.ingDone'))}</span><button type="button" class="mini" id="copyShop">${esc(t('menu.copyList'))}</button></div>
      <div class="meal ing">${g.map(x=>`<div><span class="grow">${esc(x.name)} ${x.qty?`<span class="mut">${esc(x.qty)}</span>`:''}<br><span class="mut sm">${esc(x.meal.dish)} · ${esc(mealLabel(x.meal))}</span></span>${buyBtn(x.meal,x,x.i)}</div>`).join('')}</div>`;
    return}
  const dm=mealsSorted().filter(m=>m.day===day);let h='';
  for(const s of SLOTS){const list=dm.filter(m=>slotOf(m)===s);
    if(!list.length){h+=`<div class="slotempty"><span><b class="slot">${esc(slotL(s))}</b> · ${esc(t('menu.noMeal'))}</span><button type="button" class="mini" data-new="${s}">${esc(t('menu.addMeal'))}</button></div>`;continue}
    for(const m of list){const cook=(m.cook||[]).filter(id=>campers.has(id)),ing=m.ing||[],iCook=camperId&&cook.includes(camperId);
      h+=`<div class="meal" data-id="${esc(m.id)}"><div class="mh"><span class="slot">${esc(slotL(s))}</span><button type="button" class="mini lite" data-medit>${esc(t('menu.edit'))}</button></div>
       <div class="dish">${esc(m.dish)}</div>
       <div class="row sm">${ic('chef')} ${cook.length?cook.map(id=>`<span class="person">${av(id)}<span class="clip">${esc(cName(id))}</span></span>`).join(''):`<span style="color:var(--warn);font-weight:700">${esc(t('menu.noCook'))}</span>`}
         <button type="button" class="mini ${iCook?'on':''}" data-cook>${esc(t(iCook?'menu.iCookOn':'menu.iCook'))}</button></div>
       ${ing.length?`<div class="ing">${ing.map((g,i)=>`<div><span class="grow">${esc(g.name)} ${g.qty?`<span class="mut">${esc(g.qty)}</span>`:''}</span>${buyBtn(m,g,i)}</div>`).join('')}</div>`:`<div class="mut sm">${esc(t('menu.noIngMeal'))}</div>`}</div>`}}
  $('menuBody').innerHTML=h+`<button type="button" class="btn ghost block" data-new="" style="margin-top:12px">${esc(t('menu.addDay',{n:day}))}</button>`;
}
$('dayBar').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;day=b.dataset.day==='shop'?'shop':+b.dataset.day;renderMenu()});
$('menuBody').addEventListener('click',e=>{const x=e.target;
  if(x.id==='copyShop'){copy(shopText());return}
  const nb=x.closest('[data-new]');if(nb){if(guard()&&needMe())mealSheet(null,nb.dataset.new);return}
  const bb=x.closest('[data-buy]');
  if(bb){if(!guard()||!needMe())return;const m=meals.get(bb.dataset.mid),i=+bb.dataset.buy;if(!m||!m.ing?.[i])return;const ing=m.ing.map(g=>({...g}));ing[i].who=ing[i].who===camperId?'':camperId;saveMeal({...m,ing});return}
  const card=x.closest('.meal[data-id]');if(!card)return;const m=meals.get(card.dataset.id);if(!m)return;
  if(x.closest('[data-cook]')){if(!guard()||!needMe())return;const c=[...(m.cook||[])],k=c.indexOf(camperId);if(k>=0)c.splice(k,1);else c.push(camperId);saveMeal({...m,cook:c})}
  else if(x.closest('[data-medit]')){if(needMe())mealSheet(m.id)}
});

/* ---------- itinerary ---------- */
// Each day starts with all five meal times. Meal rows can be moved to another time or skipped
// (stored as plan/meal-<day>-<slot>); anything else is an activity {day,time,ico,title,ts}.
const MEAL_TIME={breakfast:'08:00',lunch:'13:00',tea:'16:30',dinner:'19:30',supper:'22:30'};
const MEAL_ICO={breakfast:ic('sunrise'),lunch:ic('sun'),tea:ic('cup'),dinner:ic('utensils'),supper:ic('moon')};
let planDay=1;
const mealKey=(d,s)=>`meal-${d}-${s}`;
const planDays=()=>{let n=nDays();plan.forEach(p=>{if(p.day>n)n=p.day});return n};
const toMin=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(s||'');return m?+m[1]*60+ +m[2]:0};
const fromMin=n=>{n=Math.max(0,Math.min(23*60+59,Math.round(n/15)*15));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
const fmtTime=s=>{const n=toMin(s),d=new Date(2000,0,1,Math.floor(n/60),n%60);return d.toLocaleTimeString(locale(),{hour:'numeric',minute:'2-digit'})};
// Meals before check-in on day 1 and after check-out on the last day start skipped
// (a meal moved or brought back by hand is always shown).
const lastDay=()=>tripDays(trip);
function mealSkipped(d,s){const o=plan.get(mealKey(d,s));if(o)return !!o.skip;const tm=toMin(MEAL_TIME[s]);
  return (d===1&&trip?.checkin&&tm<toMin(trip.checkin))||(d===lastDay()&&trip?.checkout&&tm>toMin(trip.checkout))}
function planRows(d){
  const rows=[];
  for(const s of SLOTS){if(mealSkipped(d,s))continue;const o=plan.get(mealKey(d,s));
    rows.push({kind:'meal',slot:s,time:o?.time||MEAL_TIME[s],dishes:mealsSorted().filter(m=>m.day===d&&slotOf(m)===s).map(m=>m.dish)})}
  if(d===1&&trip?.checkin)rows.push({kind:'stay',key:'checkin',time:trip.checkin});
  if(d===lastDay()&&trip?.checkout)rows.push({kind:'stay',key:'checkout',time:trip.checkout});
  for(const p of plan.values())if(p.day===d&&!p.slot)rows.push({kind:'act',...p});
  const ord={stay:0,meal:1,act:2};return rows.sort((a,b)=>toMin(a.time)-toMin(b.time)||ord[a.kind]-ord[b.kind]||byTs(a,b));
}
function renderPlan(){
  if(!trip)return;
  const n=planDays();if(planDay>n)planDay=1;
  $('planDays').innerHTML=Array.from({length:n},(_,k)=>`<button type="button" class="chip" data-pday="${k+1}" aria-pressed="${planDay===k+1}">${esc(t('menu.day',{n:k+1}))}<small>${esc(dayLabel(k+1)||'')}</small></button>`).join('');
  const rows=planRows(planDay),skipped=SLOTS.filter(s=>mealSkipped(planDay,s));
  const gap=(a,b)=>`<button type="button" class="pgap" data-padd="${fromMin(a==null?toMin(rows[0]?.time)-60:b==null?toMin(a)+60:(toMin(a)+toMin(b))/2)}" aria-label="${esc(t('plan.add'))}"><span>+</span></button>`;
  let h='<div class="tl">'+gap(null,rows[0]?.time);
  rows.forEach((r,i)=>{
    h+=r.kind==='stay'
      ?`<button type="button" class="prow stay" data-pstay><span class="ptime">${esc(fmtTime(r.time))}</span><span class="pdot">${ic(r.key==='checkin'?'tent':'car')}</span><span class="ptx"><b>${esc(t('create.'+r.key))}</b></span></button>`
      :r.kind==='meal'
      ?`<button type="button" class="prow meal" data-pmeal="${r.slot}"><span class="ptime">${esc(fmtTime(r.time))}</span><span class="pdot">${MEAL_ICO[r.slot]}</span><span class="ptx"><b>${esc(slotL(r.slot))}</b><span class="sm ${r.dishes.length?'':'mut'}">${r.dishes.length?esc(r.dishes.join(', ')):esc(t('menu.noMeal'))}</span></span></button>`
      :`<button type="button" class="prow" data-pact="${esc(r.id)}"><span class="ptime">${esc(fmtTime(r.time))}</span><span class="pdot">${actIco(r.ico)}</span><span class="ptx"><b>${esc(r.title)}</b>${r.note?`<span class="sm mut">${esc(r.note)}</span>`:''}</span></button>`;
    h+=gap(r.time,rows[i+1]?.time)});
  h+='</div>';
  if(skipped.length)h+=`<div class="mut sm" style="margin:6px 4px">${esc(t('plan.skipped'))} ${skipped.map(s=>`<button type="button" class="mini lite" data-punskip="${s}">${MEAL_ICO[s]} ${esc(slotL(s))}</button>`).join(' ')}</div>`;
  $('planBody').innerHTML=h;
}
$('planDays').addEventListener('click',e=>{const b=e.target.closest('[data-pday]');if(!b)return;planDay=+b.dataset.pday;renderPlan()});
$('planBody').addEventListener('click',e=>{const x=e.target;
  const a=x.closest('[data-padd]');if(a){if(guard()&&needMe())actSheet(null,a.dataset.padd);return}
  const m=x.closest('[data-pmeal]');if(m){if(guard()&&needMe())mealTimeSheet(m.dataset.pmeal);return}
  if(x.closest('[data-pstay]')){if(isOwner())tripSheet();else flash(t('plan.stayOwner'));return}
  const p=x.closest('[data-pact]');if(p){if(guard()&&needMe())actSheet(p.dataset.pact);return}
  const u=x.closest('[data-punskip]');if(u){if(!guard()||!needMe())return;const k=mealKey(planDay,u.dataset.punskip),o=plan.get(k)||{};/* bring back an auto- or hand-skipped meal */savePlan({...o,id:k,day:planDay,slot:u.dataset.punskip,time:o.time||MEAL_TIME[u.dataset.punskip],skip:false})}
});
function savePlan(p){plan.set(p.id,p);renderPlan();const {id,...d}=p;return put(tp('plan/'+id),d)}
function mealTimeSheet(s){const k=mealKey(planDay,s),o=plan.get(k),cur=o?.time||MEAL_TIME[s];
  openSheet(`<h2>${MEAL_ICO[s]} ${esc(slotL(s))}</h2><div class="mut sm" style="margin-top:-6px">${esc(t('menu.day',{n:planDay}))}${dayLabel(planDay)?' · '+esc(dayLabel(planDay)):''}</div>
   <label>${esc(t('plan.time'))}<input type="time" id="sTime" value="${esc(cur)}" required step="900"></label>
   <button type="button" class="btn ghost" id="sMenu">${esc(t('plan.toMenu'))}</button>
   ${foot(t('plan.skip'))}`,
   ()=>{if(!guard())return false;const tm=sv('sTime');if(!tm)return false;savePlan({id:k,day:planDay,slot:s,time:tm,skip:false})});
  $('sDel').onclick=()=>{if(!guard())return;$('sheet').close();savePlan({id:k,day:planDay,slot:s,time:cur,skip:true})};
  $('sMenu').onclick=()=>{$('sheet').close();day=planDay;setTab('Menu');renderMenu()};
}
function actSheet(id,time){const p=id?plan.get(id):null,n=planDays();
  const ideas=t('plan.ideas').split('|').map(x=>{const [ico,...w]=x.split(':');return {ico,title:w.join(':')}});
  const cur=p?(ICONS[p.ico]?p.ico:OLD_ICO[p.ico]||'pin'):'pin';
  openSheet(`<h2>${esc(t(p?'plan.edit':'plan.new'))}</h2>
   ${p?'':`<div class="chips" id="sIdeas">${ideas.map((x,i)=>`<button type="button" class="chip sug" data-idea="${i}">${ic(x.ico)} ${esc(x.title)}</button>`).join('')}</div>`}
   <div class="chips icopick" id="sIcoBox" aria-label="${esc(t('plan.icon'))}">${ACT_ICONS.map(k=>`<button type="button" class="chip ico" data-tog="${k}" data-single aria-pressed="${k===cur}" aria-label="${k}">${ic(k)}</button>`).join('')}</div>
   <div class="pact"><input id="sTitle" required maxlength="60" value="${esc(p?.title||'')}" placeholder="${esc(t('plan.titlePh'))}"></div>
   <div class="g2"><label>${esc(t('meal.day'))}<select id="sDay">${Array.from({length:n},(_,k)=>`<option value="${k+1}" ${(p?p.day:planDay)===k+1?'selected':''}>${esc(t('menu.day',{n:k+1}))}${dayLabel(k+1)?' · '+esc(dayLabel(k+1)):''}</option>`).join('')}</select></label>
   <label>${esc(t('plan.time'))}<input type="time" id="sTime" value="${esc(p?.time||time||'10:00')}" required step="900"></label></div>
   <label>${esc(t('plan.note'))}<input id="sNote" maxlength="120" value="${esc(p?.note||'')}" placeholder="${esc(t('plan.notePh'))}"></label>
   ${foot(p?t('plan.del'):'')}`,
   ()=>{if(!guard())return false;const title=sv('sTitle'),tm=sv('sTime');if(!title||!tm)return false;const d=+sv('sDay');planDay=d;
     savePlan({id:p?p.id:uid(),day:d,time:tm,ico:picked('sIcoBox')[0]||'pin',title,note:sv('sNote'),ts:p?p.ts:Date.now()})});
  const ib=$('sIdeas');if(ib)ib.onclick=e=>{const b=e.target.closest('[data-idea]');if(!b)return;const x=ideas[+b.dataset.idea];$('sheetForm').querySelectorAll('#sIcoBox [data-tog]').forEach(y=>y.setAttribute('aria-pressed',y.dataset.tog===x.ico));$('sTitle').value=x.title;$('sTitle').focus()};
  if(p)$('sDel').onclick=()=>{if(!guard())return;$('sheet').close();plan.delete(p.id);renderPlan();del(tp('plan/'+p.id));flash(t('item.deleted',{name:p.title}),()=>savePlan(p))};
}

/* ---------- campers & money ---------- */
function tasksOf(id){return {its:sortBy(items,byTs).filter(i=>i.who?.includes(id)),ck:mealsSorted().filter(m=>m.cook?.includes(id)),by:allIng().filter(g=>g.who===id)}}
function renderCampers(){
  if(!trip)return;
  // crew strip on top of the chat: avatar + name; the leader comes first with a crown
  const lead=c=>!!c.uid&&c.uid===trip.owner;
  $('campList').innerHTML=`<div class="crewhd"><b>${esc(t('crew.title'))}</b><span class="mut sm">${campers.size}</span></div><div class="crewrow">`+sortBy(campers,byTs).sort((x,y)=>lead(y)-lead(x)).map(c=>`<button type="button" class="cc" data-camper="${esc(c.id)}"${lead(c)?` title="${esc(t('camp.leader'))}"`:''}>
    <span class="ccav">${av(c.id,1)}${lead(c)?`<span class="crown" aria-label="${esc(t('camp.leader'))}">${ic('crown')}</span>`:''}</span><span class="nm">${esc(c.name)}</span>${lead(c)?`<span class="ccl">${esc(t('camp.leader'))}</span>`:''}</button>`).join('')
    +(camperId?`<button type="button" class="cc addc" id="addCamper" title="${esc(t('camp.addSub'))}"><span class="ccav"><span class="plus">+</span></span><span class="nm">${esc(t('camp.add'))}</span></button>`:'')+'</div>';
}
$('campList').addEventListener('click',e=>{if(e.target.closest('#addCamper')){if(guard())addCamperSheet();return}const b=e.target.closest('[data-camper]');if(b)camperSheet(b.dataset.camper)});
const rm=n=>'RM'+(Math.round(n*100)/100).toFixed(2).replace(/\.00$/,'');
// Expenses are {desc, amt, paid, split[]} (empty split = everyone). A payback between two
// people is stored the same way with kind:'pay' (paid = who paid back, split = [who got it]),
// so it simply cancels out what was owed.
const isPay=x=>x.kind==='pay';
function balances(){const b=new Map([...campers.keys()].map(k=>[k,0])),share=new Map(b),paidOut=new Map(b);let total=0;
  for(const x of exps.values()){const a=+x.amt||0;if(!a||!campers.has(x.paid))continue;let sp=(x.split||[]).filter(id=>campers.has(id));if(!sp.length)sp=[...campers.keys()];
    b.set(x.paid,b.get(x.paid)+a);sp.forEach(id=>b.set(id,b.get(id)-a/sp.length));
    if(!isPay(x)){total+=a;paidOut.set(x.paid,paidOut.get(x.paid)+a);sp.forEach(id=>share.set(id,share.get(id)+a/sp.length))}}
  const cr=[...b].filter(([,v])=>v>0.005).sort((p,q)=>q[1]-p[1]),dr=[...b].filter(([,v])=>v<-0.005).map(([k,v])=>[k,-v]).sort((p,q)=>q[1]-p[1]),moves=[];
  let i=0,j=0;while(i<dr.length&&j<cr.length){const m=Math.min(dr[i][1],cr[j][1]);moves.push([dr[i][0],cr[j][0],Math.round(m*100)/100]);dr[i][1]-=m;cr[j][1]-=m;if(dr[i][1]<0.005)i++;if(cr[j][1]<0.005)j++}
  return {b,total,moves,share,paidOut}}
const splitTxt=x=>{const sp=(x.split||[]).filter(id=>campers.has(id));return !sp.length||sp.length===campers.size?t('money.splitAll'):sp.length===1?t('money.forOne',{name:cName(sp[0])}):t('money.splitN',{n:sp.length})};
function renderMoney(){
  if(!trip)return;
  const {total,moves,share,paidOut}=balances(),inT=camperId&&campers.has(camperId),list=sortBy(exps,(p,q)=>q.ts-p.ts);
  const spent=list.filter(x=>!isPay(x)),pays=list.filter(isPay);
  const myOut=moves.filter(m=>m[0]===camperId),myIn=moves.filter(m=>m[1]===camperId),rest=moves.filter(m=>m[0]!==camperId&&m[1]!==camperId);
  const sum=a=>a.reduce((s,m)=>s+m[2],0);
  const payRow=([f,to,a],mine)=>`<div class="prow2">${av(mine==='out'?to:f)}<span class="grow">${mine==='out'?esc(t('money.payTo',{name:cName(to)})):mine==='in'?esc(t('money.owesYou',{name:cName(f)})):`<b>${esc(cName(f))}</b> → <b>${esc(cName(to))}</b>`}</span>
    <b class="amt">${rm(a)}</b><button type="button" class="mini ${mine?'on':''}" data-settle="${esc(f)}|${esc(to)}|${a}">${esc(t(mine==='in'?'money.gotIt':'money.markPaid'))}</button></div>`;
  let h='';
  if(!spent.length){
    h=`<div class="card howto"><b>${esc(t('money.howTitle'))}</b><ol><li>${esc(t('money.how1'))}</li><li>${esc(t('money.how2'))}</li><li>${esc(t('money.how3'))}</li></ol></div>`;
  }else{
    if(inT){const owe=sum(myOut),get=sum(myIn);
      h+=`<div class="card me ${owe>0.005?'owe':get>0.005?'get':'ok'}"><div class="big">${esc(owe>0.005?t('money.youOwe',{amt:rm(owe)}):get>0.005?t('money.youGetBack',{amt:rm(get)}):t('money.square'))}</div>
        ${myOut.map(m=>payRow(m,'out')).join('')}${myIn.map(m=>payRow(m,'in')).join('')}
        <div class="mine3"><span><small>${esc(t('money.yourShare'))}</small><b>${rm(share.get(camperId)||0)}</b></span><span><small>${esc(t('money.youPaid'))}</small><b>${rm(paidOut.get(camperId)||0)}</b></span><span><small>${esc(t('money.total'))}</small><b>${rm(total)}</b></span></div></div>`}
    else h+=`<div class="card me ok"><div class="big">${esc(t('money.total'))}: ${rm(total)}</div></div>`;
    if(rest.length)h+=`<div class="grp"><h3><span>${esc(t('money.others'))}</span><span>${rest.length}</span></h3><div class="card plist">${rest.map(m=>payRow(m,'')).join('')}</div></div>`;
    else if(!moves.length)h+=`<div class="mut sm" style="margin:10px 4px">${esc(t('money.allSquare'))}</div>`;
    h+=`<div class="grp"><h3><span>${esc(t('money.spent'))}</span><span>${rm(total)}</span></h3><div class="list">${spent.map(x=>`<div class="it"><button type="button" class="tx" data-exp="${esc(x.id)}"><span class="nm">${esc(x.desc)}</span><span class="sub">${esc(t('money.paidBy',{name:cName(x.paid)}))} · ${esc(splitTxt(x))}</span></button><span class="amt" style="padding-right:6px">${rm(+x.amt||0)}</span></div>`).join('')}</div></div>`;
  }
  if(pays.length)h+=`<div class="grp"><h3><span>${esc(t('money.paidBack'))}</span><span>${pays.length}</span></h3><div class="list">${pays.map(x=>`<div class="it"><button type="button" class="tx" data-pay="${esc(x.id)}"><span class="nm">✓ ${esc(t('money.payRow',{a:cName(x.paid),b:cName((x.split||[])[0])}))}</span></button><span class="amt" style="padding-right:6px">${rm(+x.amt||0)}</span></div>`).join('')}</div></div>`;
  $('money').innerHTML=h;
}
$('money').addEventListener('click',e=>{const b=e.target.closest('[data-exp]');if(b&&needMe()){expSheet(b.dataset.exp);return}
  const s=e.target.closest('[data-settle]');if(s&&guard()&&needMe()){const [f,to,a]=s.dataset.settle.split('|');settleSheet(f,to,+a);return}
  const p=e.target.closest('[data-pay]');if(p&&needMe())unpaySheet(p.dataset.pay)});
$('addExp').addEventListener('click',()=>{if(guard()&&needMe())expSheet(null)});
function settleSheet(f,to,a){
  openSheet(`<h2>${esc(t('pay.title'))}</h2><div class="mut">${esc(t('pay.sub',{a:cName(f),b:cName(to)}))}</div>
    <label>${esc(t('pay.amt'))}<input id="sAmt" type="number" inputmode="decimal" min="0" step="0.01" required value="${a}"></label>${foot('',t('pay.btn'))}`,
    ()=>{if(!guard())return false;const amt=Math.round(parseFloat(sv('sAmt'))*100)/100;if(!(amt>0))return false;
      saveExp({id:uid(),kind:'pay',desc:'',amt,paid:f,split:[to],ts:Date.now()});flash(t('pay.done'))});
}
function unpaySheet(id){const x=exps.get(id);if(!x)return;
  openSheet(`<h2>${esc(t('pay.undoTitle'))}</h2><div class="mut">${esc(t('money.payRow',{a:cName(x.paid),b:cName((x.split||[])[0])}))} · ${rm(+x.amt||0)}</div>${foot('',t('pay.undo'))}`,
    ()=>{if(!guard())return false;exps.delete(x.id);renderMoney();del(tp('expenses/'+x.id));flash(t('pay.undone'),()=>saveExp(x))});
}

/* trip options: edit, WhatsApp summary, calendar, leave */
// Everything you can do with the trip; lives in the trip details sheet (tap the trip name).
function tmenuHtml(){
  const b=(id,txt,cls='')=>`<button type="button" class="btn block ${cls}" data-tm="${id}">${txt}</button>`;
  return `<div class="tmenu">${b('share',ic('link')+esc(t('trip.invite')),'pri')}${trip.start?b('cal',ic('calendar')+esc(t('cal.add'))):''}${b('wa',ic('chat')+esc(t('trip.copyWa')))}
    ${isOwner()?b('edit',ic('edit')+esc(t('trip.edit')))+b('cover',ic('image')+esc(t('cover.change')))+(trip.cover?b('nocover',ic('undo')+esc(t('cover.remove'))):''):''}
    ${camperId?b('leave',esc(t(isOwner()?'trip.delete':'trip.leave')),'del'):''}</div>`}
function tripMenu(){infoSheet()}
function tmenuClick(e){{const x=e.target.closest('[data-tm]');if(!x)return;const k=x.dataset.tm;
    if(k==='wa'){$('sheet').close();copy(waText());return}
    if(k==='edit'){if(guard()&&isOwner())tripSheet();return}if(k==='cover'){tripCover();return}if(k==='nocover'){if(guard()&&isOwner()){const nt={...trip};delete nt.cover;trip=nt;renderAll();put('trips/'+code,nt);$('sheet').close()}return}if(k==='share'){shareSheet();return}if(k==='cal'){calSheet();return}if(k==='leave')leaveSheet()};
}

/* share */
const tripLink=()=>`${APP_URL}#trip-${code}`;
function qrSvg(){if(!window.qrcode)return '';try{const q=window.qrcode(0,'M');q.addData(tripLink());q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){return ''}}
function renderShare(){}
function shareHtml(){const svg=qrSvg();return `${svg?`<div class="qr">${svg}</div>`:''}<div class="mut sm">${esc(t('share.code'))}</div><div class="code">${esc(code)}</div>
  <div class="mut sm" style="max-width:34ch">${t('share.how')}</div>
  <div class="row" style="justify-content:center">${navigator.share?`<button type="button" class="btn pri" data-native>${esc(t('share.native'))}</button>`:''}<button type="button" class="btn ${navigator.share?'':'pri'}" data-copylink>${esc(t('share.copyLink'))}</button><button type="button" class="btn" data-copyinv>${esc(t('share.copyInv'))}</button></div>
  <div class="mut sm" style="word-break:break-all">${esc(tripLink())}</div>`}
async function copy(s){try{await navigator.clipboard.writeText(s);flash(t('copied'))}catch(e){
  const a=document.createElement('textarea');a.value=s;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();
  try{document.execCommand('copy');flash(t('copied'))}catch(_){flash(t('copyFail'))}a.remove()}}
const invite=()=>t('share.invite',{name:trip.name,when:dateLine(trip)?' ('+dateLine(trip)+')':'',where:trip.place?t('share.where',{place:trip.place}):'',link:tripLink(),code});
document.addEventListener('click',e=>{if(e.target.closest('[data-copylink]'))copy(tripLink());if(e.target.closest('[data-copyinv]'))copy(invite());
  if(e.target.closest('[data-native]'))navigator.share({title:trip.name,text:invite().replace(/\n?https?:\S+/,''),url:tripLink()}).catch(()=>{})});
function leaveSheet(){
  if(isOwner()){const w=t('trip.deleteWord');openSheet(`<h2>${esc(t('trip.deleteTitle'))}</h2><div class="mut">${t('trip.deleteSub',{name:esc(trip.name)})}</div>
    <label>${t('trip.deleteType',{w:esc(w)})}<input id="sConfirm" autocomplete="off"></label>${foot('',t('trip.delete'))}`,()=>{if(sv('sConfirm').toUpperCase()!==w){flash(t('trip.deleteNeed',{w}));return false}deleteTrip()});return}
  openSheet(`<h2>${esc(t('trip.leaveTitle'))}</h2><div class="mut">${t('trip.leaveSub',{code:esc(code)})}</div>${foot('',t('trip.leaveBtn'))}`,
    ()=>{db.batch([[tp('campers/'+me.uid),null],[`profiles/${me.uid}/trips/${code}`,null]],onErr);location.hash=''})}
function deleteTrip(){
  const c=code,ops=[];
  for(const x of campers.values())if(x.uid)ops.push([`profiles/${x.uid}/trips/${c}`,null]);
  for(const [col,m] of [['items',items],['meals',meals],['expenses',exps],['plan',plan],['messages',msgs],['checkins',checks],['vouches',vouches]])for(const id of m.keys())ops.push([`trips/${c}/${col}/${id}`,null]);
  for(const id of campers.keys())if(id!==me.uid)ops.push([`trips/${c}/campers/${id}`,null]);
  ops.push([`trips/${c}/campers/${me.uid}`,null],['trips/'+c,null]);
  db.batch(ops,onErr);tripCache.delete(c);location.hash='';flash(t('trip.deleted'));
}

function shopText(){const g=allIng();if(!g.length)return '';let out=t('wa.shop',{name:trip.name})+'\n\n';const by=new Map();
  for(const x of g){const k=campers.has(x.who)?cName(x.who):t('wa.nobody');if(!by.has(k))by.set(k,[]);by.get(k).push(x)}
  for(const [k,a] of by)out+=`*${k}*\n`+a.map(x=>`- ${x.name}${x.qty?' '+x.qty:''} (${x.meal.dish})`).join('\n')+'\n\n';return out.trim()}
function waText(){
  const names=a=>(a||[]).filter(id=>campers.has(id)).map(cName).join(', ');
  let s=`*${trip.name}*\n${[dateLine(trip),trip.place].filter(Boolean).join(' · ')}\n${tripLink()}\n\n*${t('wa.gear')}*\n`;
  for(const c of CATS){const a=sortBy(items,byTs).filter(i=>catOf(i)===c);if(!a.length)continue;s+=`_${catL(c)}_\n`+a.map(i=>`- ${i.name}${i.qty>1?' ×'+i.qty:''}: ${names(i.who)||'-'}`).join('\n')+'\n'}
  const ms=mealsSorted();if(ms.length){s+=`\n*${t('wa.menu')}*\n`;let d=0;for(const m of ms){if(m.day!==d){d=m.day;s+=`_${t('menu.day',{n:d})}${dayLabel(d)?' · '+dayLabel(d):''}_\n`}s+=`- ${slotL(slotOf(m))}: ${m.dish}${names(m.cook)?' ('+names(m.cook)+')':''}\n`}}
  const sh=shopText();if(sh)s+=`\n*${t('wa.ing')}*\n`+sh.split('\n').slice(2).join('\n');
  const {moves}=balances();if(moves.length)s+=`\n\n*${t('wa.money')}*\n`+moves.map(([f,to,a])=>`- ${cName(f)} → ${cName(to)}: ${rm(a)}`).join('\n');
  return s.trim()}

/* ---------- group chat (members only) ---------- */
function startChat(){if(chatUnsub||!code)return;const c=code;
  chatUnsub=db.collection(tp('messages')).onSnapshot(s=>{if(code!==c)return;msgs=new Map(s.docs.map(d=>[d.id,{id:d.id,...d.data()}]));renderChat()},()=>{})}
let chatShown=0,chatFirst=true;
function stopChat(){if(chatUnsub){try{chatUnsub()}catch(e){}}chatUnsub=null;msgs=new Map();chatShown=0;chatFirst=true;$('chatDot').hidden=true}
const seenKey=()=>'camp.seen.'+code;
function renderChat(){
  if(!trip||$('pTrip').hidden)return;
  const list=sortBy(msgs,byTs),box=$('chatList');
  if(!camperId){box.innerHTML=`<div class="card empty">${esc(t('chat.joinFirst'))}<br><br><button class="btn pri" type="button" id="chatJoin">${esc(t('join.join'))}</button></div>`;$('chatForm').hidden=true;$('chatDot').hidden=true;return}
  $('chatForm').hidden=false;
  const near=window.innerHeight+window.scrollY>=document.body.scrollHeight-160;
  let h='',lastDay='',lastU='';const td=today().toDateString();
  for(const m of list){const d=new Date(m.ts||0),dk=d.toDateString();
    if(dk!==lastDay){h+=`<div class="cday">${esc(dk===td?t('chat.today'):d.toLocaleDateString(locale(),{weekday:'short',day:'numeric',month:'short'}))}</div>`;lastDay=dk;lastU=''}
    const mine=m.uid===me.uid,pic=safeImg(m.img),nm=campers.get(m.uid)?.name||m.name||'?',tm=d.toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'});
    h+=`<div class="msg${mine?' mine':''}">${!mine&&lastU!==m.uid?`<div class="mn">${campers.has(m.uid)?av(m.uid):avatar(nm,'#888','')}<b class="clip">${esc(nm)}</b></div>`:''}<div class="bub${pic?' pic':''}"${mine?` data-msg="${esc(m.id)}" role="button" tabindex="0"`:''}>${pic?`<img class="cimg" src="${esc(pic)}" alt="${esc(t('chat.photo'))}" data-pic="${esc(m.id)}" loading="lazy">`:''}${m.text&&m.text!==PHOTO_TEXT?`<span class="ctx">${esc(m.text)}</span>`:''}<span class="mt">${esc(tm)}</span></div></div>`;
    lastU=m.uid}
  box.innerHTML=h||`<div class="card empty">${esc(t('chat.empty'))}</div>`;
  // photos get their height only once loaded: keep the chat pinned to the newest message meanwhile
  box.querySelectorAll('img').forEach(im=>{if(!im.complete)im.addEventListener('load',()=>{
    if(tab==='Chat'&&window.innerHeight+window.scrollY>=document.body.scrollHeight-im.offsetHeight-200)window.scrollTo(0,document.body.scrollHeight)},{once:true})});
  const last=list.length?list[list.length-1].ts||0:0;
  const lastMine=list.length&&list[list.length-1].uid===me.uid,grew=list.length!==chatShown;chatShown=list.length;
  if(tab==='Chat'){if(last>ls.get(seenKey(),0))ls.set(seenKey(),last);if(near||(grew&&lastMine)||chatFirst){chatFirst=false;requestAnimationFrame(()=>window.scrollTo(0,document.body.scrollHeight))}}
  const seen=ls.get(seenKey(),0);
  $('chatDot').hidden=tab==='Chat'||!list.some(m=>m.uid!==me.uid&&(m.ts||0)>seen);
}
$('chatForm').addEventListener('submit',e=>{e.preventDefault();if(!guard()||!needMe())return;
  const v=$('chatIn').value.trim().slice(0,MSG_MAX);if(!v)return;
  const id=uid(),m={uid:me.uid,name:myName(),text:v,ts:Date.now()};
  msgs.set(id,{id,...m});put(tp('messages/'+id),m);$('chatIn').value='';renderChat();
  requestAnimationFrame(()=>window.scrollTo(0,document.body.scrollHeight))});
/* photos in chat: shrunk on the phone to a JPEG of ~100-250 KB and kept in the message itself
   (no file storage needed; a Firestore document holds up to 1 MB) */
const PHOTO_TEXT='📷';
async function chatPhoto(file){
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
    for(const [side,q] of [[1280,.72],[1024,.62],[800,.55]]){
      const k=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const d=c.toDataURL('image/jpeg',q);if(d.length<700000)return d}
    return null}finally{URL.revokeObjectURL(url)}}
$('chatPic').addEventListener('click',()=>{if(guard()&&needMe())$('chatFile').click()});
$('chatFile').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  let d=null;try{d=await chatPhoto(f)}catch(_){}
  if(!d){flash(t('set.bad'));return}
  const cap=$('chatIn').value.trim().slice(0,MSG_MAX),id=uid(),m={uid:me.uid,name:myName(),text:cap||PHOTO_TEXT,img:d,ts:Date.now()};
  msgs.set(id,{id,...m});put(tp('messages/'+id),m);$('chatIn').value='';renderChat();
  requestAnimationFrame(()=>window.scrollTo(0,document.body.scrollHeight))});
$('chatList').addEventListener('click',e=>{
  const p=e.target.closest('[data-pic]');if(p){const m=msgs.get(p.dataset.pic);if(m&&safeImg(m.img))openSheet(`<img class="cfull" src="${esc(safeImg(m.img))}" alt="">${closeFoot()}`,null);return}
  const b=e.target.closest('[data-msg]');if(!b)return;const m=msgs.get(b.dataset.msg);if(!m||m.uid!==me.uid)return;
  openSheet(`<h2>${esc(t('chat.delTitle'))}</h2><div class="card" style="padding:12px 14px;white-space:pre-wrap;overflow-wrap:anywhere">${safeImg(m.img)?`<img class="cimg" src="${esc(safeImg(m.img))}" alt="">`:''}${m.text!==PHOTO_TEXT||!m.img?esc(m.text):''}</div>${foot('',t('chat.delBtn'))}`,
    ()=>{msgs.delete(m.id);renderChat();del(tp('messages/'+m.id))})});

/* ---------- bottom sheets ---------- */
let sheetSubmit=null;
function openSheet(html,onSubmit){$('sheetForm').innerHTML='<div class="grab"></div>'+html;sheetSubmit=onSubmit;if(!$('sheet').open)$('sheet').showModal()}
$('sheetForm').addEventListener('submit',async e=>{e.preventDefault();if(!sheetSubmit){$('sheet').close();return}const ok=await sheetSubmit(e);if(ok!==false)$('sheet').close()});
$('sheet').addEventListener('close',()=>{setState=null});
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')||e.target.closest('[data-close]')){$('sheet').close();return}
  const x=e.target.closest('[data-tog]');if(x){if(x.hasAttribute('data-single'))x.parentElement.querySelectorAll('[data-tog]').forEach(y=>y!==x&&y.setAttribute('aria-pressed','false'));x.setAttribute('aria-pressed',x.getAttribute('aria-pressed')!=='true')}});
const picked=box=>[...$('sheetForm').querySelectorAll(`#${box} [data-tog][aria-pressed=true]`)].map(b=>b.dataset.tog);
const camperChips=(box,sel,single)=>`<div class="chips" id="${box}">${sortBy(campers,byTs).map(c=>`<button type="button" class="chip" data-tog="${esc(c.id)}" ${single?'data-single':''} aria-pressed="${sel.includes(c.id)}">${av(c.id)}<span class="clip">${esc(c.name)}</span></button>`).join('')||`<span class="mut sm">${esc(t('sheet.noCampers'))}</span>`}</div>`;
const sv=id=>($(id)?.value||'').trim();
const foot=(delBtn,ok)=>`<div class="foot">${delBtn?`<button type="button" class="btn del" id="sDel">${esc(delBtn)}</button>`:'<span></span>'}<div class="row"><button type="button" class="btn" data-close>${esc(t('sheet.cancel'))}</button><button class="btn pri" type="submit">${esc(ok||t('sheet.save'))}</button></div></div>`;
const closeFoot=()=>`<div class="foot"><span></span><button type="button" class="btn" data-close>${esc(t('sheet.close'))}</button></div>`;

function itemSheet(id){const it=items.get(id);if(!it)return;
  openSheet(`<h2>${esc(t('item.edit'))}</h2>
   <label>${esc(t('item.name'))}<input id="sName" required maxlength="60" value="${esc(it.name)}"></label>
   <div class="g2"><label>${esc(t('gear.category'))}<select id="sCat">${CATS.map(c=>`<option value="${c}" ${c===catOf(it)?'selected':''}>${esc(catL(c))}</option>`).join('')}</select></label><label>${esc(t('item.qty'))}<input id="sQty" type="number" min="1" max="99" value="${esc(it.qty||1)}"></label></div>
   <label>${esc(t('item.note'))}<input id="sNote" maxlength="80" value="${esc(it.note||'')}" placeholder="${esc(t('item.notePh'))}"></label>
   <div><div class="lbl">${esc(t('item.who'))}</div>${camperChips('sWho',it.who||[])}</div>${foot(t('item.del'))}`,
   ()=>{if(!guard())return false;const name=sv('sName');if(!name)return false;saveItem({...it,name,cat:sv('sCat'),qty:Math.max(1,+sv('sQty')||1),note:sv('sNote'),who:picked('sWho')})});
  $('sDel').onclick=()=>{if(!guard())return;$('sheet').close();items.delete(id);renderItems();renderStats();del(tp('items/'+id));flash(t('item.deleted',{name:it.name}),()=>saveItem(it))};
}

let mIng=[];
function mealSheet(id,slot){const m=id?meals.get(id):null,n=nDays(),d0=m?m.day:(day==='shop'?1:day),s0=m?slotOf(m):(SLOTS.includes(slot)?slot:'dinner');
  mIng=(m?.ing||[]).map(x=>({...x}));if(!mIng.length)mIng=[{name:'',qty:'',who:''}];
  openSheet(`<h2>${esc(t(m?'meal.edit':'meal.new'))}</h2>
   <div class="g2"><label>${esc(t('meal.day'))}<select id="sDay">${Array.from({length:n},(_,k)=>`<option value="${k+1}" ${d0===k+1?'selected':''}>${esc(t('menu.day',{n:k+1}))}${dayLabel(k+1)?' · '+esc(dayLabel(k+1)):''}</option>`).join('')}</select></label>
   <label>${esc(t('meal.time'))}<select id="sSlot">${SLOTS.map(s=>`<option value="${s}" ${s===s0?'selected':''}>${esc(slotL(s))}</option>`).join('')}</select></label></div>
   <label>${esc(t('meal.dish'))}<input id="sDish" required maxlength="80" value="${esc(m?.dish||'')}" placeholder="${esc(t('meal.dishPh'))}"></label>
   <div><div class="lbl">${esc(t('meal.cooks'))}</div>${camperChips('sCook',m?.cook||[])}</div>
   <div><div class="lbl">${esc(t('meal.ing'))}</div><div id="sIng" style="display:grid;gap:8px"></div><button type="button" class="btn" id="sIngAdd" style="margin-top:8px">${esc(t('meal.addIng'))}</button></div>${foot(m?t('meal.del'):'')}`,
   ()=>{if(!guard())return false;const dish=sv('sDish');if(!dish)return false;readIng();const d=+sv('sDay');day=d;
     saveMeal({id:m?m.id:uid(),day:d,slot:sv('sSlot'),dish,cook:picked('sCook'),ing:mIng.filter(g=>g.name),ts:m?m.ts:Date.now()})});
  drawIng();
  $('sIngAdd').onclick=()=>{readIng();mIng.push({name:'',qty:'',who:''});drawIng();const r=$('sIng').querySelectorAll('.n');r[r.length-1].focus()};
  $('sIng').onclick=e=>{const x=e.target.closest('[data-x]');if(!x)return;readIng();mIng.splice(+x.dataset.x,1);drawIng()};
  $('sIng').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();$('sIngAdd').click()}};
  if(m)$('sDel').onclick=()=>{if(!guard())return;$('sheet').close();meals.delete(m.id);renderMenu();renderStats();del(tp('meals/'+m.id));flash(t('item.deleted',{name:m.dish}),()=>saveMeal(m))};
  if(!m)$('sDish').focus();
}
function readIng(){mIng=[...$('sIng').querySelectorAll('.ingrow')].map(r=>({name:r.querySelector('.n').value.trim(),qty:r.querySelector('.qq').value.trim(),who:r.querySelector('select').value}))}
function drawIng(){const cs=sortBy(campers,byTs);
  $('sIng').innerHTML=mIng.map((g,i)=>`<div class="ingrow"><input class="n" placeholder="${esc(t('meal.ingPh'))}" maxlength="60" value="${esc(g.name)}" aria-label="${esc(t('meal.ingName'))}"><input class="qq" placeholder="${esc(t('meal.qtyPh'))}" maxlength="20" value="${esc(g.qty)}" aria-label="${esc(t('item.qty'))}">
   <select aria-label="${esc(t('meal.whoBuys'))}"><option value="">${esc(t('meal.whoBuys'))}</option>${cs.map(c=>`<option value="${esc(c.id)}" ${c.id===g.who?'selected':''}>${esc(c.name)}</option>`).join('')}</select><button type="button" class="x" data-x="${i}" aria-label="${esc(t('meal.rmIng'))}">×</button></div>`).join('')}

function expSheet(id){const x=id?exps.get(id):null,all=!(x?.split||[]).filter(i=>campers.has(i)).length;
  openSheet(`<h2>${esc(t(x?'exp.edit':'exp.new'))}</h2>
   <label>${esc(t('exp.desc'))}<input id="sDesc" required maxlength="60" value="${esc(x?.desc||'')}" placeholder="${esc(t('exp.descPh'))}"></label>
   <label>${esc(t('exp.amt'))}<input id="sAmt" type="number" inputmode="decimal" min="0" step="0.01" required value="${esc(x?.amt??'')}" placeholder="0.00"></label>
   <div><div class="lbl">${esc(t('exp.paid'))}</div>${camperChips('sPaid',[x?x.paid:(camperId||'')],1)}</div>
   <div><div class="lbl">${esc(t('exp.split'))}</div><div class="chips"><button type="button" class="chip" id="sAll" aria-pressed="${all}">${ic('users')} ${esc(t('exp.everyone'))}</button></div>
     <div id="sSplitBox" ${all?'hidden':''} style="margin-top:8px">${camperChips('sSplit',all?[]:x.split)}</div><div class="mut sm" id="sEach" style="margin-top:8px"></div></div>${foot(x?t('exp.del'):'')}`,
   ()=>{if(!guard())return false;const desc=sv('sDesc'),amt=Math.round(parseFloat(sv('sAmt'))*100)/100,paid=picked('sPaid')[0];
     if(!desc||!(amt>0)){flash(t('exp.need'));return false}if(!paid){flash(t('exp.needPaid'));return false}
     const everyone=$('sAll').getAttribute('aria-pressed')==='true',sp=everyone?[]:picked('sSplit');if(!everyone&&!sp.length){flash(t('exp.needSplit'));return false}
     saveExp({id:x?x.id:uid(),desc,amt,paid,split:sp.length===campers.size?[]:sp,ts:x?x.ts:Date.now()})});
  const each=()=>{const a=parseFloat($('sAmt').value)||0,everyone=$('sAll').getAttribute('aria-pressed')==='true',n=everyone?campers.size:picked('sSplit').length;
    $('sEach').textContent=a>0&&n?t('exp.each',{amt:rm(a/n),n}):''};
  $('sAll').onclick=()=>{const on=$('sAll').getAttribute('aria-pressed')!=='true';$('sAll').setAttribute('aria-pressed',on);$('sSplitBox').hidden=on;setTimeout(each)};
  $('sAmt').oninput=each;$('sSplitBox').addEventListener('click',()=>setTimeout(each));each();
  if(x)$('sDel').onclick=()=>{if(!guard())return;$('sheet').close();exps.delete(x.id);renderMoney();del(tp('expenses/'+x.id));flash(t('item.deleted',{name:x.desc}),()=>saveExp(x))};
}

/* add camper: friends from earlier trips, or a name-only spot */
async function friendList(){
  const out=new Map();
  await Promise.all([...myTrips.keys()].filter(c=>c!==code).map(async c=>{const tr=await loadTrip(c);
    for(const p of tr?.campers||[])if(p.uid&&p.uid!==me.uid&&!campers.has(p.uid)&&!out.has(p.uid))out.set(p.uid,{uid:p.uid,name:p.name,photo:p.photo||'',color:p.color})}));
  return [...out.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
}
async function addCamperSheet(){
  openSheet(`<h2>${esc(t('add.title'))}</h2><div class="lbl">${esc(t('add.friends'))}</div><div id="sFriends" class="chips"><span class="mut sm">${esc(t('add.finding'))}</span></div>
   <div class="lbl" style="margin-top:6px">${esc(t('add.noApp'))}</div>
   <div class="row"><input id="sCN" class="grow" maxlength="${NAME_MAX}" placeholder="${esc(t('add.namePh'))}"><button type="submit" class="btn pri">${esc(t('create.add'))}</button></div>
   <div class="mut sm">${esc(t('add.newFriend'))}</div>${closeFoot()}`,
   ()=>{const name=sv('sCN').slice(0,NAME_MAX);if(!name){flash(t('add.needName'));return false}if(!guard())return false;
     saveCamper({id:'n'+uid(),name,photo:'',color:freeColor(),uid:'',ts:Date.now()});flash(t('add.added',{name}))});
  const fr=await friendList();
  const box=$('sFriends');if(!box)return;
  box.innerHTML=fr.length?fr.map(f=>`<button type="button" class="chip" data-friend="${esc(f.uid)}">${avatar(f.name,f.color,f.photo)}<span class="clip">${esc(f.name)}</span> <span class="mut">+</span></button>`).join(''):`<span class="mut sm">${esc(t('add.noFriends'))}</span>`;
  box.onclick=e=>{const b=e.target.closest('[data-friend]');if(!b||!guard())return;const f=fr.find(x=>x.uid===b.dataset.friend);if(!f)return;
    const now=Date.now(),col=freeColor();
    db.batch([[tp('campers/'+f.uid),{name:f.name,photo:f.photo,color:col,uid:f.uid,ts:now}],[`profiles/${f.uid}/trips/${code}`,{ts:now,by:me.uid}]],onErr);
    campers.set(f.uid,{id:f.uid,name:f.name,photo:f.photo,color:col,uid:f.uid,ts:now});renderAll();
    b.remove();flash(t('add.addedTrip',{name:f.name}));};
}

function camperSheet(id){const c=campers.get(id);if(!c)return;
  const tk=tasksOf(id),li=[...tk.its.map(i=>`${ic('backpack')} ${esc(i.name)}${i.qty>1?' ×'+esc(i.qty):''}`),...tk.ck.map(m=>`${ic('chef')} ${esc(t('cs.cook',{dish:m.dish}))} <span class="mut">(${esc(mealLabel(m))})</span>`),...tk.by.map(g=>`${ic('cart')} ${esc(g.name)}${g.qty?' '+esc(g.qty):''}`)];
  const self=id===me.uid,spot=!c.uid,canRename=self||(spot&&camperId),canRemove=!self&&camperId&&(isOwner()||spot);
  openSheet(`<div class="row">${av(id,1)}<h2 class="grow clip">${esc(c.name)}</h2>${self?`<span class="cd">${esc(t('camp.you'))}</span>`:''}</div>
   ${c.uid?`<button type="button" class="btn ghost" id="sProfile">${esc(self?t('nav.me'):t('cs.profile',{name:c.name}))}</button>`:''}
   <div class="lbl" style="margin:0">${esc(t('cs.inTrip'))}</div>
   ${li.length?`<div class="list">${li.map(x=>`<div class="it" style="min-height:48px"><span class="tx">${x}</span></div>`).join('')}</div>`:`<div class="card empty">${esc(t('cs.nothing'))}</div>`}
   ${canRename?`<label>${esc(t(self?'cs.yourName':'cs.rename'))}<input id="sCN" maxlength="${NAME_MAX}" value="${esc(c.name)}"></label>`:(c.uid?`<div class="mut sm">${esc(t('cs.ownerOnly'))}</div>`:'')}
   <div class="foot">${canRemove?`<button type="button" class="btn del" id="sDel">${esc(t('cs.remove'))}</button>`:'<span></span>'}<div class="row"><button type="button" class="btn" data-close>${esc(t('sheet.close'))}</button>${canRename?`<button class="btn pri" type="submit">${esc(t('sheet.save'))}</button>`:''}</div></div>`,
   ()=>{if(!canRename)return;const name=sv('sCN').slice(0,NAME_MAX);if(!name||name===c.name)return;if(!guard())return false;
     if(self)updateMe({name});else saveCamper({...c,name})});
  const pb=$('sProfile');if(pb)pb.onclick=()=>{$('sheet').close();location.hash=self?'me':'u-'+c.uid};
  const d=$('sDel');if(d)d.onclick=()=>{if(!guard())return;$('sheet').close();
    const ops=[[tp('campers/'+id),null]];if(c.uid)ops.push([`profiles/${c.uid}/trips/${code}`,null]);
    campers.delete(id);renderAll();db.batch(ops,onErr);flash(t('cs.removed',{name:c.name}))};
}

function tripSheet(){const tr=trip;
  openSheet(`<h2>${esc(t('ts.title'))}</h2>
   <label>${esc(t('create.name'))}<input id="sTN" required maxlength="50" value="${esc(tr.name)}"></label>
   <label>${esc(t('create.place'))}<input id="sTP" maxlength="60" value="${esc(tr.place||'')}"></label>
   <div class="g2"><label>${esc(t('create.start'))}<input id="sTS" type="date" value="${esc(tr.start||'')}"></label><label>${esc(t('create.end'))}<input id="sTE" type="date" value="${esc(tr.end||'')}"></label>
   <label>${esc(t('create.checkin'))}<input id="sTI" type="time" step="900" value="${esc(tr.checkin||'')}"></label><label>${esc(t('create.checkout'))}<input id="sTO" type="time" step="900" value="${esc(tr.checkout||'')}"></label></div>
   <label>${esc(t('ts.days'))}<input id="sTD" type="number" min="1" max="14" value="${esc(tr.days||3)}"></label>${foot('')}`,
   ()=>{if(!guard())return false;const name=sv('sTN');if(!name)return false;const s=sv('sTS');let e=sv('sTE');if(s&&(!e||e<s))e=s;
     const nt={...trip,name,place:sv('sTP'),start:s,end:e,checkin:sv('sTI'),checkout:sv('sTO'),days:Math.min(14,Math.max(1,+sv('sTD')||3))};trip=nt;renderAll();put('trips/'+code,nt)});
}
/* ---------- add to calendar ---------- */
// One event for the whole trip: from check-in to check-out when set, otherwise all-day.
// Times are local ("floating"), so the calendar shows them as written.
function calEvent(){
  const ymd=s=>s.replace(/-/g,''),hm=s=>s.replace(':','')+'00',end=trip.end||trip.start;
  const nextDay=s=>{const d=parseD(s);d.setDate(d.getDate()+1);return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')};
  const timed=!!(trip.checkin&&trip.checkout);
  return {timed,from:timed?ymd(trip.start)+'T'+hm(trip.checkin):ymd(trip.start),to:timed?ymd(end)+'T'+hm(trip.checkout):nextDay(end),
    title:trip.name,place:trip.place||'',details:t('cal.details',{link:tripLink()})};
}
function calSheet(){if(!trip?.start)return;const ev=calEvent();
  const g='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(ev.title)+'&dates='+ev.from+'/'+ev.to
    +(ev.place?'&location='+encodeURIComponent(ev.place):'')+'&details='+encodeURIComponent(ev.details);
  openSheet(`<h2>${esc(t('cal.add'))}</h2><div class="mut sm" style="margin-top:-6px">${esc(dateLine(trip))}${ev.timed?` · ${esc(t('create.checkin'))} ${esc(fmtTime(trip.checkin))} → ${esc(t('create.checkout'))} ${esc(fmtTime(trip.checkout))}`:''}</div>
    <a class="btn pri block calbtn" href="${esc(g)}" target="_blank" rel="noopener">${esc(t('cal.google'))}</a>
    <button type="button" class="btn dark block" id="sIcs">${esc(t('cal.apple'))}</button>
    <div class="mut sm">${esc(t('cal.note'))}</div>${closeFoot()}`,null);
  $('sIcs').onclick=()=>{
    const x=s=>String(s).replace(/\\/g,'\\\\').replace(/[,;]/g,m=>'\\'+m).replace(/\n/g,'\\n');
    const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
    const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Jom Camping//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',
      'UID:'+code+'@jom-camping','DTSTAMP:'+stamp,
      (ev.timed?'DTSTART:':'DTSTART;VALUE=DATE:')+ev.from,(ev.timed?'DTEND:':'DTEND;VALUE=DATE:')+ev.to,
      'SUMMARY:'+x(ev.title),...(ev.place?['LOCATION:'+x(ev.place)]:[]),'DESCRIPTION:'+x(ev.details),'URL:'+tripLink(),
      'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
    a.download=(trip.name.replace(/[^\w\s-]/g,'').trim()||'trip')+'.ics';document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)};
}
function shareSheet(){if(!trip)return;openSheet(`<h2 style="text-align:center">${esc(t('share.sheet',{name:trip.name}))}</h2><div class="share" style="padding:0">${shareHtml()}</div>${closeFoot()}`,null)}

/* ---------- install (PWA) ---------- */
let deferredPrompt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function drawInstall(){$('installBox').hidden=standalone()||ls.get('camp.noinstall',false)||!(deferredPrompt||isIOS)}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;drawInstall()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;drawInstall()});
$('installBtn').addEventListener('click',async()=>{
  if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice.catch(()=>{});deferredPrompt=null;drawInstall();return}
  openSheet(`<h2>${esc(t('install.iosTitle'))}</h2><ol style="margin:0;padding-left:20px;line-height:1.9">${t('install.ios')}</ol><div class="foot"><span></span><button type="button" class="btn pri" data-close>${esc(t('sheet.ok'))}</button></div>`,null)});
$('installX').addEventListener('click',()=>{ls.set('camp.noinstall',true);drawInstall()});
drawInstall();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
// GitHub Pages lets browsers keep the page for up to 10 minutes, so a fresh release can be
// missed. Ask the server which release is current (on open and when the app comes back to
// the front) and reload once if this page is older.
async function checkRelease(){
  try{const html=await (await fetch(location.pathname,{cache:'no-cache'})).text(),v=(/app\.js(\?v=\d+)/.exec(html)||[])[1];
    if(!v||v===V)return;const k='camp.reloadedFor';if(sessionStorage.getItem(k)===v)return;sessionStorage.setItem(k,v);location.reload()}catch(e){}}
if(location.protocol==='https:'){checkRelease();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkRelease()})}

/* ---------- boot ---------- */
applyStatic();drawLangs();
show('pLogin');$('loginBtn').disabled=true;$('loginSub').textContent=t('login.loading');
(async()=>{
  const r=await initDB();db=r.db;auth=r.auth;$('loginBtn').disabled=false;showLogin();
  if(r.db.mode==='local'){$('demoBar').hidden=false;$('demoBar').textContent=t(r.error?'demo.offline':'demo.local')}
  if(auth.redirectError&&auth.redirectError.code!=='auth/no-auth-event')$('loginMsg').textContent=t('login.err.other');
  auth.onChange(u=>{onUser(u)});
})();
