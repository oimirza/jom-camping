#!/bin/sh
# Raise the release number: VERSION in sw.js and every ?v= in index.html.
# Run before each commit that changes the app, from the project folder: ./bump.sh
set -e
cd "$(dirname "$0")"
old=$(sed -n "s/^const VERSION = 'jc-v\([0-9]*\)';.*/\1/p" sw.js)
[ -n "$old" ] || { echo "VERSION not found in sw.js" >&2; exit 1; }
new=$((old + 1))
sed -i.bak "s/^const VERSION = 'jc-v$old';/const VERSION = 'jc-v$new';/" sw.js
sed -i.bak "s/?v=$old\"/?v=$new\"/g" index.html
rm -f sw.js.bak index.html.bak
grep -q "jc-v$new'" sw.js && [ "$(grep -c "?v=$new\"" index.html)" -eq 3 ] || { echo "bump failed, check sw.js and index.html" >&2; exit 1; }
echo "jc-v$old -> jc-v$new"
