---
title: El WAF que bloqueaba a quien quería leerme
description: La regla geográfica que protegía casa dejaba a LinkedIn sin vista previa, a Googlebot con 403 y a mi propio monitor fuera. Excepciones por host y por identidad, no por país.
date: 2026-12-10
draft: false
kind: Seguridad
order: 15
stack: [Cloudflare WAF, Verified Bots, Cloudflare Access, Google Search Console]
result: La web y sus crawlers pasan; el resto de la zona sigue con bloqueo fuera de la UE y challenge fuera de España.
---

## Contexto

La zona tiene dos reglas geográficas en el WAF: **bloqueo fuera de la UE** y **challenge fuera
de España**. Para los servicios de casa son razonables: nadie de fuera tiene que entrar. Pero en
la misma zona vive esta web, cuyo público es justo el contrario.

## Tres síntomas, una causa

1. **LinkedIn sin vista previa.** El Post Inspector recibía 403: el perfil enlazaba a la web y
   salía un enlace desnudo. Cualquier persona de selección fuera de España veía un captcha.
2. **Un monitor que fallaba sin motivo.** El Worker que vigila a Gatus recibía 403. Un Cron
   Trigger se ejecuta desde cualquier colo del mundo, no desde el más cercano.
3. **Search Console marcaba 403** en el endpoint de la tarjeta en vivo. Googlebot sale de
   Estados Unidos.

## La solución

Excepciones estrechas, no reglas más laxas:

- **La web y `www`**: fuera de las dos reglas. Es contenido público por definición.
- **El endpoint de la tarjeta**: solo la ruta exacta, y para el resto del host solo bots
  verificados (`cf.client.bot`). Googlebot recibe ahora un 404 limpio y descarta la URL.
- **El monitor**: por identidad, con el client id de su service token de Access en la cabecera.
  Ni por IP ni por país, que en Workers no significan nada.
- **La política MTA-STS del correo**: la leen servidores de todo el mundo.

## Verificación

- Post Inspector de LinkedIn con vista previa completa.
- El 403 desapareció de Search Console.
- Desde fuera de la UE, cualquier otro host de la zona sigue bloqueado.

## Lo que aprendí

- Las reglas geográficas protegen bien un homelab y castigan a una web pública. Si conviven en
  la misma zona, cada hostname nuevo pensado para visitantes de fuera necesita entrar en la
  excepción desde el primer día. Quedó como regla del proceso.
- Una excepción por identidad (token o bot verificado) es mucho más estrecha que una por
  geografía.
