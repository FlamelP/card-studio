# Card Studio

**A desktop card editor for custom Magic: The Gathering cards, built on [Card Conjurer](https://github.com/Investigamer/cardconjurer).**

Card Studio keeps Card Conjurer's drawing engine and frames, and replaces its interface with a cleaner editor, a card
library, deck management and a print layout tool, in its own window instead of a browser tab.

[Italiano](README.it.md) · [Download](https://github.com/FlamelP/card-studio/releases/latest) · [Notice and licenses](NOTICE.md)

![Card Studio: the editor with a card imported from Scryfall](docs/screenshot.jpg)

> Card Studio is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards.
> Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
> It is free and will stay free.

## What it does

- **Editor** — every card type in one place: normal, planeswalker, saga, battle, token, split, fuse, aftermath,
  adventure, double-faced, modal, meld, class, case, leveler, station, room, omen, prepare, dungeon, Planechase,
  Vanguard and more. Frames, colors, crowns and P/T plates follow the mana cost and type automatically.
- **Import** — start from any real card by name (Scryfall), in any printed language.
- **My cards** — a library of your saved cards with thumbnails, search and color filters, your own **sets** with
  symbol, code and automatic collector numbers, and backups.
- **Decks** — mix your own cards and real cards, with sideboard and commander, paste or copy decklists
  (Arena/MTGO format), type counts and mana curve.
- **Print** — lay out any cards on A4, Letter, A3 or Legal sheets, with cut marks, bleed, card size, double-sided
  printing (with back alignment) or backs next to fronts, and export a PDF.
- **Languages** — the interface is available in every language Magic is printed in: English, Italiano, Español,
  Français, Deutsch, Português, 日本語, 한국어, Русский, 简体中文, 繁體中文.

## Download and install

Get the installer for your system from the [latest release](https://github.com/FlamelP/card-studio/releases/latest):

| System | File |
|---|---|
| macOS (Apple Silicon) | [Card.Studio-0.1.1-arm64.dmg](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio-0.1.1-arm64.dmg) |
| macOS (Intel) | [Card.Studio-0.1.1.dmg](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio-0.1.1.dmg) |
| Windows (64-bit) | [Card.Studio.Setup.0.1.1.exe](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio.Setup.0.1.1.exe) |
| Linux (64-bit) | [Card.Studio-0.1.1.AppImage](https://github.com/FlamelP/card-studio/releases/download/v0.1.1/Card.Studio-0.1.1.AppImage) |

The app is not code-signed (signing certificates cost money every year), so your system will warn you the first time:

- **macOS** — right-click the app → *Open*, or *System Settings → Privacy & Security → Open Anyway*.
- **Windows** — on the blue SmartScreen window click *More info → Run anyway*.
- **Linux** — make the file executable (`chmod +x Card.Studio-0.1.1.AppImage`) and run it.

### First launch

On first launch Card Studio downloads the essential parts of Card Conjurer (about 20 MB, well under a minute on most
connections) from its public repository. Each frame is downloaded the first time you use it and then stays on your
computer. To work offline, use *Help → Download all frames* (about 2 GB). Features that use Scryfall (importing real
cards, card names, set list) always need a connection.

### Updates

Card Studio checks this repository's releases when it starts. Updates to the Studio interface are downloaded and
applied automatically (a few MB); for a new version of the app itself you get a link to the download page.
You can also use *Help → Check for updates*.

### Moving cards from the browser version

If you used Studio in a browser before, open *My cards → Download backup* there, then *My cards → Upload backup*
in the app. Cards, sets and decks are all included.

## Build from source

Requirements: Node.js 20+, Python 3 with [Pillow](https://pypi.org/project/pillow/) (`pip install pillow`).

```bash
cd desktop
npm ci
npm start            # run the app (downloads Card Conjurer on first launch)
npm run dist:mac     # or dist:win, dist:linux, dist (all three)
```

Installers end up in `desktop/dist/`. `tools/pack-studio.js` builds the Studio layer (`studio/` + `overlay/`) that is
copied over Card Conjurer; images are stored as WebP to keep the installer small.

### Repository layout

| Folder | Contents |
|---|---|
| `studio/` | the Studio interface: `studio.js`, `studio.css`, translations in `studio/lang/` |
| `overlay/` | files added to or changed in Card Conjurer (see [NOTICE.md](NOTICE.md)) |
| `desktop/` | the Electron app, first-launch setup, updater and build tools |

### Translations

Each language is a generated file in `studio/lang/`. The Italian texts in `studio/studio.js` are the source;
`studio/lang/_strumenti/rigenera.sh` regenerates every language from the translation memory and lists missing
strings. Corrections from native speakers are very welcome — open an issue or a pull request.

### Releases

Bump `version` in `desktop/package.json`, then push a tag with the same number:

```bash
git tag v1.2.3 && git push origin v1.2.3
```

GitHub Actions builds the installers for macOS, Windows and Linux and the Studio update package
(`studio-pack-1.2.3.tar.gz`) and attaches them to a **draft** release. Review it and publish it: from that moment the
apps already installed update themselves.

## Credits

- **Card Conjurer** by Kyle Burton — the engine, frames and the idea that made this possible.
  [Support Kyle](https://www.paypal.me/kyleburtondonate).
- The Card Conjurer community, who kept it alive and added frames after 2022.
- [Scryfall](https://scryfall.com/) for card data and images.
- Card Studio by FlamelP. Card Studio is an independent project, not affiliated with Kyle Burton or the Card Conjurer
  maintainers: please report problems here, not to them.

## License

Card Studio's own code is released under the [GNU General Public License v3.0](LICENSE).
Card Conjurer, Wizards of the Coast materials and third-party assets keep their own terms — see [NOTICE.md](NOTICE.md).
