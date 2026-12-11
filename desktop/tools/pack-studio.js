// Prepara il "pacchetto Studio" (build/studio-pack): tutto ciò che Studio aggiunge o cambia rispetto a Card Conjurer
// originale. Lo strato viene copiato sopra Card Conjurer scaricato al primo avvio; studio/index.html lo genera l'app
// (main.js, buildIndex) dall'HTML di Card Conjurer, quindi qui non c'è.
// Funziona in due modi:
// - repository pubblico (c'è ../../overlay): studio/ + overlay/ (file di Card Conjurer modificati o aggiunti),
//   Card Conjurer indicato in desktop/cardconjurer.json;
// - cartella di lavoro (clone di Card Conjurer con Studio): studio/ + i file cambiati secondo git status.
// Rilanciare dopo ogni modifica a Studio (lo fanno da soli gli script "dist").
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'build', 'studio-pack');
const pkg = require('../package.json');
const REPO_MODE = fs.existsSync(path.join(ROOT, 'overlay'));

// File che non vanno nel pacchetto (sviluppo, appunti, avvio nel browser, pagina generata dall'app).
const SKIP = [/^\.impeccable\//, /^DESIGN\.md$/, /^PRODUCT\.md$/, /^avvia\.sh$/, /^desktop\//, /^publish\//, /^studio\/index\.html$/,
  /^studio\/backup/, /^studio\/CLAUDE\.md$/, /^studio\/lang\/_/, /^studio\/build\.sh$/, /^studio\/aggiorna-espansioni\.sh$/, /(^|\/)\.DS_Store$/];
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);

let commit, ccRepo;
const files = []; // [percorso nel pacchetto, file di origine]
if (REPO_MODE) {
  ({ repo: ccRepo, commit } = require('../cardconjurer.json'));
  for (const f of walk(path.join(ROOT, 'studio'))) files.push([path.relative(ROOT, f).split(path.sep).join('/'), f]);
  const ov = path.join(ROOT, 'overlay');
  for (const f of walk(ov)) files.push([path.relative(ov, f).split(path.sep).join('/'), f]);
} else {
  ccRepo = 'Investigamer/cardconjurer';
  commit = execSync('git rev-parse HEAD', { cwd: ROOT }).toString().trim();
  const lines = execSync('git status --porcelain --untracked-files=all', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  for (const l of lines) {
    const code = l.slice(0, 2), file = l.slice(3).replace(/^"|"$/g, '');
    if (code.includes('D')) continue;
    if (fs.statSync(path.join(ROOT, file)).isFile()) files.push([file, path.join(ROOT, file)]);
  }
}
const kept = files.filter(([rel]) => !SKIP.some(re => re.test(rel)));
fs.rmSync(OUT, { recursive: true, force: true });
for (const [rel, src] of kept) {
  const dest = path.join(OUT, 'files', rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}
// Immagini più leggere (contenuto WebP, nome .png): vedi tools/webp-pack.py.
const py = process.platform === 'win32' ? 'python' : 'python3';
execSync(py + ' ' + JSON.stringify(path.join(__dirname, 'webp-pack.py')) + ' ' + JSON.stringify(path.join(OUT, 'files')), { stdio: 'inherit' });
// Elenco dei file di Card Conjurer a quel commit: l'app sa cosa può chiedere al suo repository (cc.js).
const CC_FILES = path.resolve(__dirname, '..', 'cc-files.json');
if (!REPO_MODE) fs.writeFileSync(CC_FILES, JSON.stringify(execSync('git ls-tree -r -z --name-only HEAD', { cwd: ROOT, maxBuffer: 1 << 26 }).toString().split('\0').filter(Boolean)));
fs.copyFileSync(CC_FILES, path.join(OUT, 'cc-files.json'));
const list = kept.map(([rel]) => rel).sort();
const manifest = { version: pkg.version, ccRepo, ccCommit: commit, files: list, built: new Date().toISOString() };
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
const size = list.reduce((n, f) => n + fs.statSync(path.join(OUT, 'files', f)).size, 0);
console.log(`Pacchetto Studio ${pkg.version} (${REPO_MODE ? 'repository' : 'cartella di lavoro'}): ${list.length} file, ${(size / 1048576).toFixed(1)} MB, Card Conjurer ${commit.slice(0, 7)}`);
