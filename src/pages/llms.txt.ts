// Resumen del sitio para LLM (llmstxt.org), con todos los casos y articulos publicados.
import type { APIContext } from 'astro';
import { contact, routes } from '../i18n/ui';
import { entries } from '../lib/content';

export async function GET({ site }: APIContext) {
  const abs = (path: string) => new URL(path, site).href;
  const list = async (kind: 'cases' | 'blog') =>
    (await entries(kind, 'es')).map((e) => `- [${e.data.title}](${abs(`${routes.es[kind]}${e.slug}/`)}): ${e.data.description}`).join('\n');
  const body = `# Daniel Salcedo Rodríguez

> Technical Lead y arquitecto multicloud en Minsait (Indra). Dirige un equipo de cuatro ingenieros y diseña landing zones en Azure, AWS, Google Cloud y OCI con Terraform y CI/CD. En Ebro, su laboratorio personal de Kubernetes, prueba la recuperación de datos y la alta disponibilidad. Le interesan los equipos de plataforma y SRE y prefiere trabajar en modalidad híbrida en Cantabria o el norte de España.

Perfiles de Daniel Salcedo Rodríguez: [LinkedIn](${contact.linkedin}), [GitHub](${contact.github}), [DEV Community](${contact.devto}) y [X](${contact.x}). El CV completo se envía por email a quien lo pida.

## Perfil

- [Portada](${abs(routes.es.home)}): quién es y en qué trabaja.
- [CV](${abs(routes.es.cv)}): experiencia, competencias y formación.
- [CV (English)](${abs(routes.en.cv)})
- [Home (English)](${abs(routes.en.home)})
- [Para agentes](${abs(routes.es.agents)}): contacto, contenido y normas, también en [JSON](${abs('/agents.json')}).

## Casos de estudio

- [Todos los casos](${abs(routes.es.cases)}): incidentes, decisiones y mediciones reales de Ebro.
${await list('cases')}

## Blog

- [Artículos técnicos](${abs(routes.es.blog)}): notas de operación, redes y seguridad.
- [Feed RSS](${abs(routes.es.rss)})
${await list('blog')}

## Optional

- [English case studies](${abs(routes.en.cases)})
- [English blog](${abs(routes.en.blog)})
- [Sitemap](${abs('/sitemap-index.xml')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
