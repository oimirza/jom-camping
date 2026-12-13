// Data layer: Firebase Firestore when config.js is filled in, otherwise a
// local store in this browser (demo mode). Both expose the same small API:
// db.doc(path).set/get/delete/onSnapshot, db.collection(path).get/onSnapshot/doc(id), db.batch(ops).
import { firebaseConfig } from './config.js';

const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

function localDB() {
  const K = 'camp.ldb';
  let m = ls.get(K, {});
  const subs = new Set();
  const save = () => { ls.set(K, m); subs.forEach(f => f()); };
  const meta = { fromCache: false, hasPendingWrites: false };
  const sd = p => ({ id: p.split('/').pop(), exists: p in m, data: () => m[p], metadata: meta });
  const kids = c => { const n = c.split('/').length + 1; return Object.keys(m).filter(k => k.startsWith(c + '/') && k.split('/').length === n).map(sd); };
  const sub = run => { subs.add(run); setTimeout(run); return () => subs.delete(run); };
  const doc = p => ({
    set: async d => { m[p] = JSON.parse(JSON.stringify(d)); save(); },
    delete: async () => { delete m[p]; save(); },
    get: async () => sd(p),
    onSnapshot: f => sub(() => f(sd(p))),
    collection: c => coll(p + '/' + c),
  });
  const coll = c => ({
    doc: id => doc(c + '/' + id),
    get: async () => ({ docs: kids(c), metadata: meta }),
    onSnapshot: f => sub(() => f({ docs: kids(c), metadata: meta })),
  });
  const batch = async ops => { for (const [p, d] of ops) m[p] = JSON.parse(JSON.stringify(d)); save(); };
  let id = ls.get('camp.device', '');
  if (!id) { id = 'dev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); ls.set('camp.device', id); }
  // keep other tabs of this browser in step
  addEventListener('storage', e => { if (e.key === K) { m = ls.get(K, {}); subs.forEach(f => f()); } });
  return { db: { doc, collection: coll, batch, mode: 'local' }, uid: id };
}

export async function initDB() {
  if (!firebaseConfig || !firebaseConfig.apiKey) return localDB();
  try {
    const [{ initializeApp }, auth, fs] = await Promise.all([
      import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js'),
    ]);
    const app = initializeApp(firebaseConfig);
    let f;
    try { f = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
    catch (e) { f = fs.getFirestore(app); }
    const a = auth.getAuth(app);
    const user = await new Promise((res, rej) => {
      const un = auth.onAuthStateChanged(a, u => {
        un();
        if (u) res(u); else auth.signInAnonymously(a).then(c => res(c.user), rej);
      });
    });
    const wd = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
    const wq = s => ({ docs: s.docs.map(wd), metadata: s.metadata });
    const doc = p => {
      const r = fs.doc(f, p);
      return {
        set: d => fs.setDoc(r, d),
        delete: () => fs.deleteDoc(r),
        get: async () => wd(await fs.getDoc(r)),
        onSnapshot: (n, e) => fs.onSnapshot(r, s => n(wd(s)), e),
        collection: c => coll(p + '/' + c),
      };
    };
    const coll = p => {
      const r = fs.collection(f, p);
      return {
        doc: id => doc(p + '/' + id),
        get: async () => wq(await fs.getDocs(r)),
        onSnapshot: (n, e) => fs.onSnapshot(r, s => n(wq(s)), e),
      };
    };
    // Writes land in the local cache at once; commit resolves when the server confirms.
    const batch = async (ops, onErr) => {
      for (let i = 0; i < ops.length; i += 400) {
        const b = fs.writeBatch(f);
        ops.slice(i, i + 400).forEach(([p, d]) => b.set(fs.doc(f, p), d));
        b.commit().catch(e => onErr && onErr(e));
      }
    };
    return { db: { doc, collection: coll, batch, mode: 'firebase' }, uid: user.uid };
  } catch (e) {
    console.error('Firebase gagal:', e);
    const l = localDB();
    l.error = String((e && e.message) || e);
    return l;
  }
}
