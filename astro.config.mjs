import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

const site = 'https://bysalcedo.com';
const sections = { cases: { es: '/casos/', en: '/en/cases/' }, blog: { es: '/blog/', en: '/en/blog/' } };

// Fecha de cada entrada (updated si existe, si no date) por URL, para lastmod. Una entrada sin
// traduccion se sirve en /en/ con el contenido espanol: hereda su fecha.
const lastmod = new Map();
for (const [kind, paths] of Object.entries(sections)) {
  const dir = `./src/content/${kind}`;
  const read = (lang) =>
    Object.fromEntries(
      readdirSync(`${dir}/${lang}`).filter((f) => f.endsWith('.md')).map((f) => {
        const fm = parse(readFileSync(`${dir}/${lang}/${f}`, 'utf8').split(/^---$/m)[1]);
        return [f.slice(0, -3), new Date(fm.updated ?? fm.date)];
      }),
    );
  const es = read('es');
  const en = { ...es, ...read('en') };
  for (const [slug, d] of Object.entries(es)) lastmod.set(`${site}${paths.es}${slug}/`, d);
  for (const [slug, d] of Object.entries(en)) lastmod.set(`${site}${paths.en}${slug}/`, d);
}

// El plugin empareja idiomas por ruta, y /casos/ no casa con /en/cases/: se anaden a mano.
const casesAlt = (url) => {
  const m = url.match(/^https:\/\/bysalcedo\.com\/(casos|en\/cases)\/(.*)$/);
  if (!m) return undefined;
  return [
    { lang: 'es-ES', url: `${site}/casos/${m[2]}` },
    { lang: 'en-US', url: `${site}/en/cases/${m[2]}` },
  ];
};

export default defineConfig({
  site,
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'es', locales: { es: 'es-ES', en: 'en-US' } },
      serialize(item) {
        const d = lastmod.get(item.url);
        if (d) item.lastmod = d.toISOString();
        if (!item.links) item.links = casesAlt(item.url);
        return item;
      },
    }),
  ],
  build: { inlineStylesheets: 'never' },
});
