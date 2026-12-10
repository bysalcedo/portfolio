// Avisa a IndexNow (Bing, Yandex, Seznam, Naver; Google no lo usa) de las URL nuevas o con lastmod
// distinto entre el sitemap publicado antes del deploy y el de dist/. Lo llama el job deploy de CI,
// despues de publicar, para que la clave ya este servida en https://bysalcedo.com/<KEY>.txt.
//
// Uso: node scripts/indexnow.mjs <sitemap-anterior.xml> <sitemap-nuevo.xml>
//   INDEXNOW_ALL=1 manda todas las URL del sitemap nuevo (alta inicial o tras un cambio de plantilla).
//
// La clave no es secreta: el protocolo exige publicarla. Cambiarla = otro fichero en public/ y aqui.
import { existsSync, readFileSync } from 'node:fs';

const KEY = '9521b9782af24f7e89f3451fb1dcfad5';
const HOST = 'bysalcedo.com';

const [prevFile, nextFile] = process.argv.slice(2);
if (!nextFile) {
  console.error('uso: indexnow.mjs <sitemap-anterior.xml> <sitemap-nuevo.xml>');
  process.exit(2);
}
if (!existsSync(`dist/${KEY}.txt`)) {
  console.error(`falta dist/${KEY}.txt: IndexNow rechazaria el envio`);
  process.exit(1);
}

// loc -> lastmod ('' si no lleva). Un sitemap anterior vacio o ilegible cuenta como sin URL.
const parse = (file) => {
  const xml = file && existsSync(file) ? readFileSync(file, 'utf8') : '';
  const out = new Map();
  for (const [, body] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = body.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (loc) out.set(loc, body.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? '');
  }
  return out;
};

const prev = parse(prevFile);
const next = parse(nextFile);
if (!next.size) {
  console.error(`${nextFile} sin URL`);
  process.exit(1);
}
const all = process.env.INDEXNOW_ALL === '1';
// Sin sitemap anterior (fallo al descargarlo) no se manda nada: mejor perder un aviso que mandar
// las 48 en cada deploy. Para forzarlo, INDEXNOW_ALL=1.
if (!all && !prev.size) {
  console.log('sin sitemap anterior: no se avisa (INDEXNOW_ALL=1 para mandar todo)');
  process.exit(0);
}
const urls = [...next].filter(([loc, mod]) => all || prev.get(loc) !== mod).map(([loc]) => loc);

if (!urls.length) {
  console.log('sin URL nuevas ni con lastmod cambiado');
  process.exit(0);
}
console.log(`${urls.length} URL:\n${urls.join('\n')}`);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
});
// 200 aceptado, 202 aceptado con la clave pendiente de validar; el resto es error.
console.log(`IndexNow: ${res.status} ${await res.text()}`);
process.exit(res.status === 200 || res.status === 202 ? 0 : 1);
