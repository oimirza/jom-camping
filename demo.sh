#!/bin/sh
# Jom Camping demo: a copy of the app with Firebase turned off (data stays in each browser),
# plus the "Sungai Congkak Weekend" sample trip. Run: ./demo.sh   (Ctrl+C to stop; PORT=9000 ./demo.sh for another port)
#   This computer:  http://localhost:${PORT:-8765}/seed.html          (signs in as Siti, the leader)
#   A phone on the same Wi-Fi: http://<this computer's IP>:${PORT:-8765}/seed.html?as=aina  (as Aina)
# Opening seed.html again resets the sample trip; open / on its own to keep your changes.
set -e
cd "$(dirname "$0")"
D=.demo
rm -rf "$D"; mkdir -p "$D"
cp -R *.html *.js *.css *.webmanifest icons "$D"/
cp demo/* "$D"/
sed -E 's/(apiKey:[[:space:]]*)"[^"]*"/\1""/' config.js > "$D"/config.js
grep -q 'apiKey: ""' "$D"/config.js || { echo "Could not turn Firebase off in the demo copy" >&2; exit 1; }
IP=$( (ipconfig getifaddr en0 || hostname -I | cut -d' ' -f1) 2>/dev/null || true)
echo "Demo: http://localhost:${PORT:-8765}/seed.html"
[ -n "$IP" ] && echo "Phone (same Wi-Fi): http://$IP:${PORT:-8765}/seed.html   (wife: add ?as=aina)"
cd "$D" && exec python3 -m http.server ${PORT:-8765} --bind 0.0.0.0
