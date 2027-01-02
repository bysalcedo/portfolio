# bysalcedo.com: instrucciones para agentes

Web personal de Daniel Salcedo. Astro estático y bilingüe, servido por Cloudflare Workers.
Estructura, comandos y despliegue: `README.md`. Reglas de diseño: `.superdesign/design-system.md`.
Lee solo lo que necesites para la tarea.

## Repo público

- Nunca subas claves, IP, MAC, nombres internos de hosts, rutas privadas ni datos personales.
  Tampoco en PR, issues, capturas o borradores: `draft: true` oculta la página, no el fichero.
- `npm run sanitize` ayuda, pero no lo detecta todo. Revisa el diff antes de subirlo.

## Flujo

- `main` solo admite PR con el check `build` en verde. Trabaja en rama, mejor en un worktree
  (`git worktree add ../portfolio-<tema>`), y con una PR por tema.
- **Mergear publica la web.** No mergees ni pongas `draft: false` sin el visto bueno de Daniel.
- No publiques en X, LinkedIn ni dev.to: deja el borrador preparado.

## Comprobaciones

Node 24 (`.nvmrc`). Ejecuta lo que cubra tu cambio:

```bash
npm run check
npm run build
npm run sanitize
npm run check:seo    # después del build
```

El lockfile se regenera con Node 24 y npm 11: con npm 10 se pierden campos `libc`.

## Textos

- Escribe primero en español, como se lo contarías a un colega: frases enlazadas, verbos corrientes
  y pocas negritas. Sin calcos del inglés ni lecciones en forma de aforismo.
- La versión inglesa se escribe después, a partir de la española. Mantén las dos al día.
- No inventes cifras, fechas ni experiencia: salen de `src/data/`, del contenido publicado o de Daniel.
- Los textos de la interfaz van en `src/i18n/ui.ts`, en los dos idiomas.

## Diseño

- Solo tema oscuro. Diseño tipográfico, sin fotos.
- CSS y JS propios: no añadas dependencias de interfaz sin preguntar.
- Un `kind` nuevo en los casos necesita su icono en `src/components/KindIcon.astro`, o falla el build.
- En los SVG, separa los números con espacios: pegados (`.6.113`) parecen una IP y salta el saneado.
- `/agentes/` y `/agents.json` son ficheros estáticos: no enlaces ahí servicios del clúster.
