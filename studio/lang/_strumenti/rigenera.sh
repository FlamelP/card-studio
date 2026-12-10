#!/bin/zsh
# Rigenera tutti i file delle lingue da studio.js (testi italiani) e dalla memoria delle traduzioni (tm/<codice>.json).
# Un testo italiano nuovo o cambiato manca nelle traduzioni: lo script lo elenca. Si aggiunge in
# trans/<codice>.add.txt ("testo italiano<TAB>traduzione") e si rilancia.
cd "$(dirname "$0")"
mkdir -p trans
node extract.js ../../studio.js && node units.js || exit 1
for pair in "en English" "es Español" "fr Français" "de Deutsch" "pt Português" "ja 日本語" "ko 한국어" "ru Русский" "zhs 简体中文" "zht 繁體中文"; do
  node gen.js ${=pair} || echo "→ mancano traduzioni per ${pair%% *}"
done
rm -f source-it.json units.json uniq.json uniq.txt
../../build.sh
