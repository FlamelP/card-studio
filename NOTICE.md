# Notice — who owns what

Card Studio is a free, unofficial fan project. This file explains which parts of this repository are covered by
the GPL-3.0 license and which are not.

## Covered by GPL-3.0 (see `LICENSE`)

Copyright © 2026 FlamelP

- `studio/` — the Card Studio interface (code, styles, translations, tools), **except** where noted below
- `desktop/` — the desktop application (Electron shell, first-launch setup, updater, build tools)
- the repository files (`README.md`, `README.it.md`, `NOTICE.md`, `.github/workflows/`)

## Not covered by GPL-3.0

### Card Conjurer

Card Studio is built on top of [Card Conjurer](https://github.com/Investigamer/cardconjurer), created by
**Kyle Burton**. Card Conjurer is **not** included in this repository and has no license file of its own: the app
downloads it on first launch from its public repository, at commit `2fcddba8966156d484cedf54d8214996748dd5e1`.

The folder `overlay/` contains files that Card Studio adds to or changes in Card Conjurer:

- `overlay/js/creator-23.js`, `overlay/js/frames/groupStandard-3.js`, `overlay/js/frames/packM15TransformTypes.js`,
  `overlay/js/frames/packPlaneswalkerBoxTopper.js`, `overlay/js/frames/versionPlaneswalker.js`,
  `overlay/js/frames/versionSaga.js` are **Card Conjurer files by Kyle Burton, with changes by FlamelP**.
  Rights to the original code remain with Kyle Burton. Card Conjurer has been publicly available on GitHub for years
  and is widely forked; these files are shared here in the same spirit, with credit, for free and non-commercial use
  only. The changes by FlamelP are offered under GPL-3.0 as far as they are separable from the original code.
- `overlay/js/frames/pack*.js` and `overlay/js/frames/version*.js` files that do not exist in Card Conjurer were
  written for Card Studio following Card Conjurer's frame-pack format.
- `overlay/img/` contains frame images (Room, Omen, Prepare, Station, split masks) collected from the community or
  recreated for Card Studio. They are **not** covered by GPL-3.0; see "Wizards of the Coast" below.

### Wizards of the Coast

Card Studio is unofficial Fan Content permitted under the
[Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy). Not approved/endorsed by Wizards.
Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.

Magic: The Gathering, card frames, mana and set symbols, card names, card art and related images are trademarks
and copyrights of Wizards of the Coast LLC, a subsidiary of Hasbro, Inc. Fonts used by Card Conjurer are property of
their respective owners. Card Studio is free and must stay free: it may not be sold, and it may not be used to make
counterfeit cards.

### Removal requests

If you are a rights holder (Kyle Burton, Wizards of the Coast, a frame or font author) and want something changed,
credited differently or removed, please [open an issue](https://github.com/FlamelP/card-studio/issues). It will be handled
promptly and without argument.

### Third-party software in the desktop app

- [Electron](https://www.electronjs.org/) — MIT License
- [node-tar](https://github.com/isaacs/node-tar) — ISC License
- Card data and images shown in the app come from [Scryfall](https://scryfall.com/) through its public API.
