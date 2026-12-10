const fs=require('fs'); process.chdir(__dirname); const S=JSON.parse(fs.readFileSync('source-it.json','utf8'));
const units=[]; // [path, text]
for (const [k,v] of Object.entries(S.strings)) {
  if (Array.isArray(v)) v.forEach((pair,i)=>pair.forEach((t,j)=>units.push([['strings',k,i,j],t])));
  else units.push([['strings',k],v]);
}
for (const [k,[a,b]] of Object.entries(S.cc.texts)) { if (a!==null) units.push([['texts',k,0],a]); if (b) units.push([['texts',k,1],b]); }
for (const sec of ['exact','placeholders','optionText','frameColors']) for (const [k,v] of Object.entries(S.cc[sec])) units.push([[sec,k],v]);
const uniq=[...new Set(units.map(u=>u[1]))];
fs.writeFileSync('units.json',JSON.stringify(units));
fs.writeFileSync('uniq.json',JSON.stringify(uniq));
fs.writeFileSync('uniq.txt', uniq.map((t,i)=>i+'\t'+t.replace(/\n/g,'\\n')).join('\n'));
console.log('units',units.length,'uniq',uniq.length, 'chars', uniq.join('').length, 'withNewline', uniq.filter(t=>t.includes('\n')).length);
