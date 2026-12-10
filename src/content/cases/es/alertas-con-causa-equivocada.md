---
title: Alertas que acertaban en el qué y fallaban en el porqué
description: Una prueba de restauración que decía "0 bytes libres" con 2,2 TB libres, y un agente de logs que releía todo tras cada reinicio. Dos alertas correctas con un diagnóstico falso.
date: 2026-12-10
draft: false
kind: Observabilidad
order: 21
stack: [Grafana Alloy, Loki, Velero, Kubernetes CronJobs, Prometheus]
result: Las dos alertas dicen ahora la causa real; Alloy deja de descartar cientos de miles de líneas en cada rollout.
---

## Contexto

Las dos aparecieron alrededor de actualizaciones: la de RKE2 y la del chart de Alloy. Lo fácil
era culpar al upgrade. En ambos casos la alerta era correcta (algo fallaba), pero el mensaje
llevaba a la conclusión equivocada.

## Caso 1: "0 bytes libres"

**Síntoma.** La prueba semanal de restauración de Velero falló en crítico: el almacenamiento de
pruebas no tenía espacio. El NAS tenía **2,2 TB libres**.

**Causa.** La prueba lanza un pod sonda para medir el espacio. Con un worker saturado por el
upgrade, el pod no llegó a `Succeeded` en 180 s, y la función devolvía `0` cuando no obtenía
respuesta. "No lo sé" se convertía en "no hay espacio".

**Arreglo.** Sin resultado, devuelve vacío; se reintenta una vez; y si falla, el error dice que
la sonda no respondió, no que el disco está lleno.

## Caso 2: logs descartados en cada rollout

**Síntoma.** Tras actualizar Alloy saltó `AlloyDescartandoLogs`: unas **280.000 entradas
rechazadas** por Loki en tres nodos, con `400 entry too far behind`.

**Causa.** Alloy guardaba las posiciones de lectura de los ficheros de log en un `emptyDir`.
Cada pod nuevo (upgrade, rollout o drain) empezaba de cero y releía `/var/log/pods` entero. Loki
rechaza lo que tiene más de una hora, así que no había duplicados, pero sí una tormenta de
errores y la alerta en cada mantenimiento. Llevaba así desde siempre; el upgrade solo lo hizo
visible.

**Arreglo.** Las posiciones van a un `hostPath` del nodo, que sobrevive al pod.

## Lo que aprendí

- **Un valor por defecto en un camino de error es una mentira.** Devolver 0 cuando no hay dato
  convierte un timeout en un diagnóstico falso.
- La correlación temporal con un upgrade no es causalidad. En los dos casos el upgrade solo creó
  las condiciones para que un fallo antiguo se viera.
- Arreglar el mensaje de la alerta es tan importante como arreglar la causa: el próximo
  diagnóstico empieza por ahí.
