# bysalcedo.com

Portfolio de Daniel Salcedo, ingeniero cloud. Astro estatico, bilingue (es por defecto, en en `/en/`),
servido por nginx desde el cluster Ebro (y despues desde una VM de Oracle Cloud) detras de Cloudflare Tunnel.

## Desarrollo

```bash
npm ci
npm run dev                     # los borradores (draft: true) se ven en dev
SHOW_DRAFTS=1 npm run build     # build local con borradores, para revisarlos
npm run sanitize                # IPs, MACs, UUIDs, hostnames internos y SANITIZE_DENYLIST (src, public y dist)
```

## Contenido

| Que | Donde |
|---|---|
| CV resumido (el completo no se publica) | `src/data/cv.{es,en}.yaml` |
| Casos de estudio | `src/content/cases/{es,en}/*.md` |
| Postmortems | `src/content/blog/{es,en}/*.md` |
| Textos de la interfaz | `src/i18n/ui.ts` |
| Privacidad y aviso legal (fecha al final; revisarla si cambia el hosting o la analitica) | `src/views/Privacy.astro` |

Una entrada solo se publica con `draft: false`. Si falta la version inglesa, `/en/` sirve la espanola
marcada como `ES`.

Sin fotos: el diseno es solo tipografia (Archivo Black para titulares, monoespaciada para etiquetas)
sobre la paleta de /bySalcedo. `public/og.png` se genera a mano con el mismo estilo que el hero.

## Despliegue

CI (`.github/workflows/ci.yml`) construye el sitio, lo sanea y comprueba enlaces. En cada push a
`main`, el job `deploy` publica `dist/` en Cloudflare Workers (`wrangler.jsonc`), que sirve
`bysalcedo.com`: assets estaticos con las cabeceras de `public/_headers`, y `worker/index.js` solo
para `/served-by.json`. Rollback: `npx wrangler rollback`.
`www.bysalcedo.com` es otro Worker (`www/`), que solo devuelve un 301 al apex.

## Imagen (revision iam)

CI publica tambien `ghcr.io/bysalcedo/portfolio:<sha8>-preview` (amd64, con borradores) para la
instancia de revision del cluster, detras de Authentik. El tag desplegado no lo toca CI: se sube con
un PR en k3s-rancher.

nginx (`nginx/`) pone las cabeceras de seguridad y responde `/served-by.json` con el pod y el nodo
(`NODE_NAME`) que sirven la visita, y `/healthz`.
