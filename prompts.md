> Registro de cómo uso la IA en MenuYa. En la Entrega 1 cubre **análisis y diseño**; las secciones
> de implementación, pruebas y despliegue se irán llenando con el código. Los prompts van **literales**
> (con sus erratas); lo que va entre corchetes son recortes o aclaraciones mías.

## Índice

0. [Herramientas, modelos y contexto](#0-herramientas-modelos-y-contexto)
1. [Descripción general del producto](#1-descripción-general-del-producto)
2. [Arquitectura del sistema](#2-arquitectura-del-sistema)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Especificación de la API](#4-especificación-de-la-api)
5. [Historias de usuario](#5-historias-de-usuario)
6. [Tickets de trabajo](#6-tickets-de-trabajo)
7. [Pull requests](#7-pull-requests)
8. [Criterio humano](#8-criterio-humano)
9. [Implementación (Entrega 2)](#9-implementación-entrega-2)

---

## 0. Herramientas, modelos y contexto

**Herramientas**

| Herramienta | Para qué |
|---|---|
| **Claude Code** (app de escritorio) | Todo el análisis y el diseño de esta entrega; la implementación y los tests más adelante |
| **Claude in Chrome** (extensión del navegador) | Que el agente leyera las lecciones del proyecto final en la plataforma del curso y revisara qué permite mi hosting |
| **`gh` CLI** | Que el agente leyera la plantilla y los ejemplos oficiales, y el repo de mi sitio web |

**Modelos**

| Modelo | Dónde | Para qué |
|---|---|---|
| **Claude Opus 5.5** | Claude Code | Análisis, diseño, redacción del readme y revisión adversarial |
| **Claude Opus 5.6** | Claude Code | Implementación de la Entrega 2: plan por semanas, esqueleto y tickets |
| **`claude-opus-5-5`** | Dentro del producto, por la API | Extraer la carta de fotos o PDF con salida estructurada. Pasar a un modelo más barato será una decisión mía **solo si las evals muestran que la calidad se mantiene** |

**Contexto avanzado**

- **Memoria del proyecto en Claude Code:** cómo trabajo y mis reglas, entre ellas que **en un repo
  público no entran datos de mi empleo**. Por eso los datos de ejemplo son inventados.
- **Skill `claude-api`:** el agente la consultó antes de escribir la arquitectura, para nombrar bien
  el modelo, los bloques de imagen y PDF y la salida estructurada (`messages.parse()` con
  `output_config.format`), en vez de fiarse de lo que recordaba.
- **Subagente revisor:** una segunda instancia, sin el contexto de la conversación, revisó el readme
  como si fuera el evaluador ([2.2](#2-arquitectura-del-sistema)).
- **[`CLAUDE.md`](./CLAUDE.md) del repo:** las reglas con las que el agente programará — un ticket
  por cambio, test primero, nunca llamar a la API de Claude en tests, precios en centavos, solo
  componentes del catálogo y ningún color a pelo.
- **Previsto para la implementación:** un cambio de OpenSpec por ticket; *hooks* que bloqueen colores
  escritos a pelo y secretos en los commits; evals de la extracción antes de tocar el *prompt* o el
  modelo.

Cómo se reparte la IA entre las seis fases del ciclo de vida: [readme, sección 1.5](./readme.md#15-uso-de-la-ia-en-el-ciclo-de-vida).

---

## 1. Descripción general del producto

**Prompt 1 — Leer las reglas antes de empezar**

> revisa en la sesion el proyecto final es que preguntaron en la sesion de hoy: pregunta para
> [la TA]. Mañana es la entrega de documentción del proyecto. Durante todo el día entiendo. Es un
> hard deadline? y [la TA] respondio que si

*Qué hizo la IA:* abrió la plataforma del curso, leyó la lección de reglas del proyecto final y la de
ejemplos, y la plantilla del repo oficial. **Encontró un error mío:** mis apuntes daban por hecho que
el proyecto final era el repo de los ejercicios del máster, y no lo es: es un MVP de tema libre.
Devolvió la lista de lo que pide la Entrega 1, cómo se evalúa y cómo se entrega.

**Prompt 2 — Elegir la idea**

> Ayúdame a elegir

*Qué hizo la IA:* propuso tres ideas a partir de mi trabajo diario (una mesa de ayuda con
clasificación por IA, un control documental de ingeniería y un vigilante de *design tokens*), cada
una con sus 5 funcionalidades, y recomendó la primera.

> otras propuestas

*Qué hizo la IA:* cuatro más (comparador de cotizaciones, checklist de licitaciones, notas de versión
a partir de los PR, chatbot sobre un manual).

**Prompt 3 — Partir de lo que ya tengo**

> que puedo implementar en mi pagina web?

*Qué hizo la IA:* leyó el repositorio de mi sitio web y encontró que **MenuYa tiene landing, precios
y dos maquetas, pero ningún backend**: el producto no existe. Propuso convertirlo en el MVP, con 4
funcionalidades imprescindibles y 2 deseables, y explicó por qué la IA tenía sentido dentro del
producto: la promesa de *«tu menú en menos de una hora»* solo se cumple si nadie captura la carta a
mano.

> Sí, MenuYa

---

## 2. Arquitectura del sistema

**Prompt 1 — De la idea a la documentación**

> Sí, MenuYa

*Un prompt corto, porque el contexto ya estaba en la conversación.* El flujo que siguió el agente:

1. Leyó la plantilla oficial (`readme.md` y `prompts.md`) para respetar sus secciones.
2. Leyó el **texto de la landing y de las dos maquetas** para que el producto documentado sea el que
   ya diseñé: los mismos pasos, los mismos planes, los mismos campos del panel y del menú.
3. Leyó los `package.json` del repo de los ejercicios para usar **las versiones que ya domino con el
   agente** (AdonisJS 7, React 19, Vite 8, TypeScript 6).
4. Consultó la skill `claude-api` para la parte de IA.
5. Redactó el readme completo y el `CLAUDE.md`.

Decisiones de arquitectura que salieron de ahí: monolito en capas con SPA; el LLM **detrás de un
puerto** (`MenuExtractor`) con un adaptador real y uno grabado, para que todo lo que rodea a la IA
se pruebe de forma determinista; extracción síncrona, con su coste explicado.

**Prompt 2 — Revisión adversarial**

El agente lanzó un subagente revisor, sin el contexto de la conversación, con este encargo
[resumido]:

> Eres el evaluador de la Entrega 1 (documentación técnica, 0 % código) del proyecto final de un
> máster de desarrollo con IA. Tu trabajo es encontrar fallos, no elogiar. No edites ningún archivo
> […] Revisa con especial cuidado la coherencia cruzada: cada criterio de aceptación de cada
> historia, ¿tiene un endpoint, una columna y un ticket que lo hagan posible? Cada campo del OpenAPI
> y de los ejemplos JSON, ¿existe en el modelo de datos con el mismo significado y tipo? Códigos de
> error […] Restricciones del modelo (UNIQUE, CHECK, ON DELETE) frente a las reglas de negocio de
> las historias […] Cosas que la documentación promete como hechas y que en una Entrega 1 sin
> código no pueden estarlo. Devuelve una lista de hallazgos ordenada de más a menos grave […]
> BLOQUEANTE, MEJORA o DETALLE. Al final, una línea con el semáforo que le pondrías.

*Resultado:* amarillo alto, con 3 bloqueantes. Qué encontró y qué se corrigió:
[8. Criterio humano](#8-criterio-humano).

**Prompt 3 — ¿Cabe en mi hosting?**

> ahora la arquitectura puede cargarce en un hosting donde trabajamos cpanel?

*Qué hizo la IA:* comprobó en npm que AdonisJS 7 exige Node 24 o superior, y me dio tres cosas que
revisar en el cPanel: aplicaciones Node.js, PostgreSQL y terminal.

> tengo cpanel abierto en chrome puedes revisar tu eso?

*Qué hizo la IA:* con Claude in Chrome buscó esas herramientas en mi cPanel, sin cambiar nada. No hay
aplicaciones Node.js, la base de datos es solo MySQL y no hay SSH. Propuso dejar el hosting para la
landing y el DNS, y desplegar en Render bajo `menuya.adamarquez.com`
([readme, 2.4](./readme.md#24-infraestructura-y-despliegue)).

---

## 3. Modelo de datos

Salió del mismo flujo que la arquitectura ([2](#2-arquitectura-del-sistema)), a partir de los campos
de las maquetas. Las reglas que más pesan en el diseño:

- **Precios en centavos** (`integer`), no en `float`.
- **El `slug` no cambia tras publicar**, porque ya habrá QR impresos.
- **El borrador de la IA es un `jsonb` aparte** (`menu_imports.draft`), y nada pasa a `dishes` sin
  confirmación: separa lo que dijo el modelo de lo que aprobó el dueño.
- **Cada platillo sabe de qué importación salió** (`dishes.menu_import_id`), para poder medir después
  cuánto corrige el dueño a la IA.

---

## 4. Especificación de la API

Mismo flujo. Se eligieron para el OpenAPI los tres endpoints del flujo principal (subir la carta,
confirmar el borrador, ver el menú público). Regla transversal: **ningún endpoint del panel recibe el
id del restaurante**; sale de la sesión.

---

## 5. Historias de usuario

Mismo flujo: una historia por funcionalidad imprescindible, con criterios *Dado / Cuando /
Entonces* que se puedan convertir uno a uno en tests.

---

## 6. Tickets de trabajo

Mismo flujo: un backlog completo por historia y capa, y el detalle de los tres tickets del flujo
central (base de datos, backend y frontend de la carga de la carta), con sus tests.

---

## 7. Pull requests

Sin PR en la Entrega 1. A partir de la Entrega 2.

---

## 8. Criterio humano

**Lo que decidí yo:**

- **Corregí el rumbo dos veces.** Descarté las siete ideas que me propuso la IA y le pedí que mirara
  **un producto mío**. Ahí estaba la mejor: una landing con clientes imaginados y planes de precio,
  pero sin nada detrás.
- **Elegí MenuYa** entre las propuestas.
- **Acepté recortar el alcance** para que el MVP quepa en ~50 h: sin modo «añadir» al importar (la
  carta importada **sustituye** el menú, con aviso), sin reordenar a mano y sin purga automática de
  archivos.
- **Elegí dónde desplegar.** Mi hosting no ejecuta Node.js ni ofrece PostgreSQL. Antes que cambiar
  de hosting o rehacer el modelo de datos para MySQL, preferí desplegar en Render con un subdominio
  de mi dominio, que se configura sin esperar al soporte del hosting.

**Lo que encontró la revisión adversarial** — la primera versión del readme sacó **amarillo alto**:
3 fallos bloqueantes, 8 mejoras y 9 detalles. Se aplicaron todos. Los que más pesaban:

| Hallazgo | Por qué importaba | Corrección |
|---|---|---|
| **El OpenAPI no era YAML válido**: una descripción con comas sin comillas partía la respuesta `409` en una clave suelta | Es lo primero que ve quien lo pega en un editor de OpenAPI | Todas las descripciones entre comillas. **Comprobado parseando el YAML**: 20 referencias, ninguna rota |
| **El `slug` inmutable no se podía cumplir**: al retirar el menú, `published_at` volvía a `NULL` y la base olvidaba que se había publicado | Contradicción entre modelo, historias y API | Columna `slug_locked_at`, que se rellena al publicar por primera vez y nunca se borra; `409 slug_locked` |
| **Las horas no cuadraban**: decía ~37 h y, contando tickets, salían 55–60 | Es el criterio de «MVP viable» | Horas en cada ticket del backlog y los recortes de arriba: **48,5 h** + documentación |
| *Bebidas* en dos fotos rompía el `UNIQUE` de categorías con un `500` | Fallo en el flujo central | Índice único sobre `lower(trim(name))` y fusión de categorías repetidas antes de guardar |
| Una foto de 9 MB pasaba la validación de MenuYa pero superaba el límite por imagen de la API de Claude una vez en base64 | `502` con fotos normales de celular | Reducir las fotos con `sharp` antes de enviarlas, y test con una de 9 MB |
| La confirmación reutilizaba el esquema del borrador, que admite precios `null` | El OpenAPI daba por bueno lo que el servidor rechaza | Esquema `ConfirmedMenu` propio, con el precio obligatorio |

Otros: color por defecto (`primary_color` era NOT NULL sin valor), errores con `details` por campo y
`Retry-After`, cabecera CSRF y su `403`, `GET /menu-imports/{id}` para recuperar un borrador al
recargar, `effort: "low"` con la latencia y el coste medidos en las evals, el límite por hora sin
Redis, y dependencias entre tickets que formaban un círculo.

---

## 9. Implementación (Entrega 2)

**Plan por semanas**

Antes de crear ningún archivo, el agente comprobó qué había instalado, leyó la documentación oficial de
AdonisJS, Vite y shadcn/ui, y me presentó un plan semana a semana siguiendo las dependencias de la
[sección 6 del readme](./readme.md#6-tickets-de-trabajo). Encontró tres cosas que el backlog no resolvía:

- Faltaba un ticket para crear el proyecto. Se añadió **`MY-OPS-00`** antes de todos los demás.
- `dishCount` está en MY-BE-01, pero la tabla de platillos nace después, en MY-DB-03: pasa a MY-BE-04.
- El criterio de la HU1 sobre cómo se ven los datos en el menú público no se puede comprobar completo
  hasta la HU5.

> Sí, empieza

**MY-OPS-00 — Esqueleto**

*Qué hizo la IA:* creó `backend/` y `frontend/` con las herramientas oficiales y las adaptó al readme:
PostgreSQL 17 en vez del SQLite de la plantilla, con una base aparte para los tests; protección CSRF
activada, que la plantilla trae apagada; CORS solo para el frontend propio, cuando la plantilla acepta
cualquier origen en desarrollo; y un único `.env` en la raíz. Quitó el código de ejemplo de la plantilla.

**MY-DB-01 — Test primero**

*Qué hizo la IA:* escribió los tests de `users` y `restaurants` a partir de la
[sección 3.2 del readme](./readme.md#32-descripción-de-entidades-principales) y me los enseñó fallando,
antes de crear las tablas.

> Sí, adelante

Con mi visto bueno a los tests, creó las dos migraciones y los modelos. Por el camino salieron dos
cosas que no estaban previstas:

- PostgreSQL entrega los `bigint` como texto, y la API promete los `id` como enteros. El agente añadió
  un test que lo demostraba, lo vio fallar y lo arregló en la conexión, para todas las tablas.
- La comprobación de tipos fallaba por **Tuyau**, una herramienta de la plantilla de AdonisJS que genera
  un archivo roto cuando no hay rutas. No está en el stack del readme, así que se quitó.

**MY-BE-01 — Registro, sesión y datos del restaurante**

> Sí, sigue

*Qué hizo la IA:* escribió 38 casos de test a partir de la HU1 y me los enseñó fallando, junto con cuatro
reglas que el readme no fijaba:

- Con la dirección ya fijada, un cambio de nombre y dirección a la vez no guarda ninguno de los dos.
- Elegir a mano una dirección ocupada da error; el sufijo automático es solo para el registro.
- Un nombre sin letras ni números da la dirección `menu`.
- Las credenciales erróneas responden `401 invalid_credentials`.

> Sí, adelante

Los 65 tests del backend pasaron a la primera. Para comprobar que protegen de verdad, el agente rompió
a propósito el código que resuelve los registros simultáneos: el test falló, y volvió a pasar al
restaurarlo. Después recorrió la API arrancada con cookies reales, como hará el navegador.

**MY-FE-00 — Tokens y catálogo de componentes**

> Sí, sigue

*Qué hizo la IA:* sacó los colores de mi demostración, los definió como *tokens* e instaló los
componentes de shadcn/ui con su CLI. Escribió dos comprobaciones que fallan solas: ningún color escrito a
mano fuera de los *tokens*, y todos los textos con el contraste recomendado (4,5). Midió que el blanco
sobre el naranja de la demostración se queda en 2,84 y me preparó tres opciones de botón en capturas.

Dos errores suyos que encontró al comprobar:

- El test fallaba, pero por otro motivo: en las pruebas el CSS llegaba vacío. Lo arregló y volvió a
  comprobar que detectaba el blanco sobre naranja.
- En la primera captura los campos salían grises: los componentes seguían el modo oscuro de mi equipo.

> A, texto oscuro

*Mi decisión:* conservar el naranja de la marca con texto oscuro (contraste 6,0), en vez de oscurecer el
naranja o dejar el blanco de la demostración.

**MY-FE-01 — Registro, entrada y datos del restaurante**

*Qué hizo la IA:* escribió 21 casos de test que usan la aplicación como el dueño (escribir, pulsar, leer
el aviso) y me los enseñó fallando. Sustituyen la red, no el código: así se prueba también el envío de la
sesión y de la cabecera CSRF.

> Sí, adelante

Con mi visto bueno escribió las pantallas. Después las recorrió en el navegador con el servidor y la base
reales, en computadora y a 375 px: registro con errores, registro correcto, cambio de color, recarga,
salida, clave errónea y entrada. Al verlas ajustó dos detalles que los tests no detectan: el selector de
color parecía otro botón, y la ayuda de la contraseña repetía el error.

La **vista previa** de la cabecera del menú fue propuesta suya; no estaba en el ticket y la acepté.

> Sí, sigue con HU3

Con esto di por buenas las pantallas de la HU1, después de verlas en capturas de computadora y celular.

**MY-DB-03 — Tablas `categories` y `dishes`**

*Qué hizo la IA:* escribió 26 casos de test contra PostgreSQL y comprobó que fallaban porque faltaban las
tablas y los modelos, no por otro motivo. Uno exige que *Jalapeños* y *JALAPEÑOS* sean la misma categoría:
antes de confiar en ello comprobó que la base convierte bien la ñ y los acentos.

> Sí, adelante

Los 91 tests pasaron. El agente deshizo y rehízo la migración con datos dentro: las cuentas se
conservaron.

**MY-BE-04 — Crear, editar y borrar categorías y platillos**

*Qué hizo la IA:* escribió 39 casos de test nuevos y amplió dos que ya existían, para que el restaurante
diga cuántos platillos tiene. Me avisó de que cinco pasaban antes de tiempo: esperan un «no existe» y la
ruta aún no existía, así que no demostraban nada todavía.

> Sí, adelante

Al primer intento los tests se quedaron parados. El error era del agente: guardaba el platillo por una
conexión distinta de la que tenía bloqueada su categoría, y se esperaban la una a la otra sin fin. Lo
encontró mirando qué consultas seguían abiertas en PostgreSQL y lo corrigió. Pasaron los 130 tests.

Después quitó a propósito las protecciones que separan un restaurante de otro: fallaron 7 tests,
incluidos los que antes pasaban por casualidad. Las restauró.

**MY-FE-03 — Editor del menú**

*Qué hizo la IA:* escribió 32 casos de test: 15 usan la pantalla como el dueño y 17 comprueban que un
precio escrito en pesos llega exacto en centavos.

> Sí, adelante

La pantalla pasó los tests y después la recorrió en el navegador con el servidor real. Ahí encontró dos
cosas que los tests no veían:

- Una barra de desplazamiento suelta junto a las pestañas.
- El texto rojo de «Borrar» tenía un contraste de 3,9, por debajo del 4,5 fijado en MY-FE-00. La
  comprobación de colores no contemplaba ese fondo rosado: añadió el caso, lo vio fallar y oscureció el
  rojo.

> Sí, sigue con HU2

Di por buena la pantalla «Mi menú» y acepté cambiar el orden del plan: la carga de la carta (HU2) va
antes que publicar (HU4), porque es la parte más grande y con más dudas.

**MY-DB-02 — Tablas de importación de la carta**

*Qué hizo la IA:* escribió 44 casos de test: 16 sobre la forma del borrador que se le exigirá a la IA y 28
contra PostgreSQL. Fallaron todos porque faltaban las tablas y el tipo del borrador.

> Sí, adelante

*Resultado:* 174 tests en verde (44 nuevos). Migrar y revertir se probó con datos dentro: los platillos
se conservan.

**MY-BE-02 — Subir la carta y pedir el borrador**

*Qué hizo la IA:* antes de escribir los tests consultó la documentación de Claude y de su librería. De ahí
salieron tres casos que el ticket no tenía: el tiempo máximo de 90 s cuenta también los reintentos
automáticos, el tamaño máximo de una foto depende de dos topes y no solo del lado mayor, y las fotos
del celular pueden llegar giradas. Escribió 40 casos de test: 28 del endpoint contra PostgreSQL y 12
del adaptador real con la red sustituida, sin llamar a la API. Fallaron todos porque faltaba el código.

*Propuestas que no estaban en el readme:* si la importación falla, las fotos se borran; dos peticiones
a la vez no pueden pasarse del límite de 10 por hora.

> Sí, adelante

Acepté las dos propuestas.

*Resultado:* 216 tests en verde. Antes del código se añadieron dos tests más: la clave de la API no puede
aparecer en un error, y una carta con fondo transparente se manda sobre blanco. Los tests encontraron un
defecto: la librería de imágenes dejaba la foto abierta y en Windows no se habría podido borrar. Después
se probó con el servidor en marcha: dos fotos, un programa disfrazado de foto, un envío de 50 MB y la
undécima carta de la hora.

*Pendiente:* la respuesta grabada es inventada; se cambiará por una real al medir las cartas de `evals/`.

**MY-BE-03 — Recuperar, confirmar y descartar el borrador**

*Qué hizo la IA:* escribió 27 casos de test contra PostgreSQL. Además de los del ticket, tres cubren lo
que puede salir mal al sustituir un menú entero: que la base falle a la mitad, que lleguen dos clics a la
vez y que se confirmen dos cartas al mismo tiempo. Fallaron todos porque faltaban las tres rutas; los 216
anteriores siguieron en verde.

*Propuesta que no estaba en el readme:* un borrador ya confirmado o descartado tampoco se puede
descartar (el readme solo lo decía para confirmar).

> Sí, adelante

Acepté la propuesta.

*Resultado:* 246 tests en verde. Antes del código se añadió un test más: si una foto no se puede borrar
del disco, el menú se confirma igual. Después quitó a propósito cada protección (de quién es el borrador,
el bloqueo entre dos peticiones, el todo o nada, el estado, el plazo de 5 minutos) y en cada caso falló al
menos un test.

Al probarlo con el servidor en marcha apareció un defecto de MY-BE-02 que los tests no veían: en Windows
no se podía guardar ninguna foto si la carpeta de las cartas se configuraba con una ruta completa. Lo
reprodujo con un test y lo corrigió.

**MY-FE-02 — Cargar y revisar la carta**

> Sí, sigue

*Qué hizo la IA:* como esta pantalla no estaba en las maquetas, dibujó un boceto en tamaño de celular
antes de programarla. Escribió 31 casos de test que usan la aplicación como el dueño: 13 para subir la
carta y esperar, y 18 para revisarla y confirmarla. Fallaron todos porque la pantalla no existía; los 83
anteriores siguieron en verde.

*Propuestas que no estaban en el readme:* un botón «Está bien» para marcar cada platillo dudoso como
revisado, y que al recargar la página vuelvan también las correcciones, no solo lo que leyó la IA.

> Sí, adelante

Acepté el boceto y las dos propuestas.

*Resultado:* 120 tests en verde y la HU2 terminada. Al programar aparecieron cuatro casos que los tests no
cubrían: un precio a medio escribir («185.»), una categoría sin nombre, encontrar el platillo que falta en
una carta larga e irse a otra pantalla mientras la IA lee. Aquí el orden no fue el debido: por un error de
la IA esos cuatro tests se guardaron después del código, y lo comprobó quitando cada protección para ver
fallar el suyo.

Al recorrerla con el servidor en marcha, a tamaño de celular, apareció un defecto que los tests no veían:
al abrir la revisión, el cursor saltaba al primer precio vacío y en un celular abriría el teclado encima de
la carta. Lo reprodujo con un test y lo corrigió. También probó un precio que rechaza el servidor, recargar
a media corrección, sustituir, descartar, fotos de 28 MB en total, el límite de 10 cartas por hora y una
carta de 300 platillos.

**MY-BE-05 — Publicar, retirar y fijar la dirección**

> Sí, sigue con HU4

*Qué hizo la IA:* escribió 16 casos de test contra PostgreSQL: publicar, retirar, volver a publicar con la
misma dirección, no publicar un menú vacío y quién puede hacerlo. Dos cubren publicar justo mientras se
cambia la dirección: si eso se cruzara, el QR impreso apuntaría a otro sitio. Fallaron 15 porque faltaban
las dos rutas; el otro ya pasaba, porque el bloqueo al cambiar la dirección se hizo en MY-BE-01. Los 246
anteriores siguieron en verde.

*Lo que el readme no decía:* un menú con todo agotado sí se puede publicar, y uno publicado al que se le
borran todos los platillos sigue publicado hasta que el dueño lo retire.

> Sí, adelante

Acepté las dos propuestas.

*Resultado:* 262 tests en verde. Publicar y cambiar los datos del restaurante usan ahora el mismo bloqueo,
escrito una sola vez. Después quitó a propósito seis protecciones y en cada caso falló al menos un test.
Con el servidor en marcha cruzó 60 veces una publicación con un cambio de dirección: la dirección
publicada y la guardada coincidieron siempre.

**MY-FE-04 — Pantalla «Compartir»**

> Sí, sigue

*Qué hizo la IA:* dibujó un boceto a 360 px con los cuatro estados (sin publicar, vacío, publicado y
retirado) y escribió 18 tests que fallan porque la pantalla no existe; los 120 anteriores siguen en verde.
Los tests leen el QR con un lector de verdad (`jsqr`), como haría un celular: comprobar solo que sale una
imagen no habría detectado un QR que lleva a otro sitio.

*Lo que apareció al dibujarlo:* con cuatro secciones, el menú del panel ya no cabía en un celular. La
propuesta es poner iconos con el nombre debajo.

> Sí, adelante

Acepté el boceto y las tres propuestas: iconos en el menú del panel, publicar sin ventana de confirmación y
aviso si el menú publicado se queda vacío.

*Resultado:* 138 tests del panel en verde y recorrido en el navegador a 320 y 360 px y en la computadora.
El QR que dibuja el navegador se leyó con un lector y lleva a la liga exacta, también con la dirección más
larga permitida. Con esto termina la HU4 en el panel; la liga abrirá el menú cuando esté la HU5.

*Lo que encontró al probar:*
- Si el navegador no deja copiar, el aviso pedía mantener presionada la liga, pero flotaba encima de ella y
  desaparecía a los pocos segundos. Ahora queda fijo debajo del botón.
- Un test veía el aviso del test anterior, porque los avisos se guardan fuera de la pantalla. Ahora se
  limpian después de cada test.

**MY-BE-06 — El menú público**

> Sí, sigue

*Qué hizo la IA:* escribió 14 casos de test para `GET /public/menus/{slug}`. Fallan 9 porque la ruta no
existe; los otros 5 esperan un 404 y ya pasan por esa misma razón, así que hay que volver a comprobarlos
con el código escrito. Los 262 anteriores siguieron en verde.

*Lo que encontró antes de escribirlos:* todas las rutas dejaban dos cookies (la sesión y la protección de
formularios), y el readme promete que el menú público no usa ninguna. Quedó como test.

*Lo que el readme no decía:* las categorías sin platillos no se enseñan, y una dirección inventada responde
igual que un menú sin publicar, para no dar pistas de qué restaurantes existen.

> Sí, adelante

Acepté las dos propuestas.

*Resultado:* 277 tests en verde (los 14 previstos y uno más). La sesión y la protección de formularios se
aplican ahora solo a las rutas que las usan, así que el menú público no deja cookies. Con 300 platillos
responde en unos 20 ms. También rompió a propósito siete protecciones y todas las detectó algún test.

*Lo que encontró al probar con el servidor en marcha:* abriendo la liga sin parar mientras se sustituía el
menú, 15 de 4,201 visitas lo vieron vacío, porque las categorías y los platillos se leían en momentos
distintos. Escribió un test que lo reproduce siempre y lo arregló leyendo todo en un mismo instante de la
base. Al repetir la prueba, las 2,848 visitas vieron el menú entero.

**MY-FE-05 — El menú que ve el comensal**

> en donde lo publicaste?

La IA decía «menú publicado» por la función de la aplicación, y yo entendí que ya estaba en internet. Aclaró
que todo sigue en mi equipo y qué falta para subirlo.

> Sí, sigue con la pantalla del comensal

*Qué hizo la IA:* dibujó un boceto a partir de la maqueta y escribió 10 tests que fallan porque la pantalla
no existe; los 138 anteriores siguen en verde.

*Lo que cambió respecto a la maqueta:* la maqueta pone texto blanco sobre el color del restaurante, y con un
color claro no se leería. Propuso la misma cabecera de la vista previa de «Mi restaurante», donde el color
decora y nunca lleva texto encima. Fotos, buscador y pedidos no están en el MVP.

> Sí, adelante

*Qué hizo la IA:* programó la pantalla del comensal (`/m/{slug}`) y el botón «Ver mi menú» de «Compartir»:
148 tests en verde. La ruta queda fuera de la sesión del dueño; así la visita hace una sola petición a la API
y no deja cookies.

*Lo que encontró al probarla en el navegador, que los tests no veían:*

- Bajo los botones de categoría asomaba una barra de desplazamiento gris. En pantallas táctiles ya no se
  dibuja; con ratón queda fina, porque ahí hace falta para llegar a las últimas.
- Su primera medición del filtro daba 0 ms: paraba el reloj antes de que la pantalla cambiara. La repitió
  esperando el cambio, y con 300 platillos son de 3 a 34 ms en este equipo.

*Un tropiezo:* para saber si los tests sirven, rompe el código a propósito y mira que alguno falle. El guion se
quedó sin tiempo y dejó un archivo roto. Lo detectó al comparar con las huellas tomadas antes, lo restauró y
repitió lo que faltaba con una copia de respaldo: 11 roturas, 11 detectadas.

**Preparar la subida a internet**

> Sí, empieza

*Qué hizo la IA, antes de subir nada:* revisó los 206 archivos en busca de claves, datos personales y rutas de
mi equipo (ninguno), creó la rama `feature/entrega-2-ajmr` y la clonó en una carpeta vacía para comprobar que se
instala, compila y pasa los tests sin depender de lo que hay en mi computadora.

*Lo que aprendió al consultar los precios:* la base de datos gratuita de Render caduca a los 30 días, antes de
la entrega final. Propuso Neon para la base de datos y Render para la aplicación. También vio que no hace falta
el almacén de archivos que preveía el readme: las fotos solo se usan mientras se lee la carta.

> para que se usa render y neon?

> mmmm pero no para eso tengo neubox?

La IA había propuesto Render y Neon sin explicar para qué sirve cada uno. Al comparar quedó claro: mi plan de
Neubox no ejecuta Node.js ni tiene PostgreSQL, y un VPS suyo cuesta más y tendría que mantenerlo yo.

> Sí, así

Decidido: la aplicación en Render, la base de datos en Neon y Neubox solo para la dirección.

**MY-OPS-02 — Poner MenuYa en internet** (ticket nuevo, no estaba en el readme)

*Qué hizo la IA:* leyó las condiciones de los dos servicios antes de escribir los tests, y de ahí salieron dos
requisitos que no habíamos previsto: en el plan gratis las tablas se crean al arrancar, y Neon corta las
conexiones cuando se duerme. Son 20 tests: 9 fallan porque el servidor aún no entrega las pantallas y 11 ya
pasan, porque vigilan que lo que funciona hoy no se rompa.

> Sí, adelante

*Qué hizo la IA:* el servidor entrega ya las pantallas y la API, con conexión cifrada a la base de datos, un
`Dockerfile` y un `render.yaml` sin ningún valor secreto. Actualizó el readme: ticket nuevo, Neon en lugar del
PostgreSQL de Render, y sin almacén de archivos.

*Lo que encontró al ensayar el contenedor en mi equipo con los límites del plan gratis:*

- No se construía: había excluido los tests del paquete, y un archivo de arranque del framework los menciona.
- Tardaba 47 segundos en despertar. La mitad se iba en encender un programa aparte solo para revisar las tablas;
  ahora lo hace el propio servidor y quedó en unos 25. Probó otra mejora, apenas aportaba y no la dejó.
- Con un certificado falso o sin cifrado, el servidor se niega a conectar, que es lo que debe pasar.
