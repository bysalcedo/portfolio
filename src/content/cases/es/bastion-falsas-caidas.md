---
title: Dos caídas que no eran caídas
description: Transferencias colgadas con el ping en verde, y hosts que dejaban de responder por SSH justo después de un upgrade. Ni la red ni los hosts estaban rotos.
date: 2026-12-10
draft: false
kind: Redes
order: 17
stack: [WireGuard, UniFi IPS, OpenSSH, Terraform, Oracle Cloud]
result: MTU fijado y conexiones SSH agrupadas. Dos diagnósticos documentados para que la próxima vez se resuelvan en minutos.
---

## Contexto

Recién montado un bastión en Oracle Cloud, conectado a casa por WireGuard, aparecieron dos fallos
que parecían averías de red o de host. Ninguno lo era.

## Caso 1: el ping funciona, lo demás se cuelga

**Síntoma.** El check de salud en verde, `ping` respondiendo, SSH entrando. Pero un `git pull`
grande, un `kubectl` con mucha salida o una copia de ficheros se quedaban colgados sin error.

**Diagnóstico.** `ping -s 3000` no pasaba. La interfaz WireGuard tenía **MTU 8920**: `wg-quick`
lo deriva de la NIC de la nube, que usa jumbo frames de 9000. Por internet, todo paquete de más
de unos 1420 bytes se perdía, y sin ICMP de vuelta el path MTU discovery no podía corregirlo.

**Arreglo.** MTU 1420 fijo en la configuración. Probado antes en caliente con
`ip link set mtu`: pings de 1500 a 8000 bytes pasan.

## Caso 2: el host "se cae" después del upgrade

**Síntoma.** Tras actualizar los hipervisores desde el bastión, dos de ellos dejaron de responder
por SSH. Justo después de un upgrade, la conclusión obvia era que algo había ido mal.

**Diagnóstico.** El ping y la interfaz web de esos hosts seguían vivos; solo el puerto 22 daba
timeout. Los eventos del IPS del router mostraban `THREAT_BLOCKED` desde la IP del bastión: unas
10 conexiones SSH en 5 minutos parecen un ataque de fuerza bruta. Terraform, que guarda el estado
por SSH, abría otras 8 por operación y lo disparaba igual.

**Arreglo.**

- Una sola sesión SSH por host, con el trabajo enviado como script.
- Multiplexado (`ControlMaster`) delante de Terraform.
- Plan para sacar el estado de Terraform a un backend S3 y eliminar el problema de raíz.

## Lo que aprendí

- "El ping va" no prueba nada sobre paquetes grandes. `ping -s` con un tamaño mayor que el MTU
  esperado es la primera prueba ante transferencias colgadas.
- Si un puerto concreto muere y el resto del host sigue vivo, mirar primero lo que está en
  medio: firewall, IPS, rate limits. Las dos cosas quedaron como gotchas en el runbook.
