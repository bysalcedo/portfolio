---
title: Higiene de DNS y correo en una tarde
description: MTA-STS servido por un Worker, informes TLS-RPT, CAA y catorce registros huérfanos borrados uno a uno tras comprobar que nada los usaba.
date: 2026-12-10
draft: false
kind: Seguridad
order: 12
stack: [Cloudflare DNS, Cloudflare Workers, MTA-STS, TLS-RPT, DMARC, CAA, cert-manager]
result: Política MTA-STS publicada, CAA restringido a las CA en uso y 14 registros de pruebas antiguas eliminados sin romper ningún certificado.
---

## Contexto

La auditoría de diciembre señaló en la zona DNS lo que se acumula con los años:

- **Sin CAA**: cualquier autoridad certificadora podía emitir para el dominio.
- **Correo sin MTA-STS**: un atacante en el camino podía forzar la entrega en claro.
- **Restos**: 14 registros de retos ACME y de hostnames personalizados de pruebas antiguas.

## MTA-STS sin servidor

MTA-STS exige servir un fichero de política por HTTPS en un subdominio propio. En lugar de
levantar un servicio, un **Worker con custom domain** lo devuelve:

- MX permitidos (los del proveedor de correo) y modo `testing` con `max_age` de un día.
- TXT de la política con un `id` que cambia en cada versión.
- **TLS-RPT**: los servidores remotos mandan informes diarios de los fallos de TLS.

El host entró en la excepción de la regla geográfica del WAF: lo leen servidores de correo de
fuera de Europa. El paso a `enforce` queda programado tras unas semanas de informes limpios, con
el riesgo apuntado: si el proveedor cambia sus MX y la política no, se rechaza correo.

## CAA

- `issue "letsencrypt.org"`: la CA de cert-manager y de los equipos de casa.
- `iodef` a un correo propio para notificaciones de incidentes.
- Comprobado con `dig CAA` que Cloudflare añade solo las CA de su certificado del edge. Los 47
  certificados de cert-manager siguieron `Ready` y sin retos pendientes.

## Restos

Cada registro se comprobó antes de borrarlo:

- ¿Hay algún `Challenge` vivo de cert-manager? No.
- ¿Escribe external-dns en esta zona? No (su proveedor es el router).
- ¿Hay un hostname público que dependa de ese reto? No.

Se conservaron a propósito el CNAME de validación del certificado del edge, el registro de DDNS
de la VPN y todas las verificaciones de buscadores y correo. Copia completa de la zona antes del
primer borrado.

## Pendiente, a propósito

DMARC a `p=reject` y SPF a `-all` esperan cuatro semanas de informes limpios. Endurecer el correo
sin datos es la forma más rápida de perder correo legítimo.

## Lo que aprendí

- Un Worker es la forma más barata de servir un fichero bien conocido con TLS válido.
- Borrar DNS es fácil; saber qué depende de cada registro es el trabajo.
