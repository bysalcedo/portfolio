---
title: Actualizar los hipervisores en una ventana en frío
description: Tres hosts Proxmox y seis nodos Kubernetes actualizados en un solo corte planificado, con playbook propio, orden de apagado por quórum y un arranque que tardó más de lo previsto.
date: 2026-12-02
draft: false
kind: Operaciones
order: 18
stack: [Proxmox VE, Ansible, RKE2, etcd, ZFS, UniFi, Loki]
result: Tres hosts y seis nodos con kernel nuevo en 25 minutos de corte; el playbook de parcheo, estrenado sin incidencias en 2 min 19 s.
---

## Contexto

El cluster corre en VMs sobre tres hosts Proxmox. Parchear un host en caliente obliga a migrar o
parar sus VMs, y los seis nodos Kubernetes también tenían un kernel nuevo pendiente. En lugar de
nueve reinicios escalonados, una **ventana en frío**: todo abajo, todo parcheado, todo arriba.

## Preparación

- Snapshot de etcd y comprobación de que ningún backup de Velero estaba en curso.
- **Fase 0.5**: el DNS de casa vive en el cluster. Antes de apagar, se relaja la redirección DNS
  del router y el portátil de operación recibe un resolver externo. Se verifica con un GET, no se
  da por hecho.
- Línea base de los hosts (grupos IOMMU, GPU para passthrough, iSCSI) para comparar después.

## Ejecución

| Paso | Resultado |
|---|---|
| Apagado | cordon de workers, el líder de etcd el último |
| Parcheo | playbook nuevo: `--check` y aplicación en 2 min 19 s, unos 70 paquetes por host |
| Arranque | SSH a los 60 s; 6/6 nodos `Ready` en 3 minutos |
| Hosts | watchdog en los tres, journal llegando a Loki, GPU en su grupo |

## Lo que no salió como estaba previsto

**El arranque tardó 13 minutos en asentarse.** Con la caché ARC de ZFS vacía y unos 100
contenedores creándose a la vez, containerd devolvía `context deadline exceeded` en bucle. La
presión de I/O de los tres workers estaba al 70-85 %, y el NVMe de un host iba a 140 IOPS con
escrituras de 70 ms. Descarté temperatura, scrub y trim. Se recuperó solo; borrar pods no lo
acelera.

**Dos efectos en cadena:**

- Los outposts LDAP del IdP arrancaron antes que el servidor, agotaron reintentos y se quedaron
  sin configuración: `rollout restart`.
- El DNS del router se revirtió antes de que el resolver primario respondiera: 4 minutos de DNS
  lento.

## Lo que cambió

- Regla nueva en el runbook: **no revertir el DNS hasta que el primario resuelva**.
- El NVMe (61 % de vida usada) queda señalado como el cuello de botella de los arranques en frío.
- Corte real de 25 minutos, bastante más que en la ventana anterior, con la causa identificada.

## Lo que aprendí

- Una ventana en frío es más corta y más predecible que nueve reinicios en caliente, si el orden
  de apagado y arranque respeta el quórum y el DNS.
- Un playbook con `--check` convierte la parte más arriesgada en la más aburrida.
