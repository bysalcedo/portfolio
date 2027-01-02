---
title: "Ansible Galaxy no se cayó: lo desconectaron por un incidente de seguridad"
description: "Cambié las descargas de sitio para salir del paso y me olvidé del tema. Al día siguiente se supo lo que había detrás, y me tocó averiguar qué me había bajado yo de Galaxy en diciembre."
seoDescription: "Cambié de dónde descargaba Ansible para salir del paso. Al día siguiente supe que Galaxy se había desconectado por un incidente de seguridad."
date: 2026-12-31
draft: false
format: postmortem
stack: [Ansible, Renovate, GitHub Actions, Kubernetes, cadena de suministro]
---

El 27 de diciembre me encontré con que Ansible Galaxy llevaba horas devolviendo errores 503. Como tenía
cosas paradas por su culpa, hice que las colecciones se bajaran de GitHub y me olvidé del asunto. Al día
siguiente, la comunidad de Ansible anunció que aquello no era una avería: habían desconectado Galaxy por
un incidente de seguridad.

Entonces caí en lo que no había mirado. Si alguien se había colado en Galaxy, ¿qué me había bajado yo de
allí durante esas semanas?

## Cómo me enteré

El primero en quejarse fue Renovate, la herramienta que me propone las actualizaciones de todo lo que
tengo en casa. La noche del 26 falló dos veces seguidas. Lo curioso es que solo consultaba en Galaxy dos
colecciones de Ansible, pero cuando un servidor le responde con un 503 lo deja todo a medias. Así que esa
noche me quedé sin ninguna actualización, tuviera que ver con Ansible o no.

A la mañana siguiente tampoco pude generar la imagen de contenedor con la que paso las pruebas
automáticas del repositorio, porque también instalaba colecciones desde Galaxy.

## Qué ha pasado en Galaxy

![Cronología de diciembre. En Galaxy: ataque el día 7 según Lava, lo desconectan el 26, aviso oficial el 28 y vuelven las descargas el 30. En mi homelab: las imágenes de CI y el bastión se bajan colecciones entre el 13 y el 23, Renovate falla el 26, me paso a GitHub el 27 y lo comparo todo el 31](../img/es/ansible-galaxy-503.png)

Ansible ha contado lo justo. El 28 reconoció el incidente y explicó que había desconectado la web,
cambiado las credenciales y cerrado todas las sesiones. El 30 volvió a permitir las descargas, aunque no
las subidas, después de revisar todo lo que tenía almacenado, y asegura que no ha encontrado nada
manipulado [1]. Cuando escribo esto, todavía no ha explicado cómo entraron.

Los detalles vienen de Lava Security, la empresa que dice haber dado el aviso [2]. Según su análisis, el
7 de diciembre alguien subió varias colecciones preparadas para atacar al propio Galaxy. Cada vez que se
publica una colección, Galaxy genera su documentación con `ansible-doc`, y esa herramienta ejecuta parte
del código Python que trae la colección. El atacante lo aprovechó para leer las credenciales del servidor,
que acabaron escritas en un registro que podía ver cualquiera. Lava ha contado 31 tokens de Galaxy y 62 de
GitHub.

Queda la duda de si, además, tocó las colecciones de los demás. StepSecurity revisó 1.026 versiones
publicadas entre el 7 y el 26 de diciembre y no vio nada malicioso, aunque avisa de que con eso no se
puede descartar del todo [3].

## Qué me había bajado yo

Me puse a repasar registros y resultó que en esas fechas había tirado de Galaxy bastante más de lo que
recordaba:

| Dónde | Qué me bajé | Qué he podido comprobar |
|---|---|---|
| Imágenes de CI | Cuatro colecciones en cada una de las cuatro imágenes que publiqué entre el 11 y el 23 | Todo coincide con GitHub |
| Bastión | Tres colecciones, el 23 | Dos coinciden; de la tercera ya no tengo copia |
| Portátil | Nada que siga instalado: su Ansible es de noviembre y viene de PyPI | No hacía falta |

Las imágenes me preocupaban menos, porque el proceso que usa esas colecciones solo puede leer el
repositorio. El bastión es otra historia: es la máquina desde la que administro todo lo demás, y a las
tres horas de instalar las colecciones ya había ejecutado código de una de ellas.

