---
title: Mover la web al edge sin un solo error
description: De un contenedor en una VM a Cloudflare Workers Static Assets en un día y cuatro fases, con un bucle de curl mirando el corte. Cero errores.
date: 2026-12-09
draft: false
kind: Plataforma
order: 10
stack: [Cloudflare Workers, Static Assets, Astro, GitHub Actions, Wrangler]
result: Cero errores en el cambio del dominio, despliegue atómico desde CI y rollback con un comando. Desaparece el 530 de cada despliegue.
---

## Contexto

Esta web la servía un nginx en una VM gratuita de Oracle Cloud, por un Cloudflare Tunnel.
Tres problemas:

- Cada despliegue recreaba el contenedor y daba **unos segundos de 530**.
- Publicar exigía dos pasos en dos repos: subir el tag de la imagen y desplegar con Ansible.
- Para servir ficheros estáticos dependía de una VM, Docker y un túnel.

## Diseño

- **Workers Static Assets**, no Pages: permite un Worker propio en una sola ruta.
- **Un Worker mínimo** responde solo `/served-by.json` con el colo del edge que sirve la página.
  El pie de la web sigue diciendo quién la sirve. Todo lo demás son assets, gratis y sin contar
  en la cuota diaria.
- `workers_dev: false` y sin preview URLs: que no exista otra URL pública del sitio.
- Despliegue desde la CI al mergear, con el `dist/` ya saneado como artifact y acciones fijadas
  por SHA.
- Token de Cloudflare con permisos mínimos (scripts y rutas de Workers), guardado en el gestor
  de secretos y pasado a GitHub sin salir por pantalla.

## Las cuatro fases

1. Rama y PR con el Worker, las cabeceras de seguridad y la CI.
2. Despliegue en un hostname de prueba y verificación por el edge: rutas, 404, cabeceras,
   sitemap, verificación de buscadores.
3. **Corte del apex** con un bucle de `curl` cada 2 segundos. En lugar de esperar los ~3 minutos
   de la CI, borré el CNAME y asocié el dominio al Worker **por API en el mismo segundo**. Después
   se mergeó la ruta en git y el despliegue lo dejó igual.
4. Limpieza: el contenedor sale de la VM, que queda solo para la monitorización externa.

## Sorpresas

- `upload-artifact` **excluye ficheros ocultos** por defecto: sin `include-hidden-files` se perdía
  `.well-known/`.
- En `_headers`, una cabecera que casa con dos reglas se **concatena con coma**: había que quitar
  el `Cache-Control` genérico antes de poner el específico.
- El `www` no pudo ser una regla de redirección (el token no tenía ese permiso): es un segundo
  Worker de cuatro líneas que devuelve 301 con ruta y query.

## Resultado

- Cero errores en el corte del apex y en el de `www`.
- Assets servidos desde el edge (`cf-cache-status: HIT`), despliegue atómico, rollback con
  `wrangler rollback`.
- Una mejora pendiente de la auditoría (caché con serve-stale para tapar el 530) se cerró sin
  hacerla: el problema ya no existe.

## Lo que aprendí

- La mejor corrección de un síntoma a veces es quitar la arquitectura que lo produce.
- Un corte de DNS sin errores se planifica: verificación previa en otro nombre, el paso crítico
  por API y un bucle mirando.
