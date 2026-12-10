---
title: SEO técnico para una web de 48 páginas
description: Imagen social propia por entrada generada en el build, hreflang entre slugs distintos, fechas de modificación y un favicon que Google aceptara.
date: 2026-12-08
draft: false
kind: SEO
order: 14
stack: [Astro, satori, "@astrojs/sitemap", JSON-LD, Google Search Console, Bing Webmaster Tools]
result: 48 URL en el sitemap con lastmod y hreflang, una og:image por entrada, descripciones bajo 160 caracteres y la web verificada en Google y Bing.
---

## Contexto

La base era buena: `canonical`, `hreflang` con `x-default`, JSON-LD `Person` y `BlogPosting`,
sitemap y RSS en dos idiomas, HTML de 6 KB comprimido y TTFB por debajo de 100 ms. La auditoría
encontró los detalles que separan "correcto" de "cuidado".

## Lo que cambié

**Una imagen social por entrada.** Todas las páginas compartían la misma `og:image`. En LinkedIn,
que es el canal principal, cada caso y cada postmortem se veía igual. Ahora se genera en el build
con `satori`: título y marca, 1200x630, y se usa también en el `image` del JSON-LD.

**Hreflang entre slugs distintos.** `@astrojs/sitemap` empareja idiomas por ruta y `/casos/` no
casa con `/en/cases/`: 14 URL iban sin alternates en el sitemap. Una función `serialize` añade
los pares.

**Fechas de modificación.** Campo `updated` opcional en el frontmatter que alimenta
`dateModified`, `article:modified_time` y el `lastmod` del sitemap.

**Detalles:**

- La 404 sin `canonical` ni `og:url`.
- `/index.html` redirige a la URL con barra.
- 13 descripciones recortadas por debajo de 160 caracteres.
- `favicon.ico` y `apple-touch-icon`.

**El favicon que Google no aceptaba.** El `.ico` traía 16, 32 y 48 px, pero el enlace declaraba
solo `32x32`. Google exige 48 px o múltiplo: se declaran los tres tamaños y se añade uno de 192.

## Medir

- Dominio verificado en **Search Console** (TXT) y **Bing Webmaster Tools**, con el sitemap
  enviado.
- Tras mover la web a Workers, comprobado de nuevo: verificaciones, `robots.txt` con `Sitemap:`,
  las 48 URL en 200 con su canonical y las redirecciones de `www` y `http`.

## Lo que aprendí

- El SEO técnico es sobre todo consistencia: que HTML, sitemap y datos estructurados digan lo
  mismo.
- La plataforma donde se comparte manda. Para un perfil técnico eso es LinkedIn, y su vista
  previa importa más que un punto de Lighthouse.
