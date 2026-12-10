#!/bin/zsh
# Rigenera studio/index.html dai frammenti originali (da rilanciare dopo un aggiornamento di Card Conjurer)
cd "$(dirname "$0")/.."
setopt null_glob
# Lingue in più: ogni studio/lang/<codice>.js (non quelli che iniziano con "_") viene caricato prima di studio.js.
LANGS=(studio/lang/[^_]*.js)
# Versione dai file di Studio: a ogni modifica cambia, così il browser non usa la copia vecchia.
V=$(cat studio/studio.css studio/studio.js $LANGS | md5 -q | cut -c1-8)
# Anche il motore di Card Conjurer (js/creator-23.js), modificato da Studio: versione dal suo contenuto.
VC=$(md5 -q js/creator-23.js | cut -c1-8)
TAGS=""
for f in $LANGS; do TAGS="$TAGS	<script defer src='/$f?v=$V'></script>\\n"; done
cat globalHTML/header.html creator/index.html globalHTML/footer.html \
  | sed "s#</head>#	<link rel='stylesheet' href='/studio/studio.css?v=$V'>\n</head>#" \
  | sed "s#<!-- END OF CONTENT -->#$TAGS	<script defer src='/studio/studio.js?v=$V'></script>\n<!-- END OF CONTENT -->#" \
  | sed "s#src='/js/creator-23.js'#src='/js/creator-23.js?v=$VC'#" > studio/index.html
echo "studio/index.html rigenerato (versione $V, lingue in più: ${#LANGS})"
