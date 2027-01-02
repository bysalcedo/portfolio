---
title: "Atlas: los viajes de mi biblioteca de Immich en un globo 3D"
description: "Quería ver mis fotos por viajes sin tener que ordenarlas a mano. Lo difícil no fue dibujar el globo, sino averiguar dónde empieza un viaje cuando casi la mitad de las fotos no dice dónde se hizo."
seoDescription: "Quería ver mis fotos de Immich por viajes sin ordenarlas a mano. Así creé Atlas, un globo 3D que averigua dónde empieza cada viaje."
date: 2027-01-02
draft: false
format: articulo
stack: [Immich, TypeScript, Node.js, three.js, D3, Docker]
---

Tengo las fotos en Immich, en un servidor de casa, y para buscar una foto concreta va muy bien. Lo que
echaba de menos era poder ver los viajes: abrir uno, seguir la ruta y repasar las fotos de cada día sin
haber creado antes un álbum para cada escapada.

Así que he hecho Atlas, una web que lee la biblioteca, averigua sola qué fotos son de un viaje y los coloca
todos en un globo 3D. Al abrir uno sale el mapa con las paradas y las fotos ordenadas por días, y también
se puede reproducir a pantalla completa. Acabo de publicar el código en
[GitHub](https://github.com/bysalcedo/atlas).

![Atlas con un viaje a Japón seleccionado: a la izquierda, el título, las fechas y los botones; a la derecha, el globo con el arco que va desde casa; abajo, las tarjetas de todos los viajes](../img/es/atlas-viajes-immich-globo.png)

Las capturas de este artículo son de la demo, con viajes inventados y paisajes dibujados, porque no me
apetecía enseñar mis fotos para explicar el proyecto.

## Primero hay que saber dónde está tu casa

Para saber si alguien está de viaje hace falta saber de dónde ha salido. Se puede preguntar, pero preferí
que la aplicación lo dedujera: divide el mapa en zonas de unos 10 km y, para cada año, se queda con la que
tiene fotos en más días distintos.

Lo de contar días en lugar de fotos tiene su motivo. En una boda puedes hacer cientos de fotos en una
tarde, pero eso no la convierte en tu casa. Y hacerlo año por año permite que una mudanza no estropee el
resultado.

Con eso no bastaba, porque la casa de la familia aparecía como un viaje nuevo en cada visita. Ahora, cuando
vuelves a un sitio seis veces o más, Atlas entiende que es un lugar habitual y deja de contarlo. Lo que
queda a más de 60 km de todo lo anterior, y seguido en el tiempo, es un viaje.

## Casi la mitad de las fotos no tenía ubicación

La primera versión solo miraba el GPS, y parecía funcionar hasta que me fijé en lo que faltaba. De las
13.592 fotos y vídeos que Atlas tiene en cuenta en mi biblioteca, 6.332 no llevan coordenadas, sobre todo
porque la cámara no tiene GPS. En uno de los viajes se quedaban fuera 2.250 fotos y el primer día entero.

La solución fue aprovechar la hora. Si la cámara hizo una foto a las cinco y el móvil hizo otra a las cinco
y diez, lo normal es que las dos sean del mismo sitio, así que cada foto sin ubicación se coloca junto a la
más cercana en el tiempo que sí la tiene.

El problema es que casi nadie cambia la hora de la cámara al viajar. Si cruzas el Atlántico, el móvil se
pone en hora solo y la cámara sigue con la de casa, de modo que el desayuno te puede salir a media tarde.
Por eso Atlas compara los instantes reales y después le da a la foto de la cámara el huso horario del móvil
que estaba al lado.

## Cuándo se acaba un viaje

Si hay una foto en casa, el viaje ha terminado. Lo complicado es qué hacer cuando pasan varios días sin
ninguna foto con ubicación, porque puede que hayas vuelto o puede que simplemente no hayas sacado el móvil.

Poner un límite fijo fallaba siempre por algún lado, y al final lo que mejor ha funcionado es mirar el
mapa. Entre dos ciudades de Japón nadie vuelve a dormir a España, así que ahí se aceptan hasta siete días
sin noticias. En cambio, si entre las dos fotos casi pasabas por delante de casa, con día y medio ya se
considera que son dos salidas distintas.

Estas reglas tienen pruebas automáticas, pero con ellas solo compruebo los casos que ya se me han
ocurrido. Cuando toco la detección comparo además la lista de viajes de antes y la de después con la
biblioteca real, que es donde aparecen los viajes de más.

![Un viaje abierto en Atlas: el mapa de la ruta de Tokio a Hiroshima y, al lado, las fotos del primer día](../img/es/atlas-viajes-immich-ruta.png)

## Lo que no sale del servidor

Una aplicación que sabe dónde vives y cuándo no estás merece algo de cuidado, y esto es lo que hace Atlas:

- El mapa va incluido en la aplicación. Si usara uno de los habituales, cada vez que abres un viaje ese
  servicio sabría qué zona estás mirando.
- La clave de Immich se queda en el servidor y solo necesita permiso para leer.
- Solo se pueden pedir las fotos que salen en algún viaje, no el resto de la biblioteca.

Lo que no tiene es usuarios ni contraseña. En mi caso está detrás de Authentik, y quien lo instale tiene
que ponerle delante algo parecido: si se deja abierto, cualquiera que llegue verá las fotos.

## Cómo está hecho

El servidor es Node sin ninguna dependencia y no guarda nada en disco: lee la biblioteca al arrancar y la
repasa cada seis horas. El globo está hecho con three.js y los mapas de cada ruta con D3. Todo va en un
contenedor pequeño que no necesita base de datos.

La mayor parte del código la ha escrito una IA. Con la parte visual se avanza muy deprisa así; donde más
vueltas hubo que dar fue en la detección, porque para saber si un viaje está bien cortado hay que haber
estado en él.

## Si quieres probarlo

La demo funciona sin Immich, con Node 24 o posterior:

```bash
git clone https://github.com/bysalcedo/atlas.git && cd atlas
npm ci && npm run demo
```

Para usarlo con tu biblioteca hay un ejemplo de Docker Compose en el
[README](https://github.com/bysalcedo/atlas/blob/main/docs/README.es.md). Está en español y en inglés, con
licencia AGPL-3.0, y de momento la imagen solo sirve para amd64.

Hasta ahora solo lo he probado con mis fotos, así que seguro que con otras falla en cosas que no he visto.
Si lo instalas y te parte un viaje en dos o te inventa uno, cuéntamelo en un
[issue](https://github.com/bysalcedo/atlas/issues), sin coordenadas ni fotos reales. Si te apetece
colaborar, he dejado abiertas un par de tareas pequeñas, como la imagen para ARM.
