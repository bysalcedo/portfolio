---
title: "Zero Trust en casa: cerré mi homelab a internet"
description: "De publicar servicios con SSO delante a no publicar casi nada: Cloudflare One, WARP, hostname routes y políticas por identidad y dispositivo, a coste cero."
date: 2026-12-10
draft: false
format: articulo
stack: [Cloudflare One, WARP, Gateway, Cloudflare Tunnel, Terraform, Authentik, Traefik, Kubernetes]
---

## La pregunta que lo cambió todo

Durante meses, mi homelab siguió el modelo que casi todo el mundo usa: un Cloudflare Tunnel sin
puertos abiertos en el router, un proxy inverso dentro del cluster y SSO (Authentik) delante de
cada aplicación. Fotos, nube, domótica y ofimática, accesibles desde cualquier navegador tras un
login.

Parecía seguro. Hasta que me hice una pregunta incómoda: **¿qué tiene que fallar para que un
desconocido llegue a mis datos?** La respuesta era *una sola cosa*: un fallo en la aplicación
anterior al login, un bypass del SSO o un error de configuración en el proxy. Todo eso, expuesto
a internet entero las 24 horas.

El SSO protege el login. No protege la superficie que hay antes del login. Y esa superficie era
de decenas de servicios.

## Qué es Zero Trust, sin marketing

Zero Trust Network Access (ZTNA) invierte el orden. En vez de "publico el servicio y pido login",
es "**nadie ve el servicio hasta que demuestra quién es y desde qué dispositivo**". Tres
condiciones, todas obligatorias y en este orden:

1. **Identidad**: el usuario se autentica contra el IdP.
2. **Dispositivo**: el equipo está inscrito y cumple una política (sistema operativo al día).
3. **Autorización**: una política dice a qué hosts concretos puede llegar ese usuario.

Si falla cualquiera, el servicio no existe para ese cliente: el nombre ni siquiera resuelve.
Un escáner de internet no encuentra nada, porque no hay nada que encontrar.

La diferencia con una VPN clásica también importa. Una VPN mete el dispositivo *en la red*: una
vez dentro, llega a todo. ZTNA da acceso *a aplicaciones concretas*, por hostname, y la
pertenencia a la red no da ningún privilegio.

![Un dispositivo inscrito pasa por identidad, dispositivo, autorización y Traefik con SSO para llegar a una aplicación; para cualquier otro, el nombre privado no resuelve](../img/es/ztna-cerrar-casa-a-internet.png)

## La arquitectura

Todo con el plan gratuito de Cloudflare One. Coste: 0 euros.

```text
móvil / portátil (cliente Cloudflare One, login con Authentik)
  -> DNS a Gateway: el hostname privado resuelve a una IP del rango de Cloudflare
  -> Gateway: política por identidad + puerto + estado del dispositivo
  -> túnel (hostname route privada) -> cloudflared dentro del cluster
  -> Traefik -> CrowdSec + SSO de Authentik -> aplicación
```

Las piezas clave:

- **Hostname routes privadas.** El túnel anuncia nombres, nunca rangos de IP. Un dispositivo
  inscrito llega a `fotos` o `nube`, no a "la red de casa".
- **Gateway como punto de decisión.** Cada sesión se evalúa con la identidad, el destino y la
  postura del dispositivo.
- **El SSO sigue detrás.** ZTNA no sustituye a Authentik: lo pone *detrás* de otra capa. Para
  llegar a una aplicación hace falta pasar las dos.
- **Un límite duro en Kubernetes.** La NetworkPolicy de `cloudflared` solo le deja hablar con
  Traefik. Una ruta o una política mal escrita en Cloudflare no da acceso a nada más de la LAN.

## Lo que decidí dejar público

Esta fue la parte importante, y la más difícil. ZTNA no es un producto que se instala: es una
**decisión de alcance**. Desde el 4 de diciembre, de casa solo salen a internet dos cosas:

- **El IdP**, porque autentica el propio acceso Zero Trust. Si fuera privado, nadie podría
  iniciar sesión para llegar a él. Es un huevo y una gallina, y se resuelve endureciéndolo (más
  abajo).
- **Un endpoint de solo lectura** que alimenta la tarjeta en vivo de esta web.

Todo lo demás pasó a privado en un solo cambio, con un script que guarda copia del estado previo
y se revierte con un argumento.

Lo que se rompió, y lo acepté por escrito:

- **Los enlaces públicos de compartir** de fotos y nube ya no abren desde fuera.
- **Otra persona de casa** necesita el cliente de Cloudflare One en su móvil, y su política solo
  le da acceso a las cinco aplicaciones que usa, filtradas por SNI.
- **La app de domótica del móvil** necesita el cliente conectado fuera de casa, o la ubicación
  deja de actualizarse.

Cada uno de esos costes es una funcionalidad que antes tenía cualquiera con el enlace. Esa es
exactamente la superficie que quería quitar.

## Identidad y dispositivo

**Identidad.** La inscripción usa Authentik como IdP, con OTP por correo como alternativa si
Authentik está caído (el correo no depende de casa). Gateway exige reautenticar cada 7 días.

**Dispositivo.** Una regla de versión mínima de sistema operativo por plataforma: Android, iOS y
el kernel en Linux. El criterio no es "la última con soporte", sino **la versión mayor vigente de
los dispositivos inscritos**. Un móvil sin actualizar pierde el acceso desde fuera hasta que se
actualiza; en casa no le afecta.

