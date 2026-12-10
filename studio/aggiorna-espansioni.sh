#!/bin/zsh
# Aggiorna studio/sets.json, l'elenco delle espansioni usato dalla ricerca per nome
# (Immagini > Simbolo e Filigrana). Fonte: https://api.scryfall.com/sets
# Uso: ./aggiorna-espansioni.sh            scarica da Scryfall
#      ./aggiorna-espansioni.sh file.json   usa un file già scaricato
cd "$(dirname "$0")"
SRC="$1"
if [ -z "$SRC" ]; then
  SRC=$(mktemp -t scryfall-sets)
  curl -sSf -H "User-Agent: StudioCardEditor/1.0" -H "Accept: application/json" https://api.scryfall.com/sets -o "$SRC" || { echo "Download non riuscito"; exit 1; }
fi
python3 -I - "$SRC" "../img/setSymbols/official" sets.json <<'EOF'
import json, os, sys
src, symdir, out = sys.argv[1:4]
local = {f.rsplit('-', 1)[0] for f in os.listdir(symdir) if f.endswith(('.svg', '.png'))}
skip = {'token', 'memorabilia', 'minigame', 'vanguard'}
rows = []
for s in json.load(open(src))['data']:
    if s.get('set_type') in skip:
        continue
    code = s['code'].lower()
    rows.append({
        'c': code,                               # codice
        'n': s['name'],                          # nome (inglese)
        'y': (s.get('released_at') or '')[:4],   # anno
        't': s.get('set_type', ''),              # tipo
        'l': 1 if code in local else 0,          # simbolo presente in Card Conjurer
    })
rows.sort(key=lambda r: r['y'], reverse=True)
json.dump(rows, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"{len(rows)} espansioni salvate in {out} ({sum(r['l'] for r in rows)} con simbolo locale)")
EOF
