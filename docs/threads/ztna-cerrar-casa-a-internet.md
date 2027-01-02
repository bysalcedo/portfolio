# Hilo: Zero Trust en casa: cerré mi homelab a internet
Fuente: https://bysalcedo.com/blog/ztna-cerrar-casa-a-internet/
Estado: borrador, pendiente de revisión de Daniel

## 1/6
Durante meses publiqué fotos, nube, domótica y ofimática detrás de SSO. Parecía seguro, hasta que me pregunté qué tenía que fallar para que un desconocido llegara a mis datos. La respuesta: una sola cosa.

## 2/6
El SSO protege el login. No protege la superficie que hay antes del login. Esa superficie era de decenas de servicios, expuestos a internet las 24 horas.

## 3/6
Zero Trust invierte el orden: nadie ve el servicio hasta que demuestra quién es y desde qué dispositivo. Si falla identidad, dispositivo o política, el nombre ni siquiera resuelve.

## 4/6
Desde el 4 de diciembre, de casa solo salen a internet el IdP y un endpoint de solo lectura de esta web. El resto pasó a privado. Coste: 0 euros, con el plan gratuito de Cloudflare One.

## 5/6
ZTNA es una decisión de alcance, no de herramienta. Lo técnico fue un día. Lo difícil fue decidir qué se rompía: enlaces de compartir, el móvil de otra persona de casa y la app de domótica.

## 6/6
Lo cuento entero aquí: https://bysalcedo.com/blog/ztna-cerrar-casa-a-internet/
¿Publicas servicios de casa con SSO delante, o ya los has cerrado?

## Posts sueltos

### Post A
Pasé de decenas de servicios de casa públicos, con SSO delante, a dos: el IdP y un endpoint de solo lectura. Un escáner ahora ve eso, no todos los login.

Imagen: src/content/blog/img/es/ztna-cerrar-casa-a-internet.png

### Post B
El SSO protege el login, no lo que hay delante. Publicar con SSO es mejor que publicar sin él, pero sigue siendo publicar. Un servicio nuevo nace privado.

Imagen: Open Graph del artículo, o el mismo diagrama de src/content/blog/img/es/ztna-cerrar-casa-a-internet.png
