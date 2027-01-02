// Tras `npm run build`, recorre dist/ y comprueba sitemap, canonical, hreflang, JSON-LD,
// tarjetas de X y robots.txt. No modifica ningun fichero.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const site = 'https://bysalcedo.com';
const fullName = 'Daniel Salcedo Rodríguez';
const twitter = '@bysalcedolab';

const errors = [];
const fail = (msg) => errors.push(msg);

const robotsPath = join(dist, 'robots.txt');
if (!existsSync(robotsPath)) fail('falta dist/robots.txt');
else {
  const robots = readFileSync(robotsPath, 'utf8');
  if (/^Disallow:\s*\/\s*$/m.test(robots)) fail('robots.txt contiene Disallow: /');
  if (!robots.includes('Sitemap: https://bysalcedo.com/sitemap-index.xml')) {
    fail('robots.txt no declara Sitemap: https://bysalcedo.com/sitemap-index.xml');
  }
}

const sitemapPath = join(dist, 'sitemap-0.xml');
if (!existsSync(sitemapPath)) {
  fail('falta dist/sitemap-0.xml');
  report(0);
}

const xml = readFileSync(sitemapPath, 'utf8');
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
if (!urls.length) fail('el sitemap no tiene URLs');

const pages = new Map();
for (const url of urls) {
  const file = htmlFile(url);
  if (!existsSync(file)) {
    fail(`${url}: no existe ${file}`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  pages.set(url, html);

  const canonical = attr(html, /<link\s+rel="canonical"\s+href="([^"]+)"/);
  if (canonical !== url) fail(`${url}: canonical ${canonical ?? '(ausente)'} distinto de la URL del sitemap`);
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) fail(`${url}: tiene noindex`);

  const siteTag = meta(html, 'twitter:site');
  const creator = meta(html, 'twitter:creator');
  if (siteTag !== twitter) fail(`${url}: twitter:site es ${siteTag ?? '(ausente)'}`);
  if (creator !== twitter) fail(`${url}: twitter:creator es ${creator ?? '(ausente)'}`);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail(`${url}: no hay JSON-LD`);
  const nodes = [];
  for (const block of blocks) {
    try {
      const data = JSON.parse(block[1]);
      nodes.push(...(data['@graph'] ?? [data]));
    } catch (e) {
      fail(`${url}: JSON-LD invalido (${e.message})`);
    }
  }
  const person = nodes.find((n) => n['@type'] === 'Person' && n.sameAs);
  if (!person) fail(`${url}: no hay nodo Person con sameAs`);
  else if (person.name !== fullName) fail(`${url}: Person.name es ${person.name}`);
}

for (const [url, html] of pages) {
  const alts = hreflang(html);
  const other = alts.en && url.startsWith(`${site}/en`) ? alts.es : alts.en;
  if (!other) continue;
  const otherHtml = pages.get(other) ?? (existsSync(htmlFile(other)) ? readFileSync(htmlFile(other), 'utf8') : null);
  if (!otherHtml) {
    fail(`${url}: hreflang apunta a ${other}, que no esta en el sitemap ni en dist/`);
    continue;
  }
  const back = hreflang(otherHtml);
  if (back.es !== url && back.en !== url) fail(`${url}: hreflang no es reciproco con ${other}`);
}

report();

function htmlFile(url) {
  const path = url.slice(site.length) || '/';
  if (path === '/') return join(dist, 'index.html');
  return join(dist, path.replace(/^\//, '').replace(/\/$/, ''), 'index.html');
}

function attr(html, re) {
  const m = html.match(re);
  return m ? m[1] : null;
}

function meta(html, name) {
  const re = new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]*)"`);
  return attr(html, re);
}

function hreflang(html) {
  const out = {};
  for (const m of html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/g)) {
    out[m[1]] = m[2];
  }
  return out;
}

function report(count = urls.length) {
  if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`${errors.length} fallo(s)`);
    process.exit(1);
  }
  console.log(`ok  ${count} URL, robots.txt, JSON-LD y tarjetas de X`);
  process.exit(0);
}
