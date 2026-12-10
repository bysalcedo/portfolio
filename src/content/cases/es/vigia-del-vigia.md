---
title: Quién vigila al vigía
description: Un Worker con Cron Trigger que vigila el monitor externo, y siete avisos de Cloudflare por correo que no dependen de nada que esté en casa.
date: 2026-12-10
draft: false
kind: Observabilidad
order: 11
stack: [Cloudflare Workers, Cron Triggers, Workers KV, Cloudflare Notifications, Gatus]
result: Ninguna pieza de la monitorización depende de lo que monitoriza. Siete avisos nuevos del plan Free activos.
---

## Contexto

La monitorización de casa avisa por Telegram a través de n8n, que vive en el cluster. Para el
caso "se cae todo" hay un Gatus fuera, en Oracle Cloud, que sondea los servicios públicos y
recibe el latido de Alertmanager. Quedaban dos huecos:

1. **Si se cae la VM de Gatus, nadie se entera.**
2. **Cloudflare no avisaba de nada** salvo del presupuesto: ni de un túnel caído, ni de un ataque
   L7, ni de un token de servicio a punto de caducar.

## El vigía del vigía

Un Worker con **Cron Trigger cada 5 minutos**:

- Consulta la API de estado de Gatus con un service token de Cloudflare Access.
- Tras **dos fallos seguidos** (unos 10 minutos) avisa al canal de guardia, y otra vez al
  recuperarse. Un fallo suelto no despierta a nadie.
- Guarda el estado en Workers KV y **solo escribe al cambiar**, para no gastar cuota.

Sorpresa en el despliegue: el Worker recibía 403. Un cron de Workers se ejecuta desde cualquier
colo del mundo y la regla geográfica del WAF lo bloqueaba. La excepción se hizo por el client id
del service token, no por IP ni país.

## Avisos de Cloudflare

Siete políticas, todas admitidas por el plan gratuito:

- Salud de todos los túneles.
- Token de servicio a punto de caducar o filtrado.
- Eventos de certificados Universal SSL.
- Incidentes de Cloudflare filtrados a los productos que uso: Tunnel, WARP, Access, Gateway y
  Workers.
- Security Insights.
- Ataques DDoS L7.

**Por correo, no por webhook a n8n**: n8n cae con el cluster, que es justo cuando más importa el
aviso. La API no tiene modo de prueba de envío; se verificó leyendo las políticas creadas.

## Resultado

Tres caminos de aviso independientes: el del cluster, el de Gatus fuera y el de Cloudflare. Cada
uno vigila al anterior y ninguno comparte dependencias con lo que vigila.

## Lo que aprendí

- La pregunta útil es "qué tiene que fallar para que no me entere". Si la respuesta es una sola
  cosa, falta un vigía.
- Las cuotas de un plan gratuito cambian el diseño: escribir en KV solo en las transiciones.
