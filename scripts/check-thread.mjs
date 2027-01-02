// Comprueba un borrador de hilo en docs/threads/: 280 caracteres por post (URL = 23, emoji = 2),
// la URL fuente en el ultimo post del hilo y que exista el Markdown de esa URL.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('uso: node scripts/check-thread.mjs <archivo>');
  process.exit(1);
}

const raw = readFileSync(file, 'utf8');
const sourceMatch = raw.match(/^Fuente:\s+(\S+)\s*$/m);
if (!sourceMatch) {
  console.error('falta la linea Fuente: <url>');
  process.exit(1);
}
const source = sourceMatch[1];

const site = 'https://bysalcedo.com';
const path = source.startsWith(site) ? source.slice(site.length) : '';
const md = pathToMarkdown(path);
if (!md || !existsSync(md)) {
  console.error(`no existe el Markdown fuente de ${source}${md ? ` (${md})` : ''}`);
  process.exit(1);
}

const thread = sections(raw, /^## (\d+)\/(\d+)\s*$/gm);
if (!thread.length) {
  console.error('no hay posts del hilo (## 1/6, ## 2/6, ...)');
  process.exit(1);
}
const last = thread[thread.length - 1];
if (!last.body.includes(source)) {
  console.error(`el ultimo post del hilo no contiene la URL fuente ${source}`);
  process.exit(1);
}

const loose = sections(raw, /^### (Post [AB])\s*$/gm);
const posts = [...thread, ...loose];
let bad = 0;
for (const post of posts) {
  const n = tweetLength(postText(post.body));
  const label = post.title;
  if (n > 280) {
    console.error(`${label}: ${n} caracteres (maximo 280)`);
    bad++;
  } else {
    console.log(`${label}: ${n} caracteres`);
  }
}

if (bad) process.exit(1);
console.log('ok');

function pathToMarkdown(path) {
  const m = path.match(/^\/(?:(en)\/)?(blog|casos|cases)\/([a-z0-9-]+)\/$/);
  if (!m) return null;
  const lang = m[1] ? 'en' : 'es';
  const kind = m[2] === 'blog' ? 'blog' : 'cases';
  return resolve('src/content', kind, lang, `${m[3]}.md`);
}

function sections(text, heading) {
  const matches = [...text.matchAll(heading)];
  return matches.map((m, i) => {
    const start = m.index + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : nextBreak(text, start);
    return { title: m[0].replace(/^#+\s*/, '').trim(), body: text.slice(start, end).trim() };
  });
}

function nextBreak(text, start) {
  const rest = text.slice(start);
  const idx = rest.search(/^## /m);
  return idx === -1 ? text.length : start + idx;
}

function postText(body) {
  return body
    .split('\n')
    .filter((line) => !/^Imagen:\s*/.test(line.trim()))
    .join('\n')
    .trim();
}

function tweetLength(text) {
  const urls = [];
  const withoutUrls = text.replace(/https?:\/\/[^\s]+/g, (u) => {
    urls.push(u);
    return '';
  });
  let n = urls.length * 23;
  for (const ch of withoutUrls) {
    n += isEmoji(ch) ? 2 : 1;
  }
  return n;
}

function isEmoji(ch) {
  return /\p{Extended_Pictographic}/u.test(ch);
}
