// Contrato de /agents.json, que tambien pinta /agentes/ y /en/agents/: una sola fuente. No es un
// estandar; el resumen para LLM que si siguen algunas herramientas es /llms.txt.
import { contact, routes, seek, type Lang } from '../i18n/ui';
import { loadCv } from './cv';

const site = 'https://bysalcedo.com';
const abs = (path: string) => new URL(path, site).href;
const cv = { es: loadCv('es'), en: loadCv('en') };
const both = <T>(f: (lang: Lang) => T) => ({ es: f('es'), en: f('en') });

export const agents = {
  version: 1,
  url: both((l) => abs(routes[l].agents)),
  person: {
    name: cv.es.name,
    headline: both((l) => cv[l].headline),
    location: both((l) => cv[l].location),
    languages: both((l) => cv[l].languages),
    looking_for: seek,
  },
  contact,
  content: {
    llms: abs('/llms.txt'),
    cv: both((l) => abs(routes[l].cv)),
    cases: both((l) => abs(routes[l].cases)),
    blog: both((l) => abs(routes[l].blog)),
    rss: both((l) => abs(routes[l].rss)),
    sitemap: abs('/sitemap-index.xml'),
  },
  live: {
    url: 'https://ebro.bysalcedo.com/served-by.json',
    about: {
      es: 'Qué pod y qué nodo del cluster Ebro contestan. Limitado a dos peticiones por segundo.',
      en: 'Which pod and which node of the Ebro cluster answer. Limited to two requests per second.',
    },
  },
  rules: {
    es: [
      'Todo el contenido es público y estático: no hay API, formularios ni cuentas.',
      'Puedes citarlo enlazando a la fuente.',
      'El correo es el canal de contacto y lo lee una persona. Nada de envíos masivos.',
      'El CV completo no está publicado: se pide por correo.',
    ],
    en: [
      'All content is public and static: there is no API, form or account.',
      'You can quote it with a link to the source.',
      'Email is the contact channel and a person reads it. No bulk mail.',
      'The full resume is not published: ask for it by email.',
    ],
  },
};
