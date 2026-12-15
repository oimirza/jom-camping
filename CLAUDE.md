# Jom Camping — nota untuk Claude

- Balas pengguna dalam Bahasa Melayu (santai).
- App dalam English (default) dan Bahasa Melayu. Semua teks UI dalam `i18n.js` (`t('key')`, kedua-dua bahasa wajib). Teks yang orang taip (nama trip, barang, menu, chat) tak diterjemah. Kategori & waktu makan disimpan sebagai kunci (`common`, `dinner`…), cuma label ditukar.
- App statik (PWA) tanpa build step, di-host di GitHub Pages: https://oimirza.github.io/jom-camping/ (branch `main`, root).
- Data & login: Firebase projek `jom-camping` (Firestore + login Google wajib). Config dalam `config.js`, peraturan dalam `firestore.rules` (perlu ditampal & Publish manual dalam Firebase console bila berubah).

## Fail
- `app.js` — semua logik: login, pilih nama (sekali lepas sign up), trip saya, profile (`#me`, `#u-UID`) + pencapaian, buat/join trip (`#trip-XXXXXX`, `#new`), tab Barang / Menu / Plan / Money / Chat, belanja, QR, bottom sheets.
- `i18n.js` — teks UI English + Melayu, senarai barang asas & cadangan beg ikut bahasa.
- `db.js` — lapisan data. Firestore bila `config.js` ada `apiKey`; kalau kosong, mod demo (localStorage + login olok-olok "Demo N").
- `index.html`, `styles.css` — paparan. `sw.js` — service worker. `qrcode.js` — penjana QR (vendored).

## Model data (Firestore)
- `trips/{code}` {name, place, start, end, checkin, checkout (HH:MM, pilihan), days, owner(uid), cover? (JPEG data URL 1080x450, cuma ketua), ts}
- `trips/{code}/campers/{id}` — id = uid untuk camper berakaun; `uid:''` untuk camper "nama sahaja"
- `trips/{code}/items|meals|expenses|plan/{id}` — `plan` = jadual (tab Plan): aktiviti {day, time 'HH:MM', ico, title, note, ts}; waktu makan yang diubah/dilangkau disimpan sebagai `plan/meal-<day>-<slot>` {day, slot, time, skip}. Waktu makan lalai: 08:00, 13:00, 16:30, 19:30, 22:30.
- `profiles/{uid}` {name, photo, usePhoto, named, cover? (JPEG data URL 1080x360), show[badge ids], pub{stats, trips[nama/tempat/tarikh tanpa kod — trip yang dah habis sahaja], earned[]}, ts} — boleh dibaca semua yang log masuk. `pub` dikira oleh tuannya sendiri dari sejarah trip.
- `profiles/{uid}/trips/{code}` — senarai kod trip seseorang, private (cuma tuannya baca)
- Padam akaun (Settings): mesej, beg, profile dipadam; trip yang dia ketuai diserah kepada camper berakaun seterusnya (rules benarkan tukar `owner` kepada ahli berakaun), atau dipadam kalau dia seorang je berakaun.
- `trips/{code}/checkins/{uid}` {uid, lat, lng, acc, at (masa telefon, ms), st (masa server)} — check-in GPS di tapak (bukti camping). `trips/{code}/vouches/{to_by}` {to, by, st} — geng yang dah disahkan vouch untuk kawan. Trip dikira "verified" bila check-in dalam tarikh trip DAN ada geng lain check-in dalam ~1 km (atau di-vouch, atau seorang je berakaun). Cuma trip verified dikira dalam stats & badge profile (`verify()` dalam app.js; rules kunci `st == request.time` dalam tempoh trip -1 hari hingga +5 hari).
- `trips/{code}/messages/{id}` {uid, name, text, img?, ts} — group chat, cuma ahli trip. `img` = gambar JPEG kecil (data URL, < 700 KB) disimpan terus dalam mesej sebab pelan Spark tiada Storage; `text` jadi "📷" kalau tiada caption.
- `users/{uid}/bags/{code}/items/{id}` — "Beg saya", private

## Peraturan edit
- Cuma ketua (owner) boleh edit/padam trip dan buang camper berakaun.
- Nama camper berakaun cuma boleh ditukar oleh tuannya; camper nama sahaja boleh diubah oleh mana-mana ahli.

## Kerja harian
- Cuba lokal: `python3 -m http.server 8000` → http://localhost:8000 (guna Firebase sebenar).
- Demo: `./demo.sh` → salinan dalam `.demo/` (tak di-commit) dengan Firebase dimatikan, di port 8765. `http://localhost:8765/seed.html` isi trip contoh "Sungai Congkak Weekend" (10 camper + 7 trip lepas dah check in) dan log masuk sebagai Siti; `?as=aina` untuk Aina (phone kedua, Wi-Fi sama). Fail trip contoh dalam `demo/`; bila ubah app, demo ikut bila `./demo.sh` dijalankan semula.
- App belum dikongsi: buat masa ni cuma tuan app (dan isteri) guna, jadi boleh ubah bebas sampai siap.
- Setiap release: jalankan `./bump.sh` (naikkan `VERSION` dalam `sw.js` dan semua `?v=` dalam `index.html` serentak), commit, push ke `main`. Pages update dalam 1–2 minit. Jangan ubah nombor tu dengan tangan: `app.js`, `db.js` dan `i18n.js` dimuat dengan `?v=` yang sama supaya fail lama dan baru tak bercampur.
- Jangan buang elemen dari `index.html` yang `app.js` versi lepas guna terus (`$('id').addEventListener`) tanpa semak: telefon dengan service worker lama mungkin masih jalankan `app.js` lama dengan page baru sekali. Sorokkan (`hidden`) dulu.
