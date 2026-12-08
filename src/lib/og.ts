// Imagen Open Graph de cada entrada (1200x630), generada en el build: titulo, tipo y marca.
// satori no lee woff2: se usa el .woff de @fontsource. Rutas desde la raiz del repo (cwd del build):
// import.meta.url apunta al bundle, no al fuente.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const require = createRequire(import.meta.url);
const font = readFileSync(require.resolve('@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff'));
const emblem = `data:image/svg+xml;base64,${readFileSync('public/favicon.svg').toString('base64')}`;

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

export async function ogImage(label: string, title: string): Promise<Uint8Array<ArrayBuffer>> {
  const size = title.length > 60 ? 64 : title.length > 36 ? 76 : 92;
  const tree =
    // satori suma padding y borde al tamano: 1040 + 2x80 = 1200 y 470 + 2x72 + 16 = 630.
    h('div', { width: 1040, height: 470, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '72px 80px', background: '#070d0a', color: '#f6f8f5', fontFamily: 'Archivo Black', borderBottom: '16px solid #6dbb8b' }, [
    h('div', { display: 'flex', fontSize: 30, color: '#6dbb8b', textTransform: 'uppercase', letterSpacing: '0.06em' }, label),
    h('div', { display: 'flex', fontSize: size, lineHeight: 1.02, letterSpacing: '-0.02em' }, title),
    h('div', { display: 'flex', alignItems: 'center', fontSize: 30, color: '#a9b8ae' }, [
      h('img', { width: 56, height: 56, marginRight: 20 }, undefined, { src: emblem, width: 56, height: 56 }),
      h('div', { display: 'flex' }, 'Daniel Salcedo · bysalcedo.com'),
    ]),
  ]);
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: [{ name: 'Archivo Black', data: font, weight: 400, style: 'normal' }] });
  return new Uint8Array(new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng());
}

export const ogPath = (lang: string, kind: string, slug: string) => `/og/${lang}/${kind}/${slug}.png`;
