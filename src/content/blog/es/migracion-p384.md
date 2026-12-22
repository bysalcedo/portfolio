---
title: "P-384 en todo el homelab: migrar certificados cuando la IA encuentra grietas"
description: "Por qué cambié las claves TLS de casa a ECDSA P-384, qué se sabe de la IA contra RSA y las curvas elípticas, y qué aprendí migrando 46 certificados."
date: 2026-12-22
draft: true
format: articulo
stack: [cert-manager, Let's Encrypt, Traefik, Kubernetes, ArgoCD, Terraform, Cloudflare One, OpenSSL]
---

El 5 de diciembre, Anthropic y OpenAI publicaron un comunicado conjunto poco habitual: probando
modelos sin publicar, sus investigadores habían encontrado, por separado, debilidades matemáticas en
parte de la criptografía que protege internet. No dijeron en cuál, ni cómo.

Diecisiete días después, 46 de los 47 certificados TLS de mi homelab usan claves ECDSA P-384. Este
artículo cuenta por qué lo hice, cómo ordené el trabajo, qué falló y qué sigue sin resolver. También
aclara un malentendido muy repetido estas semanas: **lo que los avisos señalan primero no es RSA,
son las curvas elípticas de 256 bits**.

![Cronología de septiembre a diciembre de 2026: récords de factorización con agentes de IA, aviso de la NSA, anuncios de Chrome y Let's Encrypt, comunicado de Anthropic y OpenAI, cambio de Certbot y las fases de la migración en casa](../img/es/migracion-p384-cronologia.png)

## Qué se sabe, y qué no

**Lo confirmado.** La NSA publicó a primeros de diciembre una guía de acciones inmediatas para pasar a
criptografía poscuántica [1]. Pide inventariar los algoritmos en uso y buscar los que no están en
sus listas. Entre los ejemplos aparecen las «curvas elípticas distintas de P-384 o P-521» y EdDSA, lo
que deja fuera P-256 y Ed25519. El comunicado conjunto de ONCD, NSA y CISA atribuye la urgencia a
descubrimientos de empresas de IA, y añade que no suponen «una amenaza inmediata y generalizada» [2].

**La reacción.** Chrome dejará de aceptar, desde el 15 de marzo de 2027, las cadenas públicas que
incluyan una autoridad de certificación con clave P-256. Las PKI privadas quedan fuera del cambio [3].
Let's Encrypt recomienda pedir P-384, o RSA de 3072 bits [4]. Certbot cambió su curva por defecto a
P-384 el 8 de diciembre [5].

**Lo que es interpretación.** El criptógrafo Filippo Valsorda lee entre líneas que las curvas de 256
bits están «probablemente rotas o son bastante más débiles de lo que creíamos» [6]. Es una lectura
experta y bien argumentada, pero nadie ha publicado una rotura de P-256.

![Curvas de 256 bits y RSA-2048: salir. P-384 y RSA-3072: puente aceptado por CNSA 1.0. ML-KEM y ML-DSA: destino](../img/es/migracion-p384-algoritmos.png)

## La IA y RSA: más músculo, el mismo algoritmo

En septiembre cayeron dos números del antiguo reto de RSA en 16 días. El récord llevaba en 829 bits
desde 2020.

- **RSA-260 (862 bits)**, el 3 de septiembre. Eric Lu, de Cognition, usó una versión para GPU de la
  criba general del cuerpo de números, desarrollada y operada con un agente de programación. Costó
  unos 4.900 días de GPU [7].
- **RSA-896**, el 19 de septiembre. Stephen Weis, de Anthropic, lo repitió con Claude: diez días,
  hasta 2.048 GPU en ratos libres y unos 30 años de GPU en total [8].

El propio Weis fija el alcance: su trabajo no mejora el algoritmo de forma significativa y no afecta a
las claves RSA-2048 desplegadas. Sí demuestra que RSA-1024 está al alcance de quien tenga un centro de
datos con GPU.

Lo nuevo es el coste de ingeniería. Portar y operar un cálculo así era trabajo de un equipo
especializado, y ahora un agente hace buena parte.

![Tamaños de clave RSA: 829, 862 y 896 bits ya factorizados; 1024, 2048 y 3072 sin factorización pública](../img/es/migracion-p384-rsa.png)

Entonces, ¿por qué dejar RSA-2048? Porque ya no cumple el mínimo: CNSA 1.0, la lista clásica de la NSA,
exige 3072 bits, y la guía solo tolera 2048 por compatibilidad. Los titulares que lo dan por roto no
aportan ninguna factorización ni ningún método.

## La IA y las curvas elípticas: aquí sí cambia el algoritmo

La ventaja de las curvas elípticas era que el mejor ataque general conocido costaba, a grandes rasgos,
la raíz cuadrada del tamaño del grupo. Por eso bastaban claves cortas. Esa premisa se ha movido este
otoño.

- Un equipo de Bochum publicó un algoritmo clásico **subexponencial** para curvas sobre cuerpos
  primos. Se apoya en una técnica de OpenAI, y sus autores calculan que solo ganaría a los ataques
  conocidos en tamaños muy superiores a los que se usan [9].
- A mediados de diciembre, Kaiyi Zhang, investigador posdoctoral en Tsinghua, difundió otro mucho más
  rápido sobre el papel, escrito en su mayor parte con OpenAI Codex [10]. Para 256 bits él mismo estima
  unas 2^151 operaciones, frente a las 2^128 del método clásico: hoy es **peor** en la práctica [11].

Conviene leer la letra pequeña del segundo. Su declaración de procedencia dice que ninguna parte del
trabajo ha sido a la vez comprobada y entendida por una persona. Hay una demostración formal en Lean de
que existe un algoritmo de ese tipo, pero la cota concreta espera revisión humana.

Y conviene leer también lo que implica: estos resultados se aplican a las curvas en general, P-384
incluida. **P-384 da margen, no inmunidad.** El propio Zhang la recomienda a corto plazo, junto a
RSA-3072, mientras se llega a la criptografía poscuántica.

## Los cuatro problemas que trae la IA

1. **Se acorta el tiempo de reacción.** Entre el aviso de la NSA y el cambio por defecto de Certbot
   pasaron seis días. Una migración de certificados se planificaba por años.
2. **El conocimiento es asimétrico.** Los laboratorios han restringido sus hallazgos y no publican los
   métodos. Desde el 8 de diciembre, Anthropic prohíbe usar Claude para desarrollar nuevas formas de
   romper criptografía de uso extendido [12]. Un grupo amplio de criptógrafos ha pedido por carta que
   los defensores tengan acceso [13]. Los demás migramos sin saber exactamente de qué huimos.
3. **La verificación va por detrás.** Un modelo puede producir en días una demostración que tarda
   mucho más en entenderse. Lean certifica que un enunciado se sigue de sus hipótesis; no sustituye a
   que alguien comprenda qué significa.
4. **El ruido crece igual de rápido.** Buscando fuentes encontré páginas que daban RSA-2048 por roto,
   otras que lo negaban y muy pocas que enlazaran el documento original.

Queda una ironía que prefiero dejar escrita: planifiqué y ejecuté esta migración con Claude Code. La
herramienta que uso para defenderme es de una de las empresas que encontraron el problema.

## Qué había en casa

El inventario inicial, el 15 de diciembre, dio 49 certificados gestionados por cert-manager:

| Grupo | Cantidad | Clave |
|---|---|---|
| Públicos de Let's Encrypt | 45 | RSA 2048 |
| CA interna | 1 | ECDSA P-256 |
| Emitidos por la CA interna | 2 | RSA 2048 |
| Certificado por defecto del proxy | 1 | ECDSA P-256 |

Los 45 públicos usaban RSA 2048 sin que nadie lo hubiera decidido: es lo que emite cert-manager si no
se declara un algoritmo. Y las dos claves P-256 estaban en los peores sitios: la **raíz de confianza
interna** y el certificado con el que los dispositivos **reconocen la red de casa**.

## Por qué P-384 y no RSA-3072

Las dos opciones son válidas según la NSA y Let's Encrypt. Mi plan eligió P-384 por la guía de Certbot,
sin compararlas a fondo. La comparación, hecha ahora, sostiene la decisión:

- **Cadena completa.** Con ECDSA, la raíz y la intermedia de Let's Encrypt también son P-384. Con RSA,
  las intermedias siguen siendo de 2048 bits.
- **Coste en el servidor.** En mi portátil, P-384 firma unas nueve veces más rápido que RSA-3072.
- **Coste en el cliente.** Aquí pierde: verificar es unas once veces más lento. Son unos 0,3 ms por
  firma, irrelevante en un móvil, pero a tener en cuenta en un microcontrolador.

![Operaciones por segundo: P-384 firma 6.997 veces, RSA-3072 774 y RSA-2048 2.284; al verificar, P-384 hace 3.153, RSA-3072 35.723 y RSA-2048 79.666](../img/es/migracion-p384-coste.png)

En contra: si el próximo avance golpea a las curvas en general, RSA-3072 habría envejecido mejor.
Nadie fuera de esos laboratorios puede asegurar hoy lo contrario.

## Cómo se estructuró el plan

El cambio en sí son dos líneas:

```yaml
privateKey:
  algorithm: ECDSA
  size: 384
```

Lo difícil es que al fusionarlas cert-manager reemite el certificado en el acto. **La pull request es
la renovación**, y si un cliente no acepta la clave nueva, se cae en ese momento. De ahí el orden.

![Seis fases: inventario, canario, tandas, CA interna, certificado por defecto y control en CI](../img/es/migracion-p384-fases.png)

Tres reglas lo sostuvieron:

- **RSA hasta probar cada cliente real.** Un navegador que abre la página no demuestra nada sobre la
  tele o una placa con firmware propio. Seis hosts quedaron excluidos desde el principio.
- **De menos a más crítico.** Empecé por un servicio que solo se abre en el navegador y dejé el inicio
  de sesión para la última tanda.
- **La fase se cierra con una prueba.** Cadena validada con OpenSSL, certificados en `Ready` y el
  servicio respondiendo.

El plan pedía una tanda al día como mucho. Las dos primeras fueron bien y levanté ese límite: once de
las trece pull requests de cambios se fusionaron el mismo día, en algo más de dos horas.

## Lo que se complicó

**La CA que no quería cambiar.** La CA interna tenía `rotationPolicy: Never`, para que una renovación
no invalide todo lo que ha firmado. Con esa política cert-manager no puede sustituir la clave aunque
cambie la especificación. Hicieron falta dos pasos: permitir la rotación y emitir la CA nueva; después,
volver a bloquearla y reemitir lo que firma.

**Lo que solo se lee al arrancar.** El servicio que sincroniza los dos servidores DNS carga la CA una
vez, al iniciar. El nginx de las páginas de error hace lo mismo con su certificado. En los dos, el
Secret estaba actualizado y el proceso seguía con el anterior. Hoy se arregla con un reinicio; en la
próxima renovación volverá a pasar, así que hace falta recarga automática.

**La huella del huevo y la gallina.** El cliente de Cloudflare One sabe que está en casa porque compara
la huella del certificado por defecto del proxy. Cambiar la clave cambia la huella, y no se conoce
hasta que el certificado existe. La solución fue emitir el nuevo en paralelo, sin servirlo, y cambiar
después los dos lados a la vez.

![Reemitir el mismo certificado obliga a calcular la huella con el corte empezado; emitir otro al lado permite conocerla antes y reducir la ventana a unos 37 segundos](../img/es/migracion-p384-huella.png)

La ventana fue de unos 37 segundos, y habría sido menor sin un tropiezo: el directorio de trabajo
desde el que iba a aplicar Terraform se borró al fusionar la rama. El diseño fallaba hacia el lado
seguro, porque un dispositivo que no reconoce la casa entra por el túnel.

**El DNS no admite sorpresas.** Los certificados de AdGuard los sirve el mismo proceso que resuelve los
nombres de toda la casa. Reinicié los dos servidores de uno en uno, con sondas por UDP, TCP y DoT. Cada
uno estuvo unos 14 segundos sin responder mientras el otro atendía. Al comprobar los clientes después,
los registros mentían: AdGuard guarda las consultas en memoria y las escribe por lotes, así que estaba
viendo tráfico anterior al cambio con hora de llegada posterior.

**«Probado» no era un dato.** Di por buena la prueba de la app de fotos en la tele. Al revisar los
registros, la tele no había usado esa app desde antes del cambio. Repetí la prueba con el registro
delante, y entonces sí.

**Las exclusiones también eran suposiciones.** De los seis hosts apartados, catorce días de registros
del proxy mostraron que varios temores no aplicaban: la placa de voz no usaba el host que me
preocupaba, el certificado web del DNS no era el del DNS cifrado, y una de las teles no era cliente.

## Qué resuelve y qué no

**Resuelve:**

- No queda ninguna clave P-256 en uso en la CA interna ni en la detección de red.
- 46 de 47 certificados usan una clave admitida por CNSA 1.0, y los públicos llevan toda la cadena en
  P-384.
- El algoritmo es una decisión escrita en git. Un control en CI rechaza cualquier certificado que no la
  declare, y las excepciones figuran en una lista con nombre.
- El próximo cambio, que llegará, ya tiene inventario, orden y pruebas.

**No resuelve:**

- **No protege el tráfico ya capturado.** Un certificado autentica; no cifra la sesión. Contra quien
  graba hoy para descifrar mañana protege el intercambio de claves. Al medirlo, mi proxy ya negocia
  X25519MLKEM768, el híbrido poscuántico, con los clientes que lo admiten. Con el resto sigue aceptando
  X25519 a secas, y retirarlo exige volver a mirar cliente por cliente.
- **No es poscuántico.** Frente a un ordenador cuántico capaz, P-384 cae igual que RSA.
- **No cubre lo que no es TLS.** WireGuard usa Curve25519 por diseño, y las claves SSH son otro
  inventario.
- **Falta un host.** La domótica sigue en RSA hasta ver a uno de los móviles de casa funcionar contra
  P-384. La regla vale también cuando solo queda uno.

## Lo que aprendí

- **Un valor por defecto es una decisión de otro.** Tenía 45 claves RSA 2048 sin haber elegido RSA.
- **El motivo de un plan caduca.** El mío, del día 15, decía que no había ningún ataque conocido contra
  P-256 y que no corría prisa. El comunicado de los laboratorios llevaba diez días publicado. Partí del
  registro de cambios de Certbot y no seguí el hilo hasta el origen.
- **Hay que preguntar a los registros, no a la memoria.** Quién usa un host, y si una prueba ocurrió,
  se consulta.
- **Emitir y servir son dos pasos.** Separarlos convirtió el cambio más delicado en el más corto.
- **Lo que se conserva es la agilidad.** P-384 es provisional. Let's Encrypt espera ofrecer
  certificados poscuánticos, con ML-DSA y Merkle Tree Certificates, hacia principios de febrero de
  2027 [4]. Cuando lleguen, el trabajo será cambiar esas dos líneas y repetir las pruebas.

## Fuentes

1. NSA, [Immediate Actions to Push Toward Post-Quantum](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF), diciembre de 2026.
2. ONCD, NSA y CISA, [Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/).
3. Chrome, [Keeping HTTPS Connections Safe in Chrome](https://blog.google/security/keeping-https-connections-safe-in-chrome/), 3 de diciembre, actualizado el 11, y el [anuncio del Chrome Root Program](https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o).
4. Let's Encrypt, [Cryptographic Algorithm Plans and Recommendations](https://letsencrypt.org/2026/12/03/crypto-algorithms.html), 3 de diciembre.
5. Certbot, [registro de cambios de la 5.11.0](https://github.com/certbot/certbot/blob/main/certbot/CHANGELOG.md) e [issue 10838](https://github.com/certbot/certbot/issues/10838).
6. Filippo Valsorda, [What to Make of the NSA Advisory](https://words.filippo.io/nsa-advisory/), 2 de diciembre.
7. Cognition, [Factoring RSA-260](https://cognition.com/blog/factoring-rsa-260); cifras según [Integer factorization records](https://en.wikipedia.org/wiki/Integer_factorization_records).
8. Stephen A. Weis, [RSA-896](https://saweis.net/posts/rsa-896.html), septiembre de 2026.
9. Akshima y otros, [A Subexponential Time Algorithm for Elliptic Curve Discrete Logarithm](https://eprint.iacr.org/2026/3187), ePrint 2026/3187. Prepublicación.
10. Kaiyi Zhang, [Elliptic Curve Discrete Logarithms in L[1/2] Time](https://hexagonmath.org/2612.02490v1), 15 de diciembre. Prepublicación sin revisar.
11. Scott Aaronson, [Kaiyi Zhang's (and GPT's) advance on elliptic curve discrete log](https://scottaaronson.blog/?p=10496), 16 de diciembre.
12. Anthropic y OpenAI, [comunicado conjunto](https://www.anthropic.com/news/joint-statement-cryptography), 5 de diciembre, y [cambios en las salvaguardas de Claude](https://claude.com/changelog/cyber-safeguards-cryptanalysis), 8 de diciembre.
13. [Statement from Cryptographers](https://cryptography-letter.ai/), reproducida por [Scott Aaronson](https://scottaaronson.blog/?p=10494).