Descarté a propósito checks que no aportaban: el cifrado de disco, el firewall y la comprobación
de aplicaciones no existen en móvil, y algunos tampoco en Linux. Un check que no se puede cumplir
en todas las plataformas acaba desactivado, y un check desactivado da falsa seguridad.

## En casa, directo; fuera, por el túnel

Un detalle que hace que el sistema se use de verdad: **en casa no debería pasar nada por
Cloudflare**. Ir a internet para volver al salón añade latencia y dependencia.

El cliente detecta si está en la red de casa con una *managed network*: abre TLS sin SNI contra
el proxy interno y compara la huella SHA-256 de su certificado por defecto con una fijada en la
configuración. Si coincide, aplica el perfil `casa` (tráfico directo por la LAN, DNS del
resolver local). Si no, el perfil de fuera.

El diseño falla de forma segura: si la huella cambia, el dispositivo cree que está fuera y sigue
funcionando por el túnel. Más lento, pero nunca sin acceso.

## Lo que no venía en la documentación

**Gateway evalúa las políticas con la IP real, no con la inicial.** El cliente conecta a una IP
del rango de Cloudflare, pero Gateway la reescribe a la IP que resuelve el túnel en el origen
*antes* de evaluar las políticas de red. Mi política de permitir solo miraba el rango inicial y
todo caía en el bloqueo por defecto. Síntoma: `ERR_CONNECTION_CLOSED`, ni una línea en los logs
de `cloudflared` y 42 bloqueos en la API GraphQL de Gateway. El panel del plan gratuito guarda
poco; la GraphQL fue la que lo explicó.

**Android no admite el modo "solo túnel".** Con el perfil de casa, la app no arrancaba. Android
tiene su propio perfil: modo completo, con el dominio de casa enviado al resolver local.

**El plan de Terraform no convergía.** La API devuelve la duración de sesión como `168h0m0s`; yo
la declaraba como `168h`. Mismo valor, diff eterno. Un plan que nunca está limpio esconde el
drift de verdad.

**La postura se evalúa al abrir la sesión** y se cachea 5 minutos: un cambio de regla tarda hasta
un cuarto de hora en notarse, y una sesión abierta no se corta.

**CrowdSec ve la IP del pod del túnel** para todo el tráfico de WARP. Si esa IP se banease, se
cortaría a todos los usuarios a la vez. Está en la lista blanca, y documentado por qué.

## Endurecer lo único que queda fuera

Con casi todo privado, el IdP se convirtió en *la* superficie. Si cae, nadie entra desde fuera.
Una semana después lo audité desde fuera, como lo haría un atacante, y encontré trabajo:

- **La consola de administración se saltaba Cloudflare Access** con una barra codificada
  (`%2F`). Cerrado en el WAF y, de forma independiente, en Traefik.
- **Authentik entero se publicaba por el túnel.** Ahora solo una lista blanca de rutas, sacada de
  siete días de logs reales: las que necesita un login desde fuera y nada más.
- **El esquema de la API**, 3,7 MB y 2,5 s de CPU por petición sin autenticar, bloqueado.
- **Rate limit en el endpoint de login**, calibrado con el máximo real observado.

ZTNA no termina en el corte. Reduce la superficie a algo tan pequeño que por fin se puede auditar
entera, y entonces hay que hacerlo.

## Y si se cae todo

Una arquitectura que depende de un proveedor necesita una salida de emergencia que no dependa de
él. La mía está escrita en el runbook:

1. **Si solo falla el IdP**: inscripción con OTP al correo.
2. **Si falla Cloudflare o WARP**: el WireGuard del router, que sigue activo y es independiente
   del cluster y de Cloudflare.
3. **De viaje fuera de la UE**: la regla geográfica del WAF bloquea el IdP, así que la
   reautenticación semanal va por OTP en la pantalla de Cloudflare One, que está fuera de mi zona.

## Resultado

| | Antes | Después |
|---|---|---|
| Servicios de casa públicos | decenas, con SSO delante | dos |
| Qué ve un escáner | todos los login | el IdP y un JSON |
| Requisitos para llegar a una app | un login | identidad + dispositivo al día + política + login |
| Acceso de un dispositivo comprometido | todo lo que alcance su sesión | solo sus hosts, y se revoca en un clic |
| Configuración | panel | Terraform, con el drift a la vista |
| Coste | 0 € | 0 € |

Y el efecto que no esperaba: **llego mejor que antes**. Un único cliente siempre conectado, sin
logins repetidos en cada servicio desde el móvil, directo en casa y por el túnel fuera. La
seguridad que estorba se desactiva; esta no estorba.

## Lo que aprendí

- **El SSO protege el login, no lo que hay delante.** Publicar con SSO es mejor que publicar sin
  él, pero sigue siendo publicar.
- **ZTNA es una decisión de alcance, no de herramienta.** Lo técnico fue un día; lo difícil fue
  decidir qué se rompía y aceptarlo por escrito.
- **Un servicio nuevo nace privado.** Ahora la pregunta por defecto no es "¿lo protejo?", sino
  "¿alguien de fuera lo necesita de verdad?". Casi nunca.
- **Menos superficie significa auditorías que terminan.** Con dos hosts públicos puedo probarlos
  todos desde fuera con regularidad. Con decenas, era inabarcable.
