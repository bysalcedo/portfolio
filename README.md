# bysalcedo.com

Web personal de Daniel Salcedo, ingeniero cloud: CV, casos de estudio y postmortems del homelab Ebro.
Astro estático y bilingüe (español por defecto, inglés en `/en/`), servido por Cloudflare Workers en
[bysalcedo.com](https://bysalcedo.com/).

## Desarrollo

Node 24 (`.nvmrc`).

```bash
npm ci
npm run dev                     # los borradores (draft: true) se ven en dev
npm run check                   # tipos y plantillas de Astro
SHOW_DRAFTS=1 npm run build     # build local con borradores, para revisarlos
npm run sanitize                # IPs, MACs, UUIDs, hostnames internos y SANITIZE_DENYLIST (src, public y dist)
npm run check:seo               # tras el build: sitemap, canonical, hreflang, JSON-LD, tarjetas de X y robots.txt
```

## Contenido

| Qué | Dónde |
|---|---|
| CV resumido (el completo no se publica) | `src/data/cv.{es,en}.yaml` |
| Casos de estudio | `src/content/cases/{es,en}/*.md` |
| Postmortems | `src/content/blog/{es,en}/*.md` |
| Diagramas de los postmortems, uno por idioma | `src/content/blog/img/{es,en}/<slug>.png` |
| Portadas y diagramas para dev.to | `public/img/devto/` |
| Textos de la interfaz | `src/i18n/ui.ts` |
| Borradores de hilos de X (no se publican) | `docs/blog-to-thread.md`, `docs/threads/` |
| `/agentes/` y `/agents.json` (contacto, contenido y normas para agentes de IA) | `src/lib/agents.ts` |
| `/llms.txt`: el resumen es fijo; casos y artículos salen del contenido | `src/pages/llms.txt.ts` |
| Privacidad y aviso legal (fecha al final; revisarla si cambia el hosting o la analítica) | `src/views/Privacy.astro` |

Una entrada solo se publica con `draft: false`. Si falta la versión inglesa, `/en/` sirve la española
marcada como `ES`.

El diseño es tipográfico, sin fotos: Archivo Black para titulares y monoespaciada para etiquetas, sobre
la paleta de /bySalcedo. Las únicas imágenes son los diagramas de los postmortems y los iconos de línea
de los casos, uno por `kind` (`src/components/KindIcon.astro`; un `kind` nuevo sin icono rompe el build).
Los logos de los perfiles están en `src/components/BrandIcon.astro` (Simple Icons, CC0). La imagen Open Graph
de cada entrada se genera en el build (`src/lib/og.ts`); `public/og.png`, la general, se hace a mano con
el mismo estilo que el hero.

Las reglas de diseño están en `.superdesign/design-system.md`. La skill de
[Superdesign](https://github.com/superdesigndev/superdesign-skill) va copiada en `.claude/skills/superdesign`, con la
CLI fijada, para explorar variantes desde Claude Code (`/superdesign`); generar borradores pide cuenta y gasta créditos.

## Despliegue

`main` solo admite cambios por PR, con el check `build` en verde. CI (`.github/workflows/ci.yml`)
construye el sitio, lo sanea, comprueba los enlaces internos y prueba la imagen de revisión.

En cada push a `main`, el job `deploy`:

1. Publica `dist/` en Cloudflare Workers (`wrangler.jsonc`): assets estáticos con las cabeceras de
   `public/_headers`, y `worker/index.js` solo para `/served-by.json`.
2. Publica el Worker de `www.bysalcedo.com` (`www/`), que solo devuelve un 301 al apex.
3. Avisa a IndexNow de las URL nuevas o modificadas (`scripts/indexnow.mjs`). Para reenviarlas todas,
   lanzar el workflow a mano con `indexnow_all`.

Rollback: `npx wrangler rollback`.

## Imagen de revisión

CI publica también `ghcr.io/bysalcedo/portfolio:<sha8>-preview` (amd64, con borradores) para la
instancia de revisión del clúster Ebro, detrás de Authentik. CI no toca el tag desplegado: se sube con
un PR en `k3s-rancher`.

En esa imagen, nginx (`nginx/`) pone las cabeceras de seguridad y responde `/healthz` y
`/served-by.json`, este último con el pod y el nodo (`NODE_NAME`) que sirven la visita.
