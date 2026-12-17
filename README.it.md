# Card Studio

**Un editor di carte personalizzate di Magic: The Gathering, come app per il computer, basato su [Card Conjurer](https://github.com/Investigamer/cardconjurer).**

Card Studio usa il motore di disegno e le cornici di Card Conjurer e ne sostituisce l'interfaccia con un editor più
semplice, una libreria di carte, la gestione dei mazzi e la stampa, in una finestra sua invece che nel browser.

[English](README.md) · [Download](https://github.com/FlamelP/card-studio/releases/latest) · [Avvisi e licenze](NOTICE.md)

![Card Studio: l'editor con una carta importata da Scryfall](docs/screenshot.jpg)

> Card Studio è Fan Content non ufficiale permesso dalla Fan Content Policy. Non approvato né sostenuto da Wizards.
> Parti dei materiali usati sono proprietà di Wizards of the Coast. ©Wizards of the Coast LLC.
> È gratuito e resterà gratuito.

## Cosa fa

- **Editor** — tutti i tipi di carta: normali, planeswalker, saghe, battaglie, pedine, divise, fuse, aftermath,
  avventure, bifronti, modali, da fondere, classi, casi, livellatori, stazioni, stanze, presagi, Prepare, dungeon,
  Planechase, Vanguard e altri. Cornice, colori, corone e F/C seguono da soli costo di mana e tipo.
- **Importa** — parti da una carta vera cercandola per nome (Scryfall), in qualsiasi lingua stampata.
- **Le mie carte** — libreria delle carte salvate con miniature, ricerca e filtro per colore, **espansioni** tue con
  simbolo, codice e numeri di collezione automatici, e backup.
- **Mazzi** — carte tue e carte vere insieme, con sideboard e comandante, liste da incollare o copiare
  (formato Arena/MTGO), conteggio per tipo e curva di mana.
- **Stampa** — impagina le carte su fogli A4, Lettera, A3 o Legal, con segni di taglio, sfondo nero, dimensione,
  fronte-retro (con allineamento del retro) o retri accanto ai fronti, ed esporta un PDF.
- **Lingue** — l'interfaccia è in tutte le lingue in cui si stampa Magic.

## Scaricare e installare

Scarica l'installer per il tuo sistema dall'[ultima release](https://github.com/FlamelP/card-studio/releases/latest):

| Sistema | File |
|---|---|
| macOS (Apple Silicon) | [Card.Studio-0.1.1-arm64.dmg](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio-0.1.1-arm64.dmg) |
| macOS (Intel) | [Card.Studio-0.1.1.dmg](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio-0.1.1.dmg) |
| Windows (64 bit) | [Card.Studio.Setup.0.1.1.exe](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio.Setup.0.1.1.exe) |
| Linux (64 bit) | [Card.Studio-0.1.1.AppImage](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio-0.1.1.AppImage) |

L'app non è firmata (i certificati costano ogni anno), quindi la prima volta il sistema avvisa:

- **macOS** — clic destro sull'app → *Apri*, oppure *Impostazioni di Sistema → Privacy e sicurezza → Apri comunque*.
- **Windows** — nella finestra blu di SmartScreen: *Ulteriori informazioni → Esegui comunque*.
- **Linux** — rendi il file eseguibile (`chmod +x Card.Studio-0.1.1.AppImage`) e avvialo.

### Primo avvio

Al primo avvio Card Studio scarica l'essenziale di Card Conjurer (circa 20 MB, di solito meno di un minuto) dal suo
repository pubblico. Ogni cornice arriva la prima volta che la usi e poi resta sul computer. Per lavorare senza
internet c'è *Aiuto → Scarica tutte le cornici* (circa 2 GB). Le funzioni che usano Scryfall (importare carte vere,
nomi delle carte, elenco delle espansioni) hanno sempre bisogno della connessione.

### Aggiornamenti

All'avvio Card Studio controlla le release di questo repository. Gli aggiornamenti dell'interfaccia di Studio si
scaricano e si applicano da soli (pochi MB); per una nuova versione dell'app arriva il link alla pagina di download.
C'è anche *Aiuto → Cerca aggiornamenti*.

### Portare le carte dalla versione nel browser

Se usavi Studio nel browser: lì *Le mie carte → Scarica backup*, poi nell'app *Le mie carte → Carica backup*.
Il backup contiene carte, espansioni e mazzi.

## Riconoscimenti

- **Card Conjurer** di Kyle Burton: il motore, le cornici e l'idea da cui nasce tutto.
  [Sostieni Kyle](https://www.paypal.me/kyleburtondonate).
- La community di Card Conjurer, che l'ha tenuto vivo e ha aggiunto cornici dopo il 2022.
- [Scryfall](https://scryfall.com/) per i dati e le immagini delle carte.
- Card Studio è di FlamelP. È un progetto indipendente, non legato a Kyle Burton né a chi mantiene Card Conjurer:
  i problemi vanno segnalati qui, non a loro.

## Licenza

Il codice di Card Studio è distribuito con la [GNU General Public License v3.0](LICENSE).
Card Conjurer, i materiali di Wizards of the Coast e le risorse di terzi hanno le loro condizioni: vedi [NOTICE.md](NOTICE.md).
Le istruzioni per compilare l'app e per pubblicare le release sono nel [README in inglese](README.md).
