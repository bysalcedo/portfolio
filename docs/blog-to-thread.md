# De un artículo a un hilo de X

Flujo para reutilizar un artículo o un caso de bysalcedo.com en X (`@bysalcedolab`). El agente prepara el borrador. Solo Daniel publica. El agente nunca llama a la API de X ni publica en X o en dev.to.

## Pasos

1. Daniel publica o elige un artículo de `src/content/blog/es/` o un caso de `src/content/cases/es/`.
2. El agente lee la entrada y escribe un borrador en `docs/threads/<slug>.md` con esta estructura:

```markdown
# Hilo: <título del artículo>
Fuente: https://bysalcedo.com/blog/<slug>/
Estado: borrador, pendiente de revisión de Daniel

## 1/6
<Gancho: el problema concreto o el error, en primera persona.>

## 2/6
<Contexto mínimo.>

## 3/6
<Qué descubrí.>

## 4/6
<Qué cambié.>

## 5/6
<La lección que otra persona puede aplicar.>

## 6/6
Lo cuento entero aquí: https://bysalcedo.com/blog/<slug>/
<Una pregunta breve para abrir conversación.>
```

Si la fuente es un caso, la URL es `https://bysalcedo.com/casos/<slug>/`.

3. Además, prepara dos posts sueltos del mismo artículo bajo el encabezado `## Posts sueltos`: uno con una medición o resultado y otro con una lección práctica. Máximo 280 caracteres cada uno, separados con `### Post A` y `### Post B`. Indica qué imagen existente podría acompañarlos (diagrama de `src/content/blog/img/es/<slug>.png` o imagen Open Graph).

4. Normas:
   - Español, voz de Daniel.
   - Cada post de 280 caracteres como máximo, contando cualquier URL como 23.
   - Si hay emojis, cada uno cuenta como 2 caracteres.
   - Sin inventar datos.
   - Sin revelar datos internos del homelab.
   - Si se adapta para dev.to, usar siempre la URL original como canonical, como ya hacen los artículos publicados allí.

5. Comprobar el borrador:

```bash
node scripts/check-thread.mjs docs/threads/<slug>.md
```

El script falla si algún post pasa de 280 caracteres, si el último post del hilo no contiene la URL fuente o si el Markdown fuente correspondiente a esa URL no existe.

6. Solo Daniel publica. El agente no llama a la API de X.

Los borradores viven en `docs/` y no se copian a `public/` ni a `dist/`.
