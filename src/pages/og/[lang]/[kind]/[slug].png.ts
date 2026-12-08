import type { APIRoute } from 'astro';
import { entries } from '../../../../lib/content';
import { ogImage } from '../../../../lib/og';
import { t, type Lang } from '../../../../i18n/ui';

export async function getStaticPaths() {
  const out = [];
  for (const lang of ['es', 'en'] as Lang[]) {
    for (const kind of ['cases', 'blog'] as const) {
      for (const e of await entries(kind, lang)) {
        const label = 'kind' in e.data ? e.data.kind : t(lang, e.data.format === 'articulo' ? 'blog.articulo' : 'blog.postmortem');
        out.push({ params: { lang, kind, slug: e.slug }, props: { label, title: e.data.title } });
      }
    }
  }
  return out;
}

export const GET: APIRoute = async ({ props }) =>
  new Response(await ogImage(props.label as string, props.title as string), { headers: { 'Content-Type': 'image/png' } });