## Cómo lo comprobé

Volver a bajarlas no servía de nada, porque Galaxy me daría lo que tiene ahora y no lo que me dio
entonces. Lo que hice fue coger las copias que conservaba y compararlas, fichero a fichero, con lo que hay
en GitHub para esa misma versión.

Con las imágenes fue fácil, porque las cuatro seguían guardadas. Cada una lleva 4.266 ficheros de
colecciones y no encontré ni una diferencia.

En el bastión, `ansible.posix` y `community.library_inventory_filtering_v1` también estaban intactas. El
problema fue `community.general`: el 27 la había actualizado de la 13.4.0 a la 14.1.0 y, al hacerlo, me
cargué la copia antigua. La nueva está bien, pero de la anterior ya no puedo asegurar nada. Me tranquiliza
que una de las imágenes se hubiera bajado esa misma versión 18 minutos antes y no tuviera nada raro.

Si quieres hacer lo mismo, ten en cuenta que Galaxy añade a cada colección un par de manifiestos que no
están en GitHub. Esos te van a salir siempre como diferencia.

## Qué he cambiado

Lo primero fue quitar Galaxy de los dos sitios que fallaban: Renovate mira ahora las versiones en GitHub y
la imagen instala las colecciones desde allí. Lo hice solo para quitarme el error de encima, pero de
rebote dejé de usar la imagen antigua un día antes de que se supiera nada.

Con eso arreglé la avería, pero quedaba lo más importante. Yo estaba tranquilo porque tenía las versiones
fijadas y daba por hecho que, si pedía la 13.4.0, siempre recibiría lo mismo. Pues no. Uno de los
mantenedores de `community.general` explicó en el foro que, desde mayo como mínimo, se puede volver a
subir a Galaxy una versión ya publicada y sustituir la que había [4]. En GitHub pasa algo parecido, porque
las etiquetas también se pueden mover.

Lo que no cambia es el commit, así que es mejor apuntar directamente a él:

```yaml
collections:
  - name: https://github.com/ansible-collections/ansible.posix
    type: git
    version: e98d9a0756458be1ac710988498000973889075c  # 2.2.2
```

Con las imágenes de contenedor llevo tiempo haciéndolo, porque las fijo por su digest. Con Ansible ni me
lo había planteado.

## Si tú también usas Galaxy

- Mira qué te bajaste entre el 7 y el 26 de diciembre, y no te quedes solo en tu equipo: repasa también
  las imágenes y los servidores desde los que lanzas Ansible.
- Compáralo con GitHub antes de actualizar nada, o te pasará como a mí.
- Si alguna vez entraste en Galaxy con tu cuenta de GitHub, revisa en los ajustes qué aplicaciones tienes
  autorizadas.
- Si publicas colecciones, tendrás que generar otro token, porque han anulado todos los que había.

## Con qué me quedo

La próxima vez que se caiga un sitio del que me bajo código, además de buscar una alternativa miraré qué
me he traído de allí últimamente. Se tarda poco, y esta vez no lo hice hasta cuatro días después.

También me ha quedado claro que al actualizar se pierde el rastro de lo que había. En las imágenes pude
comprobarlo todo porque guardo las antiguas; en el bastión, no.

Y no tiene mucho sentido que dos colecciones de Ansible me dejen sin las actualizaciones de todo lo demás.

## Fuentes

1. Comunidad de Ansible, [Galaxy.ansible.com is in limited functionality mode](https://forum.ansible.com/t/galaxy-ansible-com-is-in-limited-functionality-mode/47041), avisos del 28 y el 30 de diciembre.
2. Lava Security, [Ansible Galaxy Registry Breach: Full Technical Details](https://lava.security/blog/ansible-galaxy-zero-day-breach), 29 de diciembre.
3. StepSecurity, [Ansible Galaxy Compromise: What We Verified](https://www.stepsecurity.io/blog/ansible-galaxy-compromise-what-we-verified-how-to-check-exposure), 28 de diciembre.
4. Felix Fontein, [mensaje en el mismo hilo](https://forum.ansible.com/t/galaxy-ansible-com-is-in-limited-functionality-mode/47041/43), 28 de diciembre.
