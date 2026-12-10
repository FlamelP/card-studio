// node gen.js <code> "<Nome lingua>"  → ~/Applications/CardConjurer/studio/lang/<code>.js
const fs = require('fs');
process.chdir(__dirname);
const [code, langName] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync('source-it.json', 'utf8'));
const units = JSON.parse(fs.readFileSync('units.json', 'utf8'));
const uniq = JSON.parse(fs.readFileSync('uniq.json', 'utf8'));
// Traduzioni: tm/<codice>.json { testo italiano: traduzione } più, se c'è, trans/<codice>.txt ("indice<TAB>traduzione"
// riferito a uniq.json di adesso), che viene unito alla memoria.
const tmPath = 'tm/' + code + '.json';
const TM = fs.existsSync(tmPath) ? JSON.parse(fs.readFileSync(tmPath, 'utf8')) : {};
const errs = [];
const txtPath = 'trans/' + code + '.txt';
if (fs.existsSync(txtPath) && process.env.USE_TXT) fs.readFileSync(txtPath, 'utf8').split('\n').filter(l => l.trim() !== '').forEach((l, n) => {
  const m = l.match(/^(\d+)\t(.*)$/);
  if (!m || !uniq[+m[1]]) { errs.push('riga non valida: ' + n + ' ' + l.slice(0, 40)); return; }
  TM[uniq[+m[1]]] = m[2];
});
const addPath = 'trans/' + code + '.add.txt'; // "testo italiano<TAB>traduzione"
if (fs.existsSync(addPath)) fs.readFileSync(addPath, 'utf8').split('\n').filter(l => l.includes('\t')).forEach(l => { const [a, b] = l.split('\t'); TM[a] = b; });
const T = uniq.map(src => (src in TM ? String(TM[src]).replace(/\\n/g, '\n') : null));
const tok = s => (s.match(/\{[A-Za-z0-9]+\}/g) || []).sort().join(',');
uniq.forEach((src, i) => {
  let t = T[i];
  if (t === null) { errs.push('manca ' + i + ': ' + src.slice(0, 50)); return; }
  // spazi all'inizio e alla fine come nell'originale (testi che si attaccano ad altri)
  t = t.trim();
  if (/^\s/.test(src)) t = ' ' + t;
  if (/\s$/.test(src)) t = t + ' ';
  T[i] = t;
  if (tok(src) !== tok(t)) errs.push('segnaposto diversi ' + i + ': [' + tok(src) + '] vs [' + tok(t) + '] — ' + t.slice(0, 60));
});
if (errs.length) { console.error(errs.slice(0, 40).join('\n')); console.error(errs.length + ' errori'); process.exit(1); }
const tr = s => T[uniq.indexOf(s)];
const strings = {}, texts = {}, exact = {}, placeholders = {}, optionText = {}, frameColors = {};
for (const [k, v] of Object.entries(S.strings)) strings[k] = Array.isArray(v) ? v.map(p => p.map(tr)) : tr(v);
for (const [k, [a, b]] of Object.entries(S.cc.texts)) texts[k] = [a === null ? null : tr(a), b ? tr(b) : null];
for (const [k, v] of Object.entries(S.cc.exact)) exact[k] = tr(v);
for (const [k, v] of Object.entries(S.cc.placeholders)) placeholders[k] = tr(v);
for (const [k, v] of Object.entries(S.cc.optionText)) optionText[k] = tr(v);
for (const [k, v] of Object.entries(S.cc.frameColors)) frameColors[k] = tr(v);
// Nomi delle cornici: "Rahmen (Weiß)"; in inglese restano i nomi originali di Card Conjurer.
const kinds = { Frame: strings['ui.cornice'], 'Power/Toughness': strings['ui.forza_costituzione'], 'Legend Crown': strings['ui.corona_leggendaria'], 'Inner Crown': strings['ui.corona_interna'], Title: strings['ui.barra_del_titolo'] };
const cjk = ['ja', 'ko', 'zhs', 'zht'].includes(code);
const frameName = code === 'en' ? 'n => n'
  : `n => { if (/^Legend Crown Border Cover$/i.test(n)) return ${JSON.stringify(strings['ui.bordo_della_corona'])}; const K = ${JSON.stringify(kinds)}, C = ${JSON.stringify(frameColors)}; const m = String(n).match(/^(\\w+) (Frame|Power\\/Toughness|Legend Crown|Inner Crown|Title)$/); return m && C[m[1]] ? K[m[2]] + ${JSON.stringify(cjk ? '（' : ' (')} + C[m[1]] + ${JSON.stringify(cjk ? '）' : ')')} : n; }`;
const out = `/* Studio — ${langName} (${code}). File generato dai testi italiani di studio.js: rigenerarlo quando cambiano. */
window.STUDIO_I18N = window.STUDIO_I18N || {};
window.STUDIO_I18N[${JSON.stringify(code)}] = {
  name: ${JSON.stringify(langName)},
  strings: ${JSON.stringify(strings, null, 1)},
  cc: {
    texts: ${JSON.stringify(texts, null, 1)},
    exact: ${JSON.stringify(exact, null, 1)},
    placeholders: ${JSON.stringify(placeholders, null, 1)},
    optionText: ${JSON.stringify(optionText, null, 1)},
    frameColors: ${JSON.stringify(frameColors, null, 1)},
    frameName: ${frameName},
  },
};
`;
const dest = require('path').join(__dirname, '..', code + '.js');
fs.writeFileSync(tmPath, JSON.stringify(Object.fromEntries(uniq.map((u, i) => [u, T[i]])), null, 1));
fs.writeFileSync(dest, out);
new Function(out); // controllo della sintassi
console.log('ok', code, Object.keys(strings).length, 'chiavi →', dest);
