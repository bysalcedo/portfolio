---
title: Un bastión en la nube sin secretos en disco
description: Un entorno de operación remoto en Oracle Cloud que sobrevive a la caída del cluster, con todos los secretos en memoria y un desbloqueo manual desde el móvil tras cada arranque.
date: 2026-12-09
draft: false
kind: Plataforma
order: 16
stack: [Oracle Cloud, Ansible, WireGuard, Proton Pass, systemd, Kubernetes RBAC, Gatus]
result: Acceso de operación al homelab independiente del cluster; con la VM apagada o robada su disco, no hay credenciales que sacar.
---

## Contexto

Opero el homelab también desde el móvil, con un entorno de trabajo remoto. Ese entorno vivía como
sidecar dentro del cluster, con dos problemas:

- **Se reiniciaba con cada cambio de su Deployment** (actualizaciones, merges) y se llevaba todas
  las sesiones abiertas.
- **Caía con el cluster**, que es justo cuando más falta hace.

Sacarlo fuera ya se había descartado antes: tokens y SSH de administración en una máquina de un
tercero. Lo reabrí con tres condiciones.

## Las tres condiciones

1. **Red por WireGuard directo al router**, no por Zero Trust: el acceso Zero Trust entra por el
   túnel que corre en el cluster. Rutas solo a la red de servidores; el resto sale por la nube.
2. **Disco sin secretos.** Todo lo sensible vive en un `tmpfs` y se carga desde el gestor de
   secretos tras cada arranque, con un desbloqueo que apruebo desde el móvil. El token del agente
   caduca a los tres meses y la monitorización avisa 30 días antes.
3. **Cuenta de nube con MFA** y una sola API key: quien la controle podría clonar el disco de
   arranque.

## Implementación

- Rol de Ansible con todas las herramientas en arm64 y **sha256 fijado**.
- La configuración del entorno sale del mismo generador que la del sidecar: una sola fuente para
  los dos clones.
- `ServiceAccount` propio en el cluster; dos reglas en el firewall del router, colocadas por
  delante de los default-deny (la API las crea al final).
- Nombres internos en `/etc/hosts`, no por DNS: el bastión funciona con el DNS de casa caído y la
  monitorización externa sigue resolviendo como desde fuera.
- Latido cada 5 minutos a Gatus; reinicio automático de la VM a una hora en que el aviso de
  "bloqueado" no despierte a nadie.

## Revocar en una emergencia

Cuatro pasos documentados: borrar el token del cluster, el peer de WireGuard y el agente del
gestor de secretos y, si hace falta, parar la VM.

## Lo que aprendí

- Revertir una decisión de seguridad está bien si se hace con condiciones explícitas, no por
  comodidad.
- Un secreto que solo existe en memoria convierte "me han robado el disco" en un no-incidente.
