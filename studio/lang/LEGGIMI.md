# Lingue di Studio

Studio è pronto per le lingue in cui si stampa Magic: italiano (base), inglese, spagnolo, francese, tedesco,
portoghese, giapponese, coreano, russo, cinese semplificato e tradizionale (codici di Scryfall:
`it en es fr de pt ja ko ru zhs zht`).

- L'italiano è dentro `studio.js` (`I18N.it`) ed è la base: un testo che manca in un'altra lingua resta in italiano.
- Ogni altra lingua è un file `studio/lang/<codice>.js` fatto come `_modello.js` (che contiene tutte le 466 chiavi con il testo italiano da tradurre). Nei testi con `{name}` o `{n}` il segnaposto va lasciato com'è.
- `studio/build.sh` collega da solo a `index.html` tutti i file di questa cartella che non iniziano con `_`.
- La lingua scelta resta nel browser (`localStorage` "studio-lang"). Dalla console: `__studioSetLang('en')`; `__studioLanguages()` elenca le lingue e quali sono pronte.
- `strings` traduce le chiavi di Studio; `cc` traduce i testi originali (inglesi) di Card Conjurer che Studio sostituisce
  (`texts`, `exact`, `placeholders`, `optionText`, `frameColors`, oppure `frameName(n)` per i nomi delle cornici).

Lingua delle carte (diversa da quella dell'interfaccia): in Importa si sceglie la lingua della stampa; per le stampe non
inglesi Studio usa nome, tipo e testo stampati di Scryfall, e riconosce le parti speciali (livelli, classi, casi,
prototipi, mutare, capitoli delle saghe) senza dipendere dalle parole inglesi.

## Traduzioni pronte (2026-12-09)

Tutte le lingue di Magic sono pronte: `en es fr de pt ja ko ru zhs zht` (oltre all'italiano), con i termini ufficiali
delle carte (parole chiave e testi di promemoria). I file `<codice>.js` sono **generati**: non si modificano a mano.

- `_strumenti/tm/<codice>.json`: memoria delle traduzioni, `{ testo italiano: traduzione }`.
- `_strumenti/rigenera.sh`: legge i testi italiani da `studio.js`, rifà tutti i `<codice>.js` e lancia `build.sh`.
  Controlla che i segnaposto (`{name}`, `{n}`…) ci siano tutti e rimette gli spazi iniziali/finali come in italiano.
- Testo italiano nuovo o cambiato: lo script dice "manca …" per ogni lingua. Si scrive in
  `_strumenti/trans/<codice>.add.txt` una riga `testo italiano<TAB>traduzione` per ogni testo e si rilancia
  (la traduzione entra nella memoria).
- Nomi delle cornici: in inglese restano quelli di Card Conjurer; nelle altre lingue "Cornice (Bianco)", senza accordi.
