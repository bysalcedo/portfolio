---
title: "El 503 de Ansible Galaxy que resultó ser una brecha"
description: "Rodeé una caída de Galaxy en unas horas y seguí con mi día. Un día después se confirmó un incidente de seguridad, y mi homelab había descargado de allí en plena ventana."
date: 2027-01-02
draft: true
format: postmortem
stack: [Ansible, Renovate, GitHub Actions, Kubernetes, cadena de suministro]
---

El 27 de diciembre arreglé un error 503 de Ansible Galaxy cambiando de dónde descargo las colecciones.
Lo traté como lo que parecía: una caída. Al día siguiente, la comunidad de Ansible confirmó un
incidente de seguridad.

El arreglo seguía siendo bueno. Lo que faltaba era la pregunta importante: **¿qué había descargado yo de
allí en las semanas anteriores?**

## Síntoma

El 26 de diciembre, Renovate, que propone las actualizaciones del homelab, abortó dos veces seguidas con
`external-host-error`. No falló solo la parte de Ansible: un 503 de `galaxy.ansible.com` tumbaba la
ejecución completa, y esa noche no salió ninguna propuesta.

A la mañana siguiente falló también la imagen que usan mis jobs de CI, que instalaba tres colecciones
desde Galaxy al construirse.

## Qué pasó en Galaxy

![Cronología en dos filas. Galaxy: intrusión el 7 de diciembre según Lava, 503 el 26, incidente confirmado el 28 y vuelta parcial el 30. Mi homelab: imágenes de CI el 13 y el 16, bastión el 23, Renovate falla el 26, arreglo el 27 y comprobación el 31](../img/es/ansible-galaxy-503.png)

**Lo confirmado por Ansible.** Galaxy quedó fuera de línea el 26 de diciembre. El 28, a las 14:20 UTC, la
dirección de la comunidad reconoció un incidente de seguridad, con credenciales rotadas y todas las
sesiones invalidadas. El 30 volvieron las descargas, sin subidas. Dicen haber comparado todos los
artefactos con copias en disco y checksums, sin indicios de manipulación [1]. A 31 de diciembre no han
publicado la causa.

**Lo que sostiene Lava Security**, la empresa que dice haber avisado a Red Hat [2]. El 7 de diciembre
alguien subió varias colecciones preparadas. Al importarlas, Galaxy ejecutaba `ansible-doc` para generar
la documentación, y `ansible-doc` evalúa código Python de la propia colección. Ese código corría junto a
credenciales de producción, y su salida acababa en un registro público. Lava cuenta 31 tokens de Galaxy y
62 de GitHub expuestos.

**Lo que comprobó StepSecurity.** Revisó 1.026 versiones publicadas entre el 7 y el 26 de diciembre y no
encontró cambios maliciosos. También avisa de que no es un visto bueno definitivo [3].

Resumido: robo de credenciales, según Lava; colecciones manipuladas, ninguna conocida. Pero durante 19
días no hubo ningún aviso, y yo seguí descargando.

## Cómo me afectó

Lo visible fueron dos ejecuciones de Renovate y un build. Lo que no vi salió al revisar los registros:

| Dónde | Qué descargó de Galaxy | Comprobación |
|---|---|---|
| Bastión de administración | Tres colecciones, el 23 de diciembre | Dos, idénticas a git; la tercera ya no existe |
| Imágenes de CI | Cuatro colecciones en cada una, entre el 11 y el 23 de diciembre | Idénticas a git |
| Portátil | Nada que siga instalado: su Ansible es de noviembre y viene de PyPI | No aplica |

La imagen de CI se construyó siete veces en esos días. Cuatro versiones se publicaron y dos llegaron a
usarse, hasta el 27. El job que carga las colecciones analiza el repositorio con permiso de solo lectura.
El bastión me preocupaba más: es la máquina desde la que administro el resto, y tres horas después de
instalar las colecciones ya había ejecutado código de una de ellas.

## La comprobación

