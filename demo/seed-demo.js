// Demo seed: one full trip with 10 campers. Run in the demo page's console (localhost only).
(() => {
  const K = 'camp.ldb', m = JSON.parse(localStorage.getItem(K) || '{}');
  const me = JSON.parse(localStorage.getItem('camp.devuser') || 'null') || { uid: 'devmxlg8o1l', name: 'Siti', photo: '' };
  const CODE = 'SGCK26', T = `trips/${CODE}`, base = Date.now() - 6 * 864e5;
  let n = 0; const ts = () => base + (n++) * 60000, id = () => 'sd' + (n++).toString(36) + Math.random().toString(36).slice(2, 7);
  for (const k of Object.keys(m)) if (k === T || k.startsWith(T + '/') || k.endsWith('/' + CODE) || k.includes(`/bags/${CODE}/`)) delete m[k];

  const C = {
    me:    { name: me.name, uid: me.uid, color: '#2a9d8f' },
    hafiz: { name: 'Hafiz', uid: 'devhafiz01', color: '#e07a5f' },
    aina:  { name: 'Aina', uid: 'devaina02', color: '#d1495b' },
    amir:  { name: 'Amir', uid: 'devamir03', color: '#3d8bbf' },
    mira:  { name: 'Mira', uid: 'devmira04', color: '#8e6cb8' },
    zul:   { name: 'Zul', uid: 'devzul05', color: '#f2b84b' },
    dan:   { name: 'Danial', uid: 'devdan06', color: '#4f6d9a' },
    farah: { name: 'Farah', uid: '', color: '#b5838d' },
    long:  { name: 'Kak Long', uid: '', color: '#c97b2a' },
    ijat:  { name: 'Ijat', uid: '', color: '#6a994e' },
  };
  const cid = k => C[k].uid || 'n' + k;
  m[T] = { name: 'Sungai Congkak Weekend', place: 'Sungai Congkak, Hulu Langat', start: '2026-12-19', end: '2026-12-21',
    checkin: '15:00', checkout: '12:00', days: 3, owner: me.uid, ts: ts() };
  for (const k in C) m[`${T}/campers/${cid(k)}`] = { name: C[k].name, uid: C[k].uid, photo: '', color: C[k].color, ts: ts() };
  m[`profiles/${me.uid}/trips/${CODE}`] = { ts: base };

  // other people's public profiles (they would normally fill these in themselves)
  const prof = (k, camped, extra, show) => {
    const st = { camped, upcoming: 1, nights: camped * 2, led: 0, cooked: 0, brought: 0, bought: 0, paid: 0, mates: 9, longest: 3, ...extra };
    const earned = [['first', 'camped', 1], ['certified', 'camped', 3], ['veteran', 'camped', 10], ['leader', 'led', 1], ['cooker', 'cooked', 5],
      ['provider', 'brought', 20], ['runner', 'bought', 10], ['banker', 'paid', 5], ['squad', 'mates', 10], ['longhaul', 'longest', 4], ['stargazer', 'nights', 10]]
      .filter(([, s, v]) => st[s] >= v).map(([b]) => b);
    const trips = [{ n: 'Sungai Congkak Weekend', p: 'Sungai Congkak, Hulu Langat', s: '2026-12-19', e: '2026-12-21', k: 0 },
      ...Array.from({ length: Math.min(camped, 4) }, (_, i) => ({ n: ['Exit at Pangsun', 'Janda Baik Retreat', 'Bukit Tinggi Escape', 'Kuala Kubu Bharu'][i],
        p: ['Hulu Langat', 'Bentong', 'Bentong', 'Hulu Selangor'][i], s: `2026-${String(10 - i * 2).padStart(2, '0')}-12`, e: `2026-${String(10 - i * 2).padStart(2, '0')}-14`, k: 1 }))];
    m[`profiles/${C[k].uid}`] = { name: C[k].name, photo: '', usePhoto: false, named: true, show: show.filter(b => earned.includes(b)),
      pub: { stats: st, trips, earned }, ts: ts() };
  };
  prof('hafiz', 11, { cooked: 7, bought: 14, mates: 18, longest: 4, led: 3 }, ['veteran', 'cooker']);
  prof('aina', 4, { cooked: 6, bought: 9 }, ['cooker']);
  prof('amir', 6, { brought: 26, paid: 6 }, ['provider', 'banker']);
  prof('mira', 3, { cooked: 3 }, ['certified']);
  prof('zul', 2, { brought: 8 }, ['first']);
  prof('dan', 1, {}, []);

  // shared gear
  const items = [
    ['common', 'Common area tent', 1, 'hafiz'], ['common', 'Flysheet 4x6m', 2, 'amir'], ['common', 'Flysheet poles', 4, 'amir'],
    ['common', 'Flysheet ropes & pegs', 1, 'amir'], ['common', 'Groundsheet', 2, 'zul'], ['common', 'Camping chairs', 10, ''],
    ['common', 'Folding table', 2, 'hafiz'], ['common', 'LED lantern', 4, 'dan'], ['common', 'Extension cord', 1, 'dan'],
    ['common', 'Power bank station', 1, 'me'], ['common', 'Bluetooth speaker', 1, 'ijat'], ['common', 'Projector + screen', 1, 'dan', 'Movie night!'],
    ['common', 'Mosquito coils', 1, 'long'], ['common', 'Trash bags', 1, 'farah'],
    ['kitchen', 'Portable stove', 2, 'hafiz'], ['kitchen', 'Gas canisters', 4, 'hafiz'], ['kitchen', 'Big wok (kuali)', 1, 'long'],
    ['kitchen', 'Pots', 2, 'mira'], ['kitchen', 'BBQ grill', 1, 'amir'], ['kitchen', 'Charcoal', 2, 'amir', '2 bags'],
    ['kitchen', 'Cooler box', 2, 'zul'], ['kitchen', 'Cutting board & knives', 1, 'aina'], ['kitchen', 'Plates, cups & cutlery', 1, 'me'],
    ['kitchen', 'Kettle', 1, 'aina'], ['kitchen', 'Dish soap & sponge', 1, 'farah'], ['kitchen', 'Water container 20L', 2, 'zul'],
    ['food', 'Drinking water', 6, 'ijat', '1.5L bottles'], ['food', 'Ice', 4, '', 'Buy at Batu 14'], ['food', 'Snacks & keropok', 1, 'farah'],
    ['food', 'Instant noodles', 2, 'zul'], ['food', 'Coffee & tea', 1, 'aina'], ['food', 'Cooking oil', 1, 'mira'],
    ['other', 'First aid kit', 1, 'mira'], ['other', 'Fishing rods', 3, 'hafiz'], ['other', 'Board games & UNO', 1, 'ijat'],
    ['other', 'Firewood', 1, '', 'Ask campsite'], ['other', 'Hammock', 2, 'dan'],
  ];
  for (const [cat, name, qty, who, note] of items) m[`${T}/items/${id()}`] = { cat, name, qty, note: note || '', who: who ? [cid(who)] : [], ts: ts() };

  // menu with ingredients
  const meal = (day, slot, dish, cook, ing) => m[`${T}/meals/${id()}`] = { day, slot, dish, cook: cook.map(cid),
    ing: ing.map(([name, qty, who]) => ({ name, qty, who: who ? cid(who) : '' })), ts: ts() };
  meal(1, 'tea', 'Cucur udang & teh tarik', ['aina'], [['Flour', '1 kg', 'aina'], ['Prawns', '500 g', 'hafiz'], ['Teh', '1 pack', 'aina'], ['Condensed milk', '2 tins', 'long']]);
  meal(1, 'dinner', 'Nasi lemak ayam goreng', ['me', 'mira'], [['Rice', '3 kg', 'me'], ['Santan', '4 packs', 'mira'], ['Chicken', '2 whole', 'hafiz'],
    ['Ikan bilis', '300 g', 'mira'], ['Sambal ingredients', '1 set', 'mira'], ['Eggs', '30', 'zul'], ['Cucumber', '3', '']]);
  meal(1, 'supper', 'Maggi kari + telur', ['zul'], [['Maggi kari', '2 packs', 'zul']]);
  meal(2, 'breakfast', 'Roti bakar, telur separuh masak', ['dan'], [['Bread', '3 loaves', 'dan'], ['Butter & kaya', '1 each', 'farah']]);
  meal(2, 'lunch', 'Nasi goreng kampung', ['me'], [['Kangkung', '2 bunches', 'long'], ['Cili padi', '200 g', ''], ['Ikan masin', '1 pack', 'me']]);
  meal(2, 'tea', 'Pisang goreng & kopi', ['aina', 'farah'], [['Pisang', '2 sikat', 'farah'], ['Coffee', '1 pack', 'aina']]);
  meal(2, 'dinner', 'BBQ ayam & kambing', ['hafiz', 'amir'], [['Marinated chicken', '3 kg', 'hafiz'], ['Lamb', '2 kg', 'amir'], ['Corn', '10', 'ijat'],
    ['BBQ sauce', '2 bottles', 'amir'], ['Garlic bread', '2', '']]);
  meal(2, 'supper', 'Marshmallow & hot chocolate', ['ijat'], [['Marshmallows', '2 packs', 'ijat'], ['Milo', '1 tin', 'long']]);
  meal(3, 'breakfast', 'Bihun goreng', ['mira', 'long'], [['Bihun', '2 packs', 'mira'], ['Sawi', '1 bunch', 'long']]);

  // money
  const exp = (desc, amt, paid, split) => m[`${T}/expenses/${id()}`] = { desc, amt, paid: cid(paid), split: (split || []).map(cid), ts: ts() };
  exp('Campsite booking', 300, 'me');
  exp('Groceries (Mydin)', 286.4, 'hafiz');
  exp('Lamb & BBQ sauce', 118.5, 'amir');
  exp('Gas & charcoal', 64, 'hafiz');
  exp('Projector rental', 60, 'dan', ['dan', 'ijat', 'zul', 'amir', 'farah']);
  exp('Ice & drinks', 38, 'long');

  // itinerary
  const act = (day, time, ico, title, note) => m[`${T}/plan/${id()}`] = { day, time, ico, title, note: note || '', ts: ts() };
  act(1, '12:30', '🚗', 'Gerak dari KL', 'Meet at Petronas Ampang');
  act(1, '15:30', '⛺', 'Pasang khemah');
  act(1, '17:30', '🏞️', 'Mandi sungai');
  act(1, '19:15', '🕌', 'Solat Maghrib');
  act(1, '21:00', '🔥', 'Unggun api');
  act(2, '06:15', '🕌', 'Solat Subuh');
  act(2, '09:30', '🥾', 'Hiking ke air terjun', '45 min each way');
  act(2, '13:45', '🕌', 'Solat Zohor');
  act(2, '14:30', '🎲', 'Aktiviti bebas');
  act(2, '17:30', '🎣', 'Memancing');
  act(2, '21:15', '🎬', 'Tengok movie', 'Projector by Danial');
  act(3, '06:15', '🕌', 'Solat Subuh');
  act(3, '10:00', '⛺', 'Kemas khemah');
  m[`${T}/plan/meal-2-dinner`] = { day: 2, slot: 'dinner', time: '20:00', skip: false };

  // chat, with one photo drawn on the fly
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 320; const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 320); sky.addColorStop(0, '#9fd3f0'); sky.addColorStop(1, '#e8f4e4'); g.fillStyle = sky; g.fillRect(0, 0, 480, 320);
  g.fillStyle = '#6aa86b'; g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(140, 120, 260, 190); g.quadraticCurveTo(380, 120, 480, 180); g.lineTo(480, 320); g.lineTo(0, 320); g.fill();
  g.fillStyle = '#3d8bbf'; g.beginPath(); g.moveTo(0, 290); g.quadraticCurveTo(240, 240, 480, 280); g.lineTo(480, 320); g.lineTo(0, 320); g.fill();
  g.fillStyle = '#e07a5f'; g.beginPath(); g.moveTo(190, 250); g.lineTo(240, 180); g.lineTo(290, 250); g.fill();
  const img = cv.toDataURL('image/jpeg', 0.7);
  const msg = (k, text, mins, extra) => m[`${T}/messages/${id()}`] = { uid: C[k].uid || me.uid, name: C[k].name, text, ts: Date.now() - mins * 60000, ...extra };
  msg('me', 'Assalamualaikum geng! Trip Sungai Congkak confirm 19–21 Dec 🎉', 2880);
  msg('hafiz', 'Set! Aku bawa khemah besar dengan dapur', 2870);
  msg('aina', 'Cucur udang petang hari pertama aku handle 😋', 2860);
  msg('amir', 'BBQ malam kedua jangan lupa. Kambing aku beli', 1500);
  msg('dan', 'Aku sewa projector, malam Sabtu movie night 🎬', 1490);
  msg('mira', 'First aid kit dah ada. Ada sesiapa alergi apa-apa?', 1400);
  msg('zul', 'Takde. Aku bawa cooler box 2 biji', 1390);
  msg('hafiz', 'Ni spot kita hari tu, tepi sungai betul', 300, { text: 'Ni spot kita hari tu, tepi sungai betul', img });
  msg('me', 'Cantiknya! Jangan lupa transfer duit booking ya, check tab Money 💸', 120);
  msg('amir', 'On it 👍', 45);

  // my own bag
  for (const [name, done] of [['Sleeping bag', true], ['Headlamp', true], ['Telekung & sejadah', true], ['Towel', false], ['Baju 3 pasang', false], ['Sandal', false], ['Ubat nyamuk', false]])
    m[`users/${me.uid}/bags/${CODE}/items/${id()}`] = { name, done, ts: ts() };

  // 7 past trips, all checked in at the campsite (Siti, Aina and Hafiz check in together)
  const PAST = [
    ['PST001', 'Pantai Kemasik Beach Camp', 'Pantai Kemasik, Kemaman', '2025-05-09', '2025-05-11', 4.4302, 103.4561, 'me'],
    ['PST002', 'Sungai Sendat Getaway', 'Sungai Sendat, Ulu Yam', '2025-06-20', '2025-06-22', 3.4385, 101.6843, 'me'],
    ['PST003', 'Cameron Highlands Camp', 'Brinchang, Cameron Highlands', '2025-08-29', '2025-08-31', 4.4891, 101.3876, 'hafiz'],
    ['PST004', 'Tasik Kenyir Long Weekend', 'Tasik Kenyir, Hulu Terengganu', '2025-10-16', '2025-10-19', 5.0153, 102.6512, 'me'],
    ['PST005', 'Janda Baik Retreat', 'Janda Baik, Bentong', '2026-01-23', '2026-01-25', 3.3312, 101.8629, 'me'],
    ['PST006', 'Taman Negara Trip', 'Kuala Tahan, Jerantut', '2026-04-03', '2026-04-06', 4.3845, 102.4012, 'hafiz'],
    ['PST007', 'Gunung Ledang Hike & Camp', 'Gunung Ledang, Tangkak', '2026-08-14', '2026-08-16', 2.3731, 102.6067, 'me'],
  ];
  const crewPast = ['me', 'aina', 'hafiz', 'amir', 'zul'];
  const PITEMS = [['common', 'Tent 4-person', 'me'], ['common', 'Flysheet', 'hafiz'], ['kitchen', 'Portable stove', 'aina'], ['kitchen', 'Big pot', 'me'],
    ['food', 'Mineral water', 'amir'], ['food', 'Coffee & Milo', 'aina'], ['other', 'Camping chairs', 'zul'], ['other', 'Lantern', 'me']];
  for (const [code, name, place, start, end, lat, lng, lead] of PAST) {
    const P = `trips/${code}`;
    for (const k of Object.keys(m)) if (k === P || k.startsWith(P + '/') || k.endsWith('/' + code)) delete m[k];
    const t0 = new Date(start + 'T15:00:00').getTime(), days = Math.round((new Date(end) - new Date(start)) / 864e5) + 1;
    m[P] = { name, place, start, end, checkin: '15:00', checkout: '12:00', days, owner: cid(lead), ts: t0 - 20 * 864e5 };
    for (const k of crewPast) m[`${P}/campers/${cid(k)}`] = { name: C[k].name, uid: C[k].uid, photo: '', color: C[k].color, ts: t0 - 20 * 864e5 };
    for (const k of crewPast) if (C[k].uid) m[`profiles/${C[k].uid}/trips/${code}`] = { ts: t0 - 20 * 864e5 };
    for (const [cat, nm, who] of PITEMS) m[`${P}/items/${id()}`] = { cat, name: nm, qty: 1, note: '', who: [cid(who)], ts: t0 - 10 * 864e5 };
    m[`${P}/meals/${id()}`] = { day: 1, slot: 'dinner', dish: 'Nasi goreng kampung', cook: [cid('me')], ing: [], ts: t0 - 9 * 864e5 };
    m[`${P}/meals/${id()}`] = { day: 2, slot: 'breakfast', dish: 'Roti bakar & telur', cook: [cid('aina')], ing: [], ts: t0 - 9 * 864e5 };
    // GPS check-ins a few dozen metres apart, saved shortly after arriving
    [['me', 0, 0], ['aina', 0.0003, -0.0002], ['hafiz', -0.0004, 0.0003]].forEach(([k, dy, dx], i) => {
      const at = t0 + (20 + i * 7) * 60000;
      m[`${P}/checkins/${C[k].uid}`] = { uid: C[k].uid, lat: +(lat + dy).toFixed(5), lng: +(lng + dx).toFixed(5), acc: 15, at, st: at + 90000 };
    });
  }

  localStorage.setItem(K, JSON.stringify(m));
  return { code: CODE, campers: Object.keys(C).length, items: items.length };
})();
