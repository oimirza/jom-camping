# Jom Camping — nota untuk Claude

- Balas pengguna dalam Bahasa Melayu (santai). Teks dalam app juga Bahasa Melayu.
- App statik (PWA) tanpa build step, di-host di GitHub Pages: https://oimirza.github.io/jom-camping/ (branch `main`, root).
- Data & login: Firebase projek `jom-camping` (Firestore + login Google wajib). Config dalam `config.js`, peraturan dalam `firestore.rules` (perlu ditampal & Publish manual dalam Firebase console bila berubah).

## Fail
- `app.js` — semua logik: login, trip saya, buat/join trip (`#trip-XXXXXX`, `#baru`), tab Barang / Menu / Campers, belanja, QR, bottom sheets.
- `db.js` — lapisan data. Firestore bila `config.js` ada `apiKey`; kalau kosong, mod demo (localStorage + login olok-olok "Demo N").
- `index.html`, `styles.css` — paparan. `sw.js` — service worker. `qrcode.js` — penjana QR (vendored).

## Model data (Firestore)
- `trips/{code}` {name, place, start, end, days, owner(uid), ts}
- `trips/{code}/campers/{id}` — id = uid untuk camper berakaun; `uid:''` untuk camper "nama sahaja"
- `trips/{code}/items|meals|expenses/{id}`
- `profiles/{uid}` {name, photo, ts} dan `profiles/{uid}/trips/{code}` (semua trip seseorang)
- `users/{uid}/bags/{code}/items/{id}` — "Beg saya", private

## Peraturan edit
- Cuma ketua (owner) boleh edit/padam trip dan buang camper berakaun.
- Nama camper berakaun cuma boleh ditukar oleh tuannya; camper nama sahaja boleh diubah oleh mana-mana ahli.

## Kerja harian
- Cuba lokal: `python3 -m http.server 8000` → http://localhost:8000 (guna Firebase sebenar). Untuk mod demo, kosongkan `apiKey` secara lokal dan jangan commit.
- Setiap release: naikkan `VERSION` dalam `sw.js`, commit, push ke `main`. Pages update dalam 1–2 minit.