Volver a descargar de Galaxy no sirve: enseña lo que sirve hoy, no lo que recibí entonces. Comparé las
copias que conservaba con el tag de cada versión en GitHub, sin ejecutar nada.

**En CI**, las cuatro imágenes publicadas seguían en el registro de contenedores. Los 4.266 ficheros de
colecciones que lleva cada una coinciden con git.

**En el bastión**, dos de tres:

- `ansible.posix` 2.2.2: 205 de 205 ficheros idénticos.
- `community.library_inventory_filtering_v1` 1.1.5: 65 de 65.
- `community.general` 13.4.0: **no lo puedo demostrar**. El 27 la sustituí por la 14.1.0, que sí coincide
  con su tag, y la copia anterior desapareció. Queda una prueba indirecta: la CI había descargado esa
  misma versión 18 minutos antes, y su copia está intacta.

Fuera de la comparación quedan los manifiestos y metadatos que añade Galaxy y la caché de Python, que se
creó en mi máquina.

No he encontrado nada sospechoso. No es lo mismo que haberlo descartado todo.

## Arreglo

Primero, la disponibilidad. Renovate consulta ahora las versiones en los tags de GitHub, y la imagen de
CI instala desde ahí. Los dos cambios se fusionaron la mañana del 27, unas 33 horas antes del aviso
oficial, así que retiraron por casualidad la imagen que luego tuve que comprobar.

Eso cambia de proveedor, pero no resuelve el problema de fondo. Yo tenía las versiones fijadas:

```text
community.general:==13.4.0
```

Parece una garantía y no lo es. **Fija el número, no el contenido.** Un mantenedor de `community.general`
explicó en el foro que, al menos desde mayo, Galaxy permite volver a subir una versión ya publicada y
reemplazarla [4]. Un tag de git también se puede mover. Lo que identifica el contenido es el commit:

```yaml
collections:
  - name: https://github.com/ansible-collections/ansible.posix
    type: git
    version: e98d9a0756458be1ac710988498000973889075c  # 2.2.2
```

Es lo que ya hago con las imágenes de contenedor, fijadas por digest. Con Ansible no lo había hecho. El
bastión todavía instala por número de versión, y es lo siguiente que cambia.

## Si usas Galaxy

- Busca qué instalaste entre el 7 y el 26 de diciembre: registros de CI, imágenes y máquinas de
  administración.
- Compara esas copias con el repositorio de cada colección **antes** de actualizarlas.
- Si alguna vez entraste en Galaxy con GitHub, revisa las aplicaciones autorizadas en tu cuenta.
- Si publicas colecciones, tu token anterior ya no vale: hay que generar otro.

## Lecciones

- **Una caída de un proveedor de código también es una pregunta de seguridad.** Rodearla está bien.
  Después toca mirar qué se descargó de allí y cuándo.
- **Actualizar borra pruebas.** En el bastión, al subir de versión, perdí la copia que me habría dado la
  respuesta. En CI la conservaba, porque cada imagen queda guardada con su digest.
- **La misma dependencia no pesa igual en todas partes.** En un job de solo lectura es una molestia; en
  la máquina que administra las demás, no.
- **Un registro no debería tumbar todo lo demás.** Renovate dejó de revisar decenas de aplicaciones por
  dos colecciones de Ansible.

## Fuentes

1. Comunidad de Ansible, [Galaxy.ansible.com is in limited functionality mode](https://forum.ansible.com/t/galaxy-ansible-com-is-in-limited-functionality-mode/47041), avisos del 28 y el 30 de diciembre.
2. Lava Security, [Ansible Galaxy Registry Breach: Full Technical Details](https://lava.security/blog/ansible-galaxy-zero-day-breach), 29 de diciembre.
3. StepSecurity, [Ansible Galaxy Compromise: What We Verified](https://www.stepsecurity.io/blog/ansible-galaxy-compromise-what-we-verified-how-to-check-exposure), 28 de diciembre.
4. Felix Fontein, [mensaje en el mismo hilo](https://forum.ansible.com/t/galaxy-ansible-com-is-in-limited-functionality-mode/47041/43), 28 de diciembre.
