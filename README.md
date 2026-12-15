# Jom Camping ⛺

App untuk plan trip camping dengan geng. Jalan di telefon dan desktop, dan boleh dipasang macam app biasa (PWA).

- **English / Bahasa Melayu**: tukar bahasa bila-bila masa. Cuma teks app yang bertukar; nama trip, barang, menu dan chat kekal macam yang ditaip.
- **Log masuk Google**: trip ikut akaun. Kali pertama log masuk, pilih sendiri nama camping awak.
- **Profile**: berapa trip dah pergi, malam camping, dan pencapaian (cth. The Cooker, The Provider, Certified Camper) yang dikira dari sejarah camping. Pilih pencapaian mana nak tunjuk. Orang lain nampak senarai trip awak tapi tak boleh buka isinya.
- **Group chat**: setiap trip ada tab Chat, cuma ahli trip boleh baca.
- **Trip saya**: senarai semua trip awak. Buat trip baru, atau join trip kawan guna link, kod 6 huruf atau QR.
- **Barang**: barang kongsi (barang asas dah siap disenaraikan, boleh buang atau tambah) dan siapa bawa. **Beg saya** untuk senarai peribadi.
- **Menu**: makan apa hari apa, siapa masak, bahan dan siapa beli. Ada senarai semua bahan untuk shopping.
- **Campers**: semua orang dan tugas masing-masing, kongsi belanja (siapa kena bayar siapa), QR untuk ajak kawan, dan copy ringkasan untuk WhatsApp.
- **Jalan tanpa line**: app dan data trip disimpan dalam peranti. Perubahan masa offline akan sync bila ada signal.

Tiada build step. Semua fail statik, jadi boleh di-host terus di GitHub Pages.

## 1. Hidupkan GitHub Pages

Settings → Pages → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.

Dalam 1–2 minit app boleh dibuka di `https://<username>.github.io/<nama-repo>/`.

Selagi Firebase belum disetup, app berjalan dalam **mod demo**: semua jalan, tapi data cuma disimpan dalam peranti tu sahaja.

## 2. Setup Firebase supaya geng boleh kongsi (percuma, ~5 minit)

1. Pergi ke https://console.firebase.google.com → **Create a project** (Google Analytics tak perlu).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable**, pilih support email, **Save**.
3. **Build → Firestore Database → Create database** → pilih lokasi `asia-southeast1 (Singapore)` → **Start in production mode**.
4. Dalam Firestore, buka tab **Rules**. Gantikan semua isi dengan kandungan fail [`firestore.rules`](firestore.rules), kemudian tekan **Publish**.
5. **Project settings** (ikon gear) → **Your apps** → ikon **Web `</>`** → beri nama → **Register app**. Copy objek `firebaseConfig`.
6. Dalam repo ni, edit [`config.js`](config.js) dan tampal nilai-nilai tu. Commit.
7. **Authentication → Settings → Authorized domains → Add domain** → `<username>.github.io`.

Siap. Buka app, buat trip, dan share link atau QR kepada geng.

> Nilai dalam `config.js` memang dibuat untuk dipaparkan dalam browser. Yang mengawal akses ialah `firestore.rules`: semua orang mesti log masuk, cuma ketua boleh ubah atau padam trip, nama camper yang ada akaun cuma boleh ditukar oleh tuannya, cuma ahli trip boleh ubah barang/menu/belanja, dan "Beg saya" private untuk setiap orang.

## Pasang di telefon

- **Android (Chrome)**: buka app → tekan **Pasang** pada page utama, atau menu ⋮ → *Install app*.
- **iPhone (Safari)**: Share → **Add to Home Screen**.
- **Desktop (Chrome/Edge)**: ikon pasang di address bar.

## Fail

| Fail | Isi |
|---|---|
| `index.html`, `styles.css` | Paparan |
| `app.js` | Logik app (trip, barang, menu, campers, belanja) |
| `db.js` | Lapisan data: Firestore, atau storan dalam peranti untuk mod demo |
| `config.js` | Config Firebase awak |
| `firestore.rules` | Peraturan keselamatan Firestore |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA: boleh dipasang dan jalan offline |
| `qrcode.js` | Penjana QR (qrcode-generator, MIT, © Kazuhiko Arase) |

Bila ubah fail, jalankan `./bump.sh` sebelum commit. Ia naikkan `VERSION` dalam `sw.js` dan nombor `?v=` dalam `index.html`, supaya telefon yang dah pasang dapat versi baru dan fail lama tak bercampur dengan yang baru.

## Cuba di komputer sendiri

```
python3 -m http.server 8000
```

Kemudian buka http://localhost:8000 (guna Firebase sebenar).

### Demo (tanpa Firebase)

```
./demo.sh
```

Buka http://localhost:8765/seed.html: trip contoh "Sungai Congkak Weekend" dengan 10 camper, dan anda log masuk sebagai Siti. Phone di Wi-Fi yang sama boleh guna alamat yang skrip tu cetak (tambah `?as=aina` untuk orang kedua). Data demo cuma disimpan dalam browser masing-masing.

## Sambung kerja di komputer lain

```
git clone https://github.com/oimirza/jom-camping.git
cd jom-camping
```

Perlu `git` dan `python3`. Untuk push, log masuk GitHub sekali (contohnya `gh auth login`). Firebase console dibuka dengan akaun Google yang sama, tiada setup lain.
