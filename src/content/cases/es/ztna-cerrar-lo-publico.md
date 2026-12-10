---
title: Cerrar casa a internet sin perder el acceso
description: De decenas de servicios publicados a dos. El resto, solo desde dispositivos inscritos en Cloudflare One, con política por usuario y versión mínima de sistema.
date: 2026-12-04
draft: false
kind: Identidad y red
order: 9
stack: [Cloudflare One, WARP, Gateway, Cloudflare Tunnel, Terraform, Authentik]
result: Solo dos hostnames de casa públicos; 38 rutas privadas, con políticas en Terraform y checks de sistema operativo por dispositivo.
---

## Contexto

Los servicios de casa (fotos, nube, domótica, ofimática) estaban publicados por un Cloudflare
Tunnel con SSO delante. Funcionaba, pero cada servicio publicado es superficie: un fallo en la app
o en la capa de autenticación queda expuesto a todo internet.

## Objetivo

Que desde internet solo se vea lo imprescindible:

- **El IdP**, porque es el que autentica el propio acceso Zero Trust.
- **Un endpoint de solo lectura** que alimenta la tarjeta en vivo de esta web.

Todo lo demás, accesible solo desde dispositivos inscritos en WARP.

## Diseño

- **Hostname routes privadas** del túnel: el nombre resuelve a una IP de Cloudflare y solo un
  cliente WARP llega al origen.
- **Políticas de Gateway por usuario**: yo llego a todo; otra persona de casa solo a las cinco
  apps que usa, filtradas por SNI.
- **Client checks**: versión mínima del sistema operativo por plataforma. Un dispositivo sin
  actualizar cae en el bloqueo por defecto.
- **Todo en Terraform**, con la configuración del túnel importada para que un cambio a mano salga
  como drift.

## Problemas que aparecieron

- **Todo caía en el bloqueo por defecto en el piloto.** Gateway reescribe la IP inicial de
  Cloudflare a la IP real del origen antes de evaluar las políticas de red. La política de
  permitir solo miraba el rango inicial: 42 bloqueos contra el proxy de casa. La política admite
  ahora el destino real.
- **El plan de Terraform nunca convergía.** La API devuelve la duración de sesión como
  `168h0m0s`; yo la declaraba como `168h`. Mismo valor, diff eterno.
- **Decisión aceptada**: los enlaces públicos de compartir de fotos y nube se rompen. Se documentó
  como coste conocido.

## Resultado

- Dos hostnames públicos de casa; el resto, 38 rutas privadas detrás de WARP.
- Un servicio nuevo no se publica: entra en la lista de hostnames privados y, si lo usa alguien
  más, en su política.
- Runbook con la sección *Emergencia*: qué funciona fuera de la UE, cómo entrar si el IdP cae.

## Lo que aprendí

- Zero Trust no es un producto sino una decisión de alcance. La parte difícil fue decidir qué
  rompía y aceptarlo por escrito.
- Un plan de Terraform que no converge es un bug, aunque no cambie nada: esconde el drift real.
