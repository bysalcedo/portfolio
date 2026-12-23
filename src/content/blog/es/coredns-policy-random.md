---
title: DNS interno que fallaba dos de cada tres veces
description: Un forward de CoreDNS con política aleatoria entre un resolver local y dos públicos. El síntoma apareció en la edición de documentos, lejos de la causa.
date: 2026-09-15
updated: 2026-12-23
draft: false
stack: [CoreDNS, Kubernetes, external-dns, Nextcloud, Collabora, Ansible]
---

## Síntoma

La edición de documentos en el navegador fallaba de forma intermitente con un error de
autorización del host WOPI. A veces abría, a veces no, sin cambios entre intentos.

## Causa

CoreDNS reenviaba todas las consultas externas a tres resolvers con `policy random`: el router de
casa y dos resolvers públicos. **Solo el router tiene los registros internos** que publica
external-dns. Cuando la consulta caía en un resolver público, el nombre del servidor de ficheros
no se resolvía, porque solo existía en la zona interna. Collabora (el servidor de documentos) no
podía llamar a Nextcloud (el de ficheros) y dejaba `Failed to lookup host` en sus logs, mientras
el navegador mostraba un error de autorización. Los nombres publicados también hacia fuera tenían
una versión más discreta del problema: se resolvían a la IP pública.

Con tres upstreams y uno solo correcto, aproximadamente dos de cada tres consultas a los upstreams
recibían la respuesta equivocada. Además, CoreDNS guarda las respuestas en caché, aquí hasta 60
segundos, así que los fallos iban a rachas y parecían todavía más aleatorios.

![CoreDNS con policy random entre tres resolvers: solo el router de casa tiene los registros internos; los dos públicos dan una IP pública o NXDOMAIN](../img/es/coredns-policy-random.png)

## Arreglo

Un bloque propio para la zona interna, con orden secuencial:

```text
mi-dominio.:53 {
    forward . <resolver-local> <resolver-publico> {
        policy sequential
    }
}
```

El resolver público queda solo de respaldo para cuando el router no responde. Tiene un coste:
durante ese rato, los nombres que solo existen dentro vuelven a fallar. Un NXDOMAIN del router no
activa el respaldo, porque es una respuesta válida.

El cambio va en la plantilla de Ansible que genera la configuración de CoreDNS de RKE2, no a mano
en el ConfigMap: un reinstall lo habría borrado. Verificado con 12 de 12 resoluciones DNS
correctas desde los pods afectados.

Collabora lleva además una entrada `hostAliases` que fija el nombre de Nextcloud a la IP interna
del ingress. Fue el primer arreglo, antes del cambio en CoreDNS, y se queda: cubre ese mismo rato
en que el router no responde.

## El efecto secundario

Al resolver los nombres públicos a la IP interna, la protección **SSRF** de Nextcloud empezó a
rechazar su propio login OIDC: el proveedor de identidad ahora estaba en una IP privada y
Nextcloud lo trató como un intento de acceso a la red local. Hubo que permitirlo explícitamente
con `allow_local_remote_servers`, que relaja esa protección en toda la instancia, no solo para el
proveedor de identidad.

## Lecciones

- `policy random` entre upstreams que **no** son equivalentes es un fallo intermitente
  garantizado. Los upstreams de un mismo `forward` deberían dar la misma respuesta; si no pueden,
  hay que hacer explícito el orden.
- Después de tocar la resolución de nombres, probar el login de cada aplicación con SSO: las
  protecciones SSRF reaccionan a la IP, no al nombre.
