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
