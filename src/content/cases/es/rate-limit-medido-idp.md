---
title: Un rate limit calibrado con datos, no a ojo
description: La única regla de rate limiting del plan gratuito de Cloudflare, puesta delante del login del IdP con un umbral sacado de siete días de logs.
date: 2026-12-10
draft: false
kind: Seguridad
order: 8
stack: [Cloudflare WAF, Loki, Traefik, Authentik, CrowdSec]
result: Umbral de 20 peticiones en 10 s, cinco veces el máximo real observado; una ráfaga de 40 se corta a la mitad y se recupera sola en 15 s.
---

## Contexto

Desde que todo el acceso remoto a casa pasa por Zero Trust, el proveedor de identidad es una
pieza crítica: si cae, nadie entra desde fuera. La auditoría de diciembre encontró dos riesgos:

- El esquema OpenAPI del IdP se servía sin autenticar: **3,7 MB y 2,5 s de CPU** por petición.
  Un bucle de `curl` bastaba para tumbarlo.
- El endpoint que ejecuta los flujos de login no tenía límite en el edge. El rate limit de
  Traefik (100 peticiones/s por IP) era demasiado alto para un formulario de login.

## Restricciones

El plan Free de Cloudflare da **una sola** regla de rate limiting, con periodo y bloqueo fijos de
10 s, sin filtrar por método. Había que elegir bien dónde gastarla.

## Decisiones

- **El esquema**, que nadie necesita desde fuera, se bloquea en el WAF (y desde el origen ya no
  se publica).
- **La regla de rate limit va al executor de flows**: es el único endpoint que hace trabajo por
  cada intento de login.

## Calibrar el umbral

Un número inventado es o inútil o un corte para usuarios legítimos. Medí en Loki el máximo de
peticiones al executor **por IP externa en ventanas de 10 s durante 7 días**: 4. Fijé el umbral
en 20, cinco veces ese pico, para que un login lento con reintentos nunca lo toque.

Prueba con una ráfaga de 40 peticiones:

- 21 respuestas 200 y 19 con 429.
- A los 15 s, de nuevo 200.

## Defensa en profundidad

Esta regla frena antes de que el tráfico llegue a casa. Detrás siguen CrowdSec con su escenario
de fuerza bruta contra Authentik y la política de reputación del propio IdP. Cada capa cubre lo
que la anterior deja pasar.

## Lo que aprendí

- En un plan con recursos escasos, la pregunta no es "qué proteger" sino "qué protege más por
  regla".
- Los umbrales se miden, no se adivinan. Y la medida necesita saber de dónde sale la IP real:
  aquí solo uno de los entrypoints de Traefik la registraba.
