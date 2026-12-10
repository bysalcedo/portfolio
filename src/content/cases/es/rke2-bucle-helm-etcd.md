---
title: El bucle que triplicó etcd en 22 horas
description: Un parche menor de RKE2 dejó dos Jobs relanzándose cada 4 segundos. Lo destapó una alerta de fragmentación, no una de errores. Arreglo, alerta nueva e issue upstream.
date: 2026-12-07
draft: false
kind: Incidente
order: 19
stack: [RKE2, Helm 4, etcd, Prometheus, Ansible]
result: Base de datos de etcd de 318 MB a 64 MB; alerta nueva que detecta un bucle así en 30 minutos en lugar de 22 horas.
---

## Contexto

Actualización de parche de RKE2, de v1.37.2 a v1.37.3, un nodo cada vez con el playbook. Todo en
verde: seis nodos `Ready`, etcd sano, aplicaciones sincronizadas. Se dio por cerrada.

## La señal

22 horas después saltó `etcdDatabaseHighFragmentationRatio`. Ninguna alerta de errores, ningún
pod caído. Investigando por qué etcd estaba fragmentado:

- La base de datos había pasado de **114 a 318 MB** (de 48 a 150 MB en uso).
- `kube-system` acumulaba **16.000 eventos**.
- Dos charts de sistema llevaban **unas 18.800 revisiones fallidas cada uno**.

## Causa

Las `HelmChart` con `takeOwnership: true` se generaban con `SERVER_SIDE=false` y
`FORCE_CONFLICTS=true`. Helm 4 rechaza esa combinación, y la política `failurePolicy: retry`
relanzaba el Job **cada 4 segundos**. El fallo era real pero inofensivo para el servicio: lo que
hacía daño era el bucle.

## Arreglo

1. `HelmChartConfig` con `forceConflicts: false` para los dos charts, desplegado por el rol de
   Ansible en los tres nodos del plano de control.
2. Comprobar que las releases se reinstalaban sin tocar los CRD ni los recursos que gestionan.
3. Defrag manual de etcd cuando el uso bajó de 70 MB: 64 MB por miembro.
4. Reporte en los repos de RKE2 y del helm-controller.

## Que no vuelva a pasar sin verlo

El fallo de fondo no era el bug, sino tardar 22 horas en verlo. Alerta nueva,
`APIServerJobsEnBucle`: más de **300 creaciones de Jobs por hora durante 30 minutos**. La línea
base normal del cluster es de 52 por hora como máximo; el bucle hacía unas 1.800.

## Lo que aprendí

- "Todo en verde" después de un upgrade mira el estado, no la tasa de cambio. Un controlador en
  bucle mantiene el estado estable mientras llena etcd.
- Una alerta indirecta (fragmentación) salvó el día. La alerta directa (tasa de creación) es la
  que tenía que existir, y la línea base para calibrarla salió de Prometheus, no de la intuición.
