# Design system de bysalcedo.com

Fuente de verdad de los valores: `src/styles/global.css`. Aquí están las reglas que el CSS no explica.

## Producto

Web personal de Daniel Salcedo, Technical Lead y arquitecto multicloud. La leen responsables técnicos y de
selección de equipos de plataforma y SRE, a menudo con dos minutos. Recorrido: portada, un caso de estudio, CV,
contacto. Los casos son la prueba principal y van antes que cualquier otra sección de la portada.

## Decisiones cerradas

- Solo tema oscuro.
- Sin certificaciones hasta que Daniel diga que las ha renovado.
- Sin fotos ni ilustraciones de stock. Imágenes: diagramas de los artículos e iconos de línea por tema.
- Español por defecto e inglés en `/en/`: todo texto de interfaz va en los dos idiomas (`src/i18n/ui.ts`).
- Los datos (cifras, resultados) salen del contenido. No inventar métricas, clientes ni testimonios.

## Color

| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#070d0a` | Fondo |
| `--field` | `#0b1f16` | Superficie elevada, código, hover de tarjeta |
| `--ink` | `#f6f8f5` | Texto |
| `--soft` | `#a9b8ae` | Texto secundario |
| `--accent` | `#6dbb8b` | Menta de marca: acción principal, etiquetas, estado activo |
| `--deep` | `#1f5b3b` | Insignias y trazo de la línea de tiempo |
| `--line` | `#17362a` | Filetes de 1 px |

Un solo acento. El relleno menta se reserva para la acción principal, el filtro activo y la ficha de Ebro.

## Tipografía

- Archivo Black (`--font-display`, servida desde el propio sitio): titulares. Nunca en párrafos.
- Sistema (`--font-text`): texto y títulos de tarjeta.
- Monoespaciada del sistema (`--font-code`): etiquetas, fechas, código y wordmark `/bySalcedo` (la barra es parte del nombre).

## Forma y composición

- Esquinas rectas, filetes de 1 px, sin sombras salvo el brillo de la terminal.
- Una rejilla de 76rem (`.wrap`); todo arranca en el mismo borde izquierdo.
- Secciones de texto: título a la izquierda y contenido a la derecha; una columna por debajo de 52rem.
- Líneas de lectura de 46rem como máximo.
- El número en contorno solo ordena las secciones de la portada; no va en páginas interiores.
- Flechas en ASCII: `->` avanza, `<-` vuelve.

## Componentes

- `CaseCards`: tema, título, descripción y resultado medible. En `/casos/` se filtra por tema.
- `PostRows`: fecha, título, formato y minutos, descripción y stack.
- `EntryPage`: texto, ficha lateral fija con resultado e índice, y tres entradas relacionadas al final.
- `LiveTerm`: datos reales del cluster. No convertirla en decoración ni simular la respuesta.
- `Close`: contacto en todas las páginas. Solo los enlaces tienen aspecto de enlace.

## Accesibilidad y límites técnicos

- Controles de 24 px como mínimo; 44 px en menú, botones y filtros.
- El contenido se ve sin JavaScript. La animación solo desplaza, nunca oculta, y respeta `prefers-reduced-motion`.
- Sin desborde horizontal desde 320 px.
- CSP `default-src 'self'`: nada de CDN, fuentes remotas ni scripts en línea. Un script nuevo va en `public/js/`.
- Sin framework de cliente ni Tailwind. Cada dependencia nueva se justifica en el PR.
