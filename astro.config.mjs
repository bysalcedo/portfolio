import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

const site = 'https://bysalcedo.com';
const sections = { cases: { es: '/casos/', en: '/en/cases/' }, blog: { es: '/blog/', en: '/en/blog/' } };

// Fecha de cada entrada (updated si existe, si no date) por URL, para lastmod. Una entrada sin
// traduccion se sirve en /en/ con el contenido espanol: hereda su fecha.
const lastmod = new Map();
const newest = (dates) => new Date(Math.max(...dates.map(Number)));
const byLang = { es: [], en: [] };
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
  // El indice de la seccion cambia cuando cambia su entrada mas reciente.
  lastmod.set(`${site}${paths.es}`, newest(Object.values(es)));
  lastmod.set(`${site}${paths.en}`, newest(Object.values(en)));
  byLang.es.push(...Object.values(es));
  byLang.en.push(...Object.values(en));
}
// La portada lista lo ultimo de blog y casos. CV y privacidad no tienen fecha fiable en el
// build (la CI clona con profundidad 1): sin lastmod mejor que uno falso.
lastmod.set(`${site}/`, newest(byLang.es));
lastmod.set(`${site}/en/`, newest(byLang.en));

// El plugin empareja idiomas por ruta, y /casos/ no casa con /en/cases/ ni /privacidad/ con
// /en/privacy/: se anaden a mano.
const altPairs = [
  ['/casos/', '/en/cases/'],
  ['/privacidad/', '/en/privacy/'],
];
const localizedAlt = (url) => {
  const path = url.slice(site.length);
  for (const [es, en] of altPairs) {
    const rest = path.startsWith(es) ? path.slice(es.length) : path.startsWith(en) ? path.slice(en.length) : null;
    if (rest === null) continue;
    return [
      { lang: 'es-ES', url: `${site}${es}${rest}` },
      { lang: 'en-US', url: `${site}${en}${rest}` },
    ];
  }
  return undefined;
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
        if (!item.links) item.links = localizedAlt(item.url);
        return item;
      },
    }),
  ],
  build: { inlineStylesheets: 'never' },
});
