// Data + login layer.
// With config.js filled in: Firebase Firestore and Google sign-in.
// Without it: a local store in this browser with a pretend login (for development).
// Both expose the same small API:
//   db.doc(path).set/get/delete/onSnapshot, db.collection(path).get/onSnapshot/doc(id)/latest(field),
//   db.batch([[path, data | null], ...], onErr)   (null deletes; returns at once)
//   db.commit(ops) waits until written (throws on failure); db.now() = server time; auth.reauth(), auth.deleteAccount()
//   auth.onChange(cb), auth.signIn(), auth.signOut()
const V = new URL(import.meta.url).search; // same ?v= as app.js

const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const cleanUser = u => u && ({ uid: u.uid, name: (u.displayName || u.name || '').slice(0, 24), photo: u.photoURL || u.photo || '' });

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
    latest: async k => kids(c).map(d => d.data()).sort((a, b) => (b[k] || 0) - (a[k] || 0))[0] || null,
  });
  const batch = async ops => { for (const [p, d] of ops) { if (d === null) delete m[p]; else m[p] = JSON.parse(JSON.stringify(d)); } save(); };
  const commit = batch;
  addEventListener('storage', e => { if (e.key === K) { m = ls.get(K, {}); subs.forEach(f => f()); } });

  const cbs = new Set();
  const emit = () => { const u = ls.get('camp.devuser', null); cbs.forEach(cb => cb(u)); };
  const auth = {
    onChange(cb) { cbs.add(cb); setTimeout(() => cb(ls.get('camp.devuser', null))); return () => cbs.delete(cb); },
    async signIn() {
      const n = ls.get('camp.devcount', 0) + 1; ls.set('camp.devcount', n);
      ls.set('camp.devuser', { uid: 'dev' + Date.now().toString(36), name: 'Demo ' + n, photo: '' }); emit();
    },
    async signOut() { ls.del('camp.devuser'); emit(); },
    async reauth() {},
    async deleteAccount() { ls.del('camp.devuser'); emit(); },
  };
  return { db: { doc, collection: coll, batch, commit, now: () => Date.now(), mode: 'local' }, auth };
}

export async function initDB() {
  const { firebaseConfig } = await import('./config.js' + V);
  if (!firebaseConfig || !firebaseConfig.apiKey) return localDB();
  try {
    const [{ initializeApp }, A, fs] = await Promise.all([
      import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js'),
    ]);
    const app = initializeApp(firebaseConfig);
    let f;
    try { f = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
    catch (e) { f = fs.getFirestore(app); }
    const a = A.getAuth(app);
    let redirectError = null;
    try { await A.getRedirectResult(a); } catch (e) { redirectError = e; }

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
        latest: async k => { const s = await fs.getDocs(fs.query(r, fs.orderBy(k, 'desc'), fs.limit(1))); return s.empty ? null : s.docs[0].data(); },
      };
    };
    // Writes land in the local cache at once; commit resolves when the server confirms.
    // Chunks of 450 go one after another, in order: a later chunk (e.g. the trip doc itself)
    // must not land before an earlier one, or the rules can no longer tell who the leader is.
    // Returns at once (writes show from the local cache, also offline); the chunks commit in the background.
    const batch = async (ops, onErr) => {
      const chunks = [];
      for (let i = 0; i < ops.length; i += 450) {
        const b = fs.writeBatch(f);
        ops.slice(i, i + 450).forEach(([p, d]) => d === null ? b.delete(fs.doc(f, p)) : b.set(fs.doc(f, p), d));
        chunks.push(b);
      }
      if (chunks.length === 1) { chunks[0].commit().catch(e => onErr && onErr(e)); return; }
      (async () => { for (const b of chunks) { try { await b.commit(); } catch (e) { if (onErr) onErr(e); return; } } })();
    };
    const provider = new A.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const auth = {
      redirectError,
      onChange: cb => A.onAuthStateChanged(a, u => cb(u && !u.isAnonymous ? cleanUser(u) : null)),
      async signIn() {
        try { await A.signInWithPopup(a, provider); }
        catch (e) {
          if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'].includes(e.code))
            return A.signInWithRedirect(a, provider);
          throw e;
        }
      },
      async signOut() {
        await A.signOut(a);
        // drop the cached data of this account from the device
        try { await fs.terminate(f); await fs.clearIndexedDbPersistence(f); } catch (e) {}
        location.reload();
      },
      // Google asks again before an account is deleted (deleting needs a fresh sign-in)
      async reauth() { await A.reauthenticateWithPopup(a.currentUser, provider); },
      async deleteAccount() {
        try { await A.deleteUser(a.currentUser); } catch (e) { console.warn('deleteUser', e); }
        await auth.signOut();
      },
    };
    const commit = async ops => {
      for (let i = 0; i < ops.length; i += 450) {
        const b = fs.writeBatch(f);
        ops.slice(i, i + 450).forEach(([p, d]) => d === null ? b.delete(fs.doc(f, p)) : b.set(fs.doc(f, p), d));
        await b.commit();
      }
    };
    // server time: Firestore fills it in when the write reaches the server (rules can check it)
    return { db: { doc, collection: coll, batch, commit, now: () => fs.serverTimestamp(), mode: 'firebase' }, auth };
  } catch (e) {
    console.error('Firebase gagal:', e);
    const l = localDB();
    l.error = String((e && e.message) || e);
    return l;
  }
}
