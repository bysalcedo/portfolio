---
title: El túnel del que depende todo el acceso remoto
description: Con Zero Trust, todo el acceso desde fuera pasa por cloudflared. Tres réplicas, una liveness que no se suicida en un corte de WAN, sin límite de CPU y su configuración en Terraform.
date: 2026-12-09
draft: false
kind: Plataforma
order: 20
stack: [Cloudflare Tunnel, Kubernetes, PodDisruptionBudget, Prometheus, Terraform]
result: El túnel sobrevive a un drain, a un corte de WAN y a una descarga grande; su configuración remota, versionada.
---

## Contexto

Tras cerrar casa a internet, **todo** el acceso remoto (WARP, login del IdP, la tarjeta en vivo
de esta web) pasa por los pods de `cloudflared`. Se convirtió en el componente más crítico del
cluster, con una configuración pensada para cuando no lo era.

## Lo que encontré

**La liveness probe tumbaba el túnel en cada corte de WAN.** Apuntaba a `/ready`, que da error
mientras no hay conexión con el edge. Un corte de internet de más de 30 segundos reiniciaba
**todos** los pods a la vez, y el backoff de Kubernetes retrasaba la reconexión cuando la WAN ya
había vuelto. La probe convertía un problema externo en uno interno y más largo.

**Un límite de CPU que limitaba el caudal.** Con 500m, una descarga por WARP se quedaba en unos
200 Mbps con una fibra de 1 Gbps.

**Réplicas sin garantías.** Nada impedía que un drain se llevara varias a la vez o que el
scheduler las juntara en un nodo.

## Cambios

- **Liveness a `/healthcheck`**, que solo mira si el proceso está vivo. `/ready` se queda como
  readiness, que es lo suyo.
- **Tres réplicas, una por worker**, con `PodDisruptionBudget` `minAvailable: 2` y
  `priorityClass` de sistema.
- **Sin límite de CPU**, con request. En un componente de red, el límite es un techo de caudal.
- **Alerta de conexiones degradadas**: 12 nominales (cuatro por réplica); menos durante un rato
  es un aviso antes de que sea una caída.
- **La configuración remota del túnel importada en Terraform.** El primer plan solo importó la
  versión existente, sin cambios. A partir de ahí, un cambio en el panel sale como drift.

## Lo que aprendí

- Una liveness probe que depende de algo externo es una forma elegante de multiplicar caídas.
  Liveness pregunta "¿estoy vivo?", no "¿está el mundo bien?".
- Cuando un componente cambia de importancia, su configuración tiene que revisarse aunque nadie
  la haya tocado.
