---
title: La barra codificada que se saltaba Cloudflare Access
description: Una auditoría desde fuera encontró la consola de administración del IdP accesible con un %2F. Cerrado en dos capas independientes el mismo día.
date: 2026-12-10
draft: false
kind: Seguridad
order: 7
stack: [Cloudflare WAF, Cloudflare Access, Traefik, Authentik, Loki]
result: Salto de Access cerrado en el edge y en el origen, verificado con la primera capa apagada.
---

## Contexto

El proveedor de identidad (Authentik) es lo único de casa publicado en internet: lo necesitan
Cloudflare Access y el login de WARP. La consola de administración, `/if/admin/`, estaba
protegida además por una aplicación de Access. En la auditoría de diciembre probé esa protección
desde fuera, como lo haría un atacante, con `curl --path-as-is` contra el edge.

## El hallazgo

- `/if/admin/` devolvía 302 a Access, como debía.
- `/if/admin%2F`, `/if%2Fadmin/` y `/if/admin%2Fcore` devolvían **200 con la consola de
  administración**.

Access comparaba la ruta sin decodificar; el origen la decodificaba y servía la consola. La API
de administración seguía pidiendo sesión (403), así que el fallo era de la capa de Access, no de
Authentik. Pero una capa de defensa que se salta con un carácter no es una capa.

## La solución, en dos capas

**Capa 1, en el edge (minutos).** Una regla custom del WAF que bloquea en ese host cualquier ruta
cuya forma *sin decodificar* contenga `%2f`, `%5c` o `%25` (doble codificación), en minúsculas.
Ninguna de esas formas tiene uso legítimo en un IdP.

**Capa 2, en el origen (horas).** El túnel publicaba Authentik entero. Lo cambié por una lista
blanca:

- El `Ingress` genérico pasa a escuchar solo en el entrypoint interno.
- Una `IngressRoute` en el entrypoint del túnel admite solo los prefijos que necesita un login
  desde fuera: flows, executor, estáticos, salud, OIDC y una ruta exacta de branding.
- `allowEncodedSlash: false` explícito en ese entrypoint. La documentación de Traefik y su aviso
  de seguridad se contradecían sobre el valor por defecto; lo comprobé en la versión desplegada
  y era `true`.

Los prefijos no salieron de la documentación sino de **7 días de logs en Loki** filtrados por IP
externa. Detalle no obvio: el tráfico de casa llega a Traefik con SNAT a una IP de pod, así que
solo el entrypoint del túnel registra la IP real.

## Verificación

- Con la regla del WAF activa: las cinco variantes dan 403; el login normal sigue en 200.
- **Con la regla apagada 10 segundos**: las mismas rutas dan 400 o 404 desde Traefik. La segunda
  capa funciona sola.
- La interfaz de usuario y la API de administración dan 404 desde fuera; desde la LAN no cambia
  nada.
- La sonda externa de disponibilidad, que pide la raíz y sigue redirecciones, sigue en verde.

## Lo que aprendí

- Las pruebas de una auditoría tienen que hacerse desde donde está el atacante, no desde la LAN.
- Una regla de WAF es un parche; la reducción de superficie en el origen es el arreglo. Tener
  las dos, y probar cada una por separado, es lo que convierte "creo que está cerrado" en
  "está cerrado".
- Cada cambio quedó con su copia previa y su receta de vuelta atrás antes de aplicarse.
