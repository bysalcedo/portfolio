---
title: Auditar mi propia web como si fuera de otro
description: Caja negra contra el edge y caja blanca del repo. La web estaba bien; lo flojo estaba alrededor. Diecisiete hallazgos, casi todos cerrados el mismo día.
date: 2026-12-08
draft: false
kind: Seguridad
order: 13
stack: [Astro, GitHub Rulesets, Secret Scanning, Dependabot, nginx, Cloudflare]
result: Repo con ruleset, secret scanning y push protection; npm audit a cero; saneado sobre lo que se publica de verdad.
---

## Contexto

Esta web es lo primero que ve quien evalúa mi trabajo. Si digo que audito sistemas, tiene que
aguantar una auditoría. La hice con dos métodos:

- **Caja negra** contra el edge: `curl --resolve`, DoH, `openssl s_client`, métodos HTTP raros,
  rutas que no deberían existir.
- **Caja blanca** del repo: nginx, JavaScript, CI, dependencias y ajustes de GitHub.

## Lo que estaba bien

CSP sin `unsafe-inline` en scripts, `frame-ancestors 'none'`, solo TLS 1.3, contenedor sin
privilegios y de solo lectura, acciones de CI fijadas por SHA, el JavaScript escribiendo con
`textContent` y ninguna IP ni hostname interno en el build.

## Lo que no

El riesgo no estaba en la web, sino **alrededor**:

| Hallazgo | Riesgo |
|---|---|
| `main` sin protección | Un push directo o un token robado publica sin pasar el saneado |
| Secret scanning y push protection apagados | Gratis en un repo público, y desactivados |
| `renovate.json` que nadie procesaba | Dependencias atrasadas con avisos moderados |
| HSTS del origen con `includeSubDomains` | Contradecía la decisión de la zona; latente |
| El saneado no miraba componentes ni `public/` | Datos internos podían colarse fuera de `src/content` |

## Arreglos

- **Ruleset** en `main`: PR obligatoria, check de build requerido, sin force push ni borrado.
- **Secret scanning, push protection y alertas de Dependabot** activados por API.
- **Dependabot en lugar de Renovate** para este repo: configurar el Renovate del homelab para
  procesarlo exigía tocar su configuración global. Astro actualizado, `npm audit` a cero.
- **El saneado recorre `dist/` después del build**: lo que importa es lo que se publica, no lo
  que hay en una carpeta concreta.
- `security.txt` con caducidad, HSTS alineado con la zona y prueba de humo de la imagen en CI.

## Lo que aprendí

- En un sitio estático la superficie real es la cadena de suministro: quién puede publicar y qué
  pasa antes de publicar.
- Un fichero de configuración que nadie lee da falsa seguridad. Mejor la herramienta nativa que
  sí funciona.
