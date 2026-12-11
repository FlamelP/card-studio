// Card Conjurer dal suo repository pubblico, un file alla volta (raw.githubusercontent.com, al commit fissato).
// - Al primo avvio solo l'essenziale (codice, caratteri, simboli di mana: circa 20 MB).
// - Le cornici e il resto quando servono la prima volta: il server locale chiama ensure(), il file resta sul disco.
// - Dal menu Aiuto si può scaricare tutto, per lavorare senza internet.
// L'elenco dei file (cc-files.json, fatto da tools/pack-studio.js) dice quali esistono: gli altri sono 404 veri.
const { net } = require('electron');
const fs = require('fs');
const path = require('path');

// Parti che a Studio non servono mai: vecchio sito, galleria, avviatori, Flesh and Blood (nascosto in Studio).
const SKIP = [/^gallery\//, /^data\//, /^img\/frames\/fab\//, /^launcher/, /^\./, /^tutorial\//, /^askurza\//, /^converter\//, /^Dockerfile$/, /^Makefile$/];
const ESSENTIAL = [/^js\//, /^css\//, /^core\//, /^creator\//, /^globalHTML\//, /^legal\//, /^fonts\//, /^img\/manaSymbols\//, /^index\.html$/,
  // la carta con cui si apre Studio: senza, resterebbe nera qualche secondo
  /^img\/[^/]+$/, /^img\/frames\/[^/]+$/, /^img\/frames\/m15\/regular\/(m15Frame[AL]|m15Mask\w*|\w*Thumb)\.png$/];
const PARALLEL = 12;

module.exports = function cardConjurer({ content, repo, commit, files }) {
  const list = files.filter(f => !SKIP.some(re => re.test(f)));
  const known = new Set(list);
  const running = new Map(); // percorso -> promessa (due richieste dello stesso file ne fanno una)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let active = 0; const queue = [];
  const slot = () => active < PARALLEL ? (active++, Promise.resolve()) : new Promise(r => queue.push(r));
  const free = () => { const next = queue.shift(); if (next) next(); else active--; };

  const local = rel => path.join(content, ...rel.split('/'));
  async function download(rel) {
    const url = `https://raw.githubusercontent.com/${repo}/${commit}/${rel.split('/').map(encodeURIComponent).join('/')}`;
    let last;
    for (let i = 0; i < 5; i++) {
      try {
        // Un minuto al massimo per file: una connessione morta non deve bloccare l'avvio.
        const res = await net.fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(60000) });
        if (res.ok) {
          const data = Buffer.from(await res.arrayBuffer());
          const dest = local(rel);
          await fs.promises.mkdir(path.dirname(dest), { recursive: true });
          const tmp = `${dest}.${process.pid}.part`; // mai un file a metà con il nome definitivo
          await fs.promises.writeFile(tmp, data);
          await fs.promises.rename(tmp, dest);
          return data.length;
        }
        last = new Error(`HTTP ${res.status} ${rel}`);
        if (res.status === 404) throw Object.assign(last, { fatal: true });
        if (res.status === 429) await wait((Number(res.headers.get('retry-after')) || 5 * (i + 1)) * 1000);
      } catch (e) { last = e; if (e.fatal) throw e; }
      await wait(400 * 2 ** i);
    }
    throw last;
  }
  function ensure(rel) {
    if (!known.has(rel)) return Promise.resolve(false);
    if (fs.existsSync(local(rel))) return Promise.resolve(true);
    if (!running.has(rel)) running.set(rel, (async () => {
      await slot();
      try { await download(rel); return true; } finally { free(); running.delete(rel); }
    })());
    return running.get(rel);
  }
  // Scarica un elenco; progress(fatti, totale). Alla fine, se qualcosa manca, errore con quanti file mancano.
  async function all(names, progress, stop) {
    const todo = names.filter(f => !fs.existsSync(local(f)));
    let done = names.length - todo.length, failed = 0, first = null, i = 0;
    progress(done, names.length);
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      while (i < todo.length && !(stop && stop()) && failed < 20) {
        const f = todo[i++];
        try { await ensure(f); done++; } catch (e) { failed++; first = first || e; }
        progress(done, names.length);
      }
    }));
    if (failed) throw new Error(`${failed} file non scaricati: ${first.message}`);
  }
  return {
    ensure,
    essentials: (progress) => all(list.filter(f => ESSENTIAL.some(re => re.test(f))), progress),
    everything: (progress, stop) => all(list, progress, stop),
  };
};
