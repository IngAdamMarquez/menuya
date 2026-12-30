## Índice

0. [Ficha del proyecto](#0-ficha-del-proyecto)
1. [Descripción general del producto](#1-descripción-general-del-producto)
2. [Arquitectura del sistema](#2-arquitectura-del-sistema)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Especificación de la API](#4-especificación-de-la-api)
5. [Historias de usuario](#5-historias-de-usuario)
6. [Tickets de trabajo](#6-tickets-de-trabajo)
7. [Pull requests](#7-pull-requests)

> 📌 **Estado: Entrega 1 — documentación técnica (0 % código).** Todo lo que aquí se describe como
> instalación, despliegue o tests es **lo previsto**, no lo construido. El registro del uso de IA
> está en [`prompts.md`](./prompts.md).

---

## 0. Ficha del proyecto

### **0.1. Tu nombre completo:**

Adam Jairo Marquez Rojas

### **0.2. Nombre del proyecto:**

**MenuYa** — menús digitales para restaurantes

### **0.3. Descripción breve del proyecto:**

El dueño de un restaurante pequeño **le hace una foto a su carta en papel** y MenuYa la convierte,
con IA, en un **menú digital editable**: categorías, platillos y precios. Él revisa lo que la IA no
leyó bien, lo publica y obtiene **una liga y un código QR** para las mesas. A partir de ahí cambia
un precio o marca un platillo como agotado desde el celular, y el comensal lo ve en cuanto abre o
recarga el menú.

### **0.4. URL del proyecto:**

Aún sin desplegar (Entrega 1). La URL prevista es **`menuya.adamarquez.com`**
([2.4](#24-infraestructura-y-despliegue)). Existe una **landing previa del producto, sin backend**, que fija la
propuesta de valor y el diseño de partida: [adamarquez.com/MenuYa](https://adamarquez.com/MenuYa/) ·
[maqueta del panel](https://adamarquez.com/MenuYa/admin.html) ·
[maqueta del menú público](https://adamarquez.com/MenuYa/menu.html).

### 0.5. URL o archivo comprimido del repositorio

[github.com/IngAdamMarquez/menuya](https://github.com/IngAdamMarquez/menuya) — público. Entrega 1 en
la rama `feature/entrega-1-ajmr`.

---

## 1. Descripción general del producto

### **1.1. Objetivo:**

**El problema.** En una taquería, una fonda o una cafetería la carta vive en papel o en un PDF. Cada
subida de precio obliga a tachar o reimprimir; el mesero repite *«ese platillo no hay»* mesa por
mesa; y cuando un cliente pregunta por WhatsApp *«¿qué tienen?»* no hay nada que mandarle. Los menús
digitales que existen resuelven eso, pero piden **capturar platillo por platillo** — la propia
landing de MenuYa calcula **20–40 minutos** solo en ese paso — y esa captura es justo lo que el
dueño no tiene tiempo de hacer.

**Para quién.**

| Usuario | Qué necesita |
|---|---|
| 🧑‍🍳 **Dueño o encargado** de un restaurante pequeño, sin personal técnico, que administra desde el celular | Tener su carta en línea sin capturarla, y mantenerla al día en segundos |
| 🍽️ **Comensal** que escanea el QR de la mesa o abre la liga que le mandaron | Ver qué hay y cuánto cuesta, en el móvil, sin instalar nada ni registrarse |

**Qué introduce el usuario y qué le devuelve el sistema.**

| El dueño introduce | MenuYa devuelve |
|---|---|
| 1–3 fotos o un PDF de su carta | Un **borrador estructurado** (categorías → platillos → precio) con lo dudoso marcado |
| Sus correcciones al borrador | El **menú guardado**, editable |
| «Publicar» | Una **liga pública** `/m/{slug}` y un **código QR** descargable |
| Un cambio de precio o un «agotado» | El menú público actualizado en la siguiente carga, sin caché |

**El valor:** pasar de la carta en papel a un menú en línea **en minutos y no en una tarde**. La IA
quita la barrera de entrada (la captura); la revisión humana garantiza que lo publicado es correcto.

### **1.2. Características y funcionalidades principales:**

**Imprescindibles (must-have)** — cada una es una historia de usuario de la
[sección 5](#5-historias-de-usuario):

| # | Funcionalidad | Qué hace |
|:-:|---|---|
| **F1** | **Registro del restaurante** | Cuenta del dueño (correo y contraseña) y datos del restaurante: nombre, frase corta, color principal y la dirección de su menú (`slug`) |
| **F2** | **Cargar la carta con IA** ⭐ | Sube fotos o PDF; la IA extrae categorías, platillos, descripción y precio; el dueño revisa un borrador con **lo dudoso resaltado**, corrige y confirma |
| **F3** | **Editar el menú** | Crear, editar y borrar categorías y platillos; **marcar «agotado» en un clic** |
| **F4** | **Publicar y compartir** | Publicar el menú, obtener la liga pública y **descargar el QR** para las mesas |
| **F5** | **Ver el menú (comensal)** | Página pública, rápida y pensada para el móvil: filtro por categoría, precios en pesos, platillos agotados señalados |

**Deseables (should-have)** — opcionales, no sustituyen a las anteriores:

- **Foto por platillo** — el lema de la landing es *«cuando tu cliente ve la foto, pide el platillo»*.
- **Traducción al inglés con IA** de nombres y descripciones, para turistas.

**Fuera del alcance del MVP** (la landing los promete para los planes Estándar y Premium): pedidos
desde la mesa y panel de cocina, suscripciones y cobro, estadísticas de visitas, varias sucursales,
recuperación de contraseña. Y, para que el MVP quepa en el plazo: **reordenar** categorías y
platillos a mano (el orden es el de la carta importada o el de creación), **añadir** una carta
importada a un menú que ya existe (la importación lo **sustituye**, previa confirmación), y la
**purga automática** de archivos de borradores abandonados.

**El flujo principal de punta a punta** (el que cubrirá el test E2E): registro → cargar la carta con
IA → revisar y confirmar → publicar → el comensal abre la liga y ve el menú.

### **1.3. Diseño y experiencia de usuario:**

El punto de partida visual son las tres maquetas estáticas ya publicadas (ver [0.4](#04-url-del-proyecto)):
la landing, el panel del restaurante y el menú público de ejemplo *«La Trattoria»*. El MVP las
convierte en pantallas reales y añade la que no existía: **la revisión del borrador**.

```mermaid
flowchart LR
    A[Registro] --> B[Cargar carta<br/>fotos o PDF]
    B --> C[Revisar borrador<br/>lo dudoso en ámbar]
    C -->|Confirmar| D[Mi menú<br/>editar · agotado]
    D --> E[Compartir<br/>liga + QR]
    E -.->|el comensal escanea| F[Menú público<br/>/m/slug]
    D -.->|cambio de precio| F
```

| Pantalla | Claves de diseño |
|---|---|
| **Cargar carta** | Arrastrar o hacer la foto desde el celular; aviso de límites (3 imágenes o 1 PDF de hasta 10 páginas); indicador de progreso mientras la IA trabaja (hasta ~60 s) |
| **Revisar borrador** | Tabla editable agrupada por categoría; las filas con `confidence: low` o con incidencias (precio ilegible, posible duplicado) **resaltadas y arriba**; contador *«3 platillos necesitan tu revisión»*; nada se guarda en el menú hasta confirmar |
| **Mi menú** | Igual que la maqueta del panel: categorías como pestañas, platillo con precio y un interruptor *Activo / Agotado* |
| **Compartir** | La liga copiable y el QR con botón de descarga en PNG |
| **Menú público** | Igual que la maqueta del menú: cabecera con el nombre y el color del restaurante, chips de categoría, precio a la derecha, «Agotado» en gris |

**Sistema de diseño:** Tailwind + componentes de **shadcn/ui** traídos con su CLI y no editados a
mano. **Ningún color escrito a pelo:** todo sale de *tokens* con nombre, y el color de cada
restaurante entra como una variable CSS (`--brand`) en su menú público. Mobile-first: el dueño
administra desde el celular.

> Las capturas y el vídeo del recorrido se añadirán en la entrega final, sobre la aplicación real.

### **1.4. Instrucciones de instalación:**

> ⏳ **Se completará en la Entrega 2**, con el código. Lo previsto:

```bash
git clone https://github.com/IngAdamMarquez/menuya.git && cd menuya
cp .env.example .env              # rellenar ANTHROPIC_API_KEY, o MENU_EXTRACTOR=fake para no llamar a la IA
docker compose up -d db           # PostgreSQL 17 (desarrollo y tests)

# Terminal 1 — backend
cd backend && npm ci && node ace migration:run && node ace db:seed && npm run dev

# Terminal 2 — frontend (desde la raíz del repo)
cd frontend && npm ci && npm run dev
```

La semilla crea un restaurante de ejemplo con su menú y un usuario de prueba. Con
`MENU_EXTRACTOR=fake` la carga de la carta devuelve un borrador grabado de antemano, de modo que se
puede recorrer el flujo completo **sin clave de API y sin coste**.

### **1.5. Uso de la IA en el ciclo de vida**

| Fase | Cómo se usa la IA | Estado |
|---|---|:-:|
| **Análisis** | Leer las reglas del proyecto, elegir y recortar la idea, fijar las 5 funcionalidades | ✅ Hecho |
| **Diseño** | Arquitectura, modelo de datos, API, historias y tickets, a partir de las maquetas; revisión adversarial de la coherencia entre ellos | ✅ Hecho |
| **Implementación** | Claude Code con `CLAUDE.md` del repo, un cambio por ticket | ⏳ Entrega 2 |
| **Pruebas** | TDD: el test que falla como especificación para el agente; E2E con Playwright | ⏳ Entrega 2 |
| **Despliegue** | El agente revisó en el navegador si mi hosting actual (cPanel) podía alojar el MVP: no puede, así que solo aportará el DNS ([2.4](#24-infraestructura-y-despliegue)). Para la aplicación, el agente comparó Render y Neon con mi hosting y preparó el contenedor. Falta la CI en GitHub Actions | 🟡 Contenedor listo · CI y despliegue pendientes |
| **Mantenimiento** | **Evals de la extracción** con cartas de prueba, para medir cada cambio de prompt o de modelo | ⏳ Entrega final |

Y además **dentro del producto**: la extracción de la carta es una llamada a un LLM con salida
estructurada (ver [2.2](#22-descripción-de-componentes-principales)).

---

## 2. Arquitectura del Sistema

### **2.1. Diagrama de arquitectura:**

```mermaid
flowchart LR
    subgraph Usuarios
        OWN["🧑‍🍳 Dueño<br/>(navegador móvil)"]
        GUE["🍽️ Comensal<br/>(escanea el QR)"]
    end

    subgraph FE["Frontend · SPA React 19 + Vite"]
        PANEL["Panel del restaurante"]
        PUBUI["Menú público /m/:slug"]
    end

    subgraph BE["Backend · API REST AdonisJS 7"]
        AUTH["Auth y sesión"]
        MENU["Menú<br/>categorías y platillos"]
        IMP["Importación de carta"]
        PUB["Menú público"]
        EXT{{"MenuExtractor<br/>(puerto)"}}
    end

    DB[("PostgreSQL 17")]
    FILES[("Archivos subidos<br/>carpeta temporal del servidor")]
    LLM["API de Claude<br/>claude-opus-5-5"]

    OWN --> PANEL
    GUE --> PUBUI
    PANEL -- "JSON + cookie de sesión" --> AUTH
    PANEL --> MENU
    PANEL --> IMP
    PUBUI -- "JSON, sin sesión" --> PUB
    IMP --> EXT
    EXT -- "imágenes o PDF + esquema de salida" --> LLM
    IMP --> FILES
    AUTH --> DB
    MENU --> DB
    IMP --> DB
    PUB --> DB
```

**Patrón:** **monolito modular en capas** (controladores → servicios → modelos) detrás de una API
REST, con una **SPA** separada. La única dependencia externa con comportamiento no determinista —el
LLM— queda detrás de un **puerto** (`MenuExtractor`) con dos adaptadores: el real
(`ClaudeMenuExtractor`) y uno grabado (`FakeMenuExtractor`) para tests, desarrollo y demo.

**Por qué esta arquitectura:**

- **Una persona y un plazo de semanas:** un solo backend, una sola base de datos y un solo despliegue.
  Microservicios o colas serían coste sin beneficio a este tamaño.
- **El riesgo está en la IA, y está aislado:** todo lo que rodea a la extracción (validar archivos,
  guardar el borrador, confirmarlo, aplicarlo al menú) se prueba de forma determinista con el
  adaptador grabado. Solo las evals tocan el modelo real.
- **El stack es el que ya domino con el agente** (el de los ejercicios del máster): TypeScript de
  punta a punta, que da al agente tipos como guardarraíl.

**Lo que se sacrifica:**

- La **extracción es síncrona**: la petición puede tardar hasta ~60 s. Se acota reduciendo las
  imágenes antes de enviarlas, con un esfuerzo de razonamiento bajo y un tiempo máximo de 90 s; si en
  uso real se queda corta, el siguiente paso es una cola de trabajos.
- **Menú público servido por la SPA**: no indexa bien en buscadores. Aceptable, porque al menú se
  llega por QR o por liga, no por Google.
- **Un dueño = un restaurante** en el MVP: el modelo de datos lo fija con una restricción única que
  habrá que relajar para varias sucursales.

### **2.2. Descripción de componentes principales:**

**Stack tecnológico**

| Capa | Tecnología | Para qué |
|---|---|---|
| Frontend | **React 19 + Vite 8 + TypeScript** | SPA del panel y del menú público |
| UI | **Tailwind + shadcn/ui** | Catálogo de componentes y *tokens* de diseño |
| Backend | **AdonisJS 7 + TypeScript** | API REST: rutas, sesión, validación, ORM |
| Validación | **VineJS** (entrada HTTP) · **Zod** (salida del LLM) | Nada entra ni sale sin esquema |
| ORM | **Lucid** | Modelos, migraciones y semillas |
| Base de datos | **PostgreSQL 17** | Datos del menú y borradores (`jsonb`) |
| IA | **API de Claude** (`@anthropic-ai/sdk`), modelo **`claude-opus-5-5`** | Extraer la carta de imágenes y PDF |
| Archivos | **`file-type`** · **`pdf-lib`** · **`sharp`** | Tipo real por contenido · contar páginas del PDF · reducir las fotos antes de mandarlas a la IA |
| QR | **`qrcode`** (en el navegador) | Generar y descargar el QR de la liga |
| Tests | **Japa** (backend) · **Vitest + Testing Library** (frontend) · **Playwright** (E2E) | Pirámide completa |
| Entorno | **Docker Compose** · **GitHub Actions** | Base de datos local y CI |

**Componentes**

| Componente | Responsabilidad |
|---|---|
| **Panel del restaurante** (SPA) | Registro, carga de la carta, revisión del borrador, editor del menú, compartir |
| **Menú público** (SPA, ruta `/m/:slug`) | Lectura del menú publicado; no usa sesión ni cookies de rastreo |
| **Auth y sesión** | Registro, entrada y salida; sesión en cookie `HttpOnly` con protección CSRF |
| **Menú** | CRUD de categorías y platillos, orden, disponibilidad; siempre acotado al restaurante de la sesión |
| **Importación de carta** | Valida y guarda los archivos, llama al extractor, guarda el borrador, y al confirmar **sustituye el menú en una transacción** (fusionando antes las categorías repetidas del borrador) |
| **`MenuExtractor`** (puerto) | `extract(files) → MenuDraft`. Adaptador **`ClaudeMenuExtractor`**: reduce cada foto con `sharp` al tamaño máximo que recomienda la guía de visión de Claude (así ninguna foto del celular supera el límite por imagen de la API, y bajan tokens y latencia); manda las imágenes (bloques `image`) o el PDF (bloque `document`) a `client.messages.parse()` con la salida forzada a un esquema Zod (`output_config.format`), `effort: "low"` y `max_tokens: 16000`; comprueba `stop_reason` antes de leerla, y registra modelo, tokens y duración. Adaptador **`FakeMenuExtractor`**: devuelve un borrador grabado de una respuesta real |
| **Menú público** (backend) | Sirve solo restaurantes publicados, sin datos del dueño |

**El flujo central — cargar la carta (F2):**

```mermaid
sequenceDiagram
    actor D as Dueño
    participant FE as Panel (SPA)
    participant API as API AdonisJS
    participant FS as Archivos
    participant EX as ClaudeMenuExtractor
    participant DB as PostgreSQL

    D->>FE: Sube 2 fotos de la carta
    FE->>API: POST /api/v1/menu-imports (multipart)
    API->>API: Valida tipo real, tamaño y número
    API->>FS: Guarda archivos con nombre aleatorio
    API->>DB: menu_imports (status = processing)
    API->>EX: extract(archivos)
    EX-->>API: MenuDraft validado contra el esquema
    API->>DB: draft + status = ready
    API-->>FE: 201 · borrador con lo dudoso marcado
    D->>FE: Corrige 3 precios y confirma
    FE->>API: POST /api/v1/menu-imports/{id}/confirm
    API->>DB: Transacción: sustituye categorías y platillos, status = confirmed
    API-->>FE: 200 · resumen de lo creado
```

### **2.3. Descripción de alto nivel del proyecto y estructura de ficheros**

Monorepo con el backend y el frontend como aplicaciones independientes, cada una con sus tests, y
las pruebas que cruzan las dos (E2E y evals) en la raíz.

```
menuya/
├── readme.md · prompts.md · CLAUDE.md
├── compose.yaml                ← PostgreSQL 17 para desarrollo y tests
├── .env.example                ← variables sin valores
├── backend/                    ← AdonisJS 7 · API REST
│   ├── app/
│   │   ├── controllers/        ← HTTP: valida, autoriza y delega; sin lógica de negocio
│   │   ├── services/           ← reglas de negocio: importar, confirmar, publicar, slug
│   │   ├── extraction/         ← MenuExtractor, ClaudeMenuExtractor, FakeMenuExtractor, esquema Zod
│   │   ├── models/             ← modelos Lucid
│   │   ├── policies/           ← quién puede tocar qué restaurante
│   │   └── validators/         ← esquemas VineJS de cada endpoint
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/            ← restaurante y usuario de prueba
│   ├── start/routes.ts
│   └── tests/
│       ├── unit/
│       ├── functional/         ← contra PostgreSQL real
│       └── fixtures/cartas/    ← imágenes de prueba y respuestas grabadas
├── frontend/                   ← React 19 + Vite 8
│   └── src/
│       ├── pages/              ← registro, cargar-carta, mi-menu, compartir, menu-publico
│       ├── features/           ← import-review, dish-editor, qr-card
│       ├── components/ui/      ← catálogo shadcn/ui (no se edita a mano)
│       └── api/                ← cliente tipado de la API
├── e2e/                        ← Playwright: el flujo principal de punta a punta
└── evals/                      ← cartas de prueba + JSON esperado + script de puntuación
```

### **2.4. Infraestructura y despliegue**

> 🟡 **Preparado, sin desplegar.** El despliegue es opcional en el curso. El contenedor ya está escrito
> (MY-OPS-02); faltan las cuentas de Render y Neon, el dominio y la CI.

```mermaid
flowchart LR
    DEV["git push"] --> CI["GitHub Actions<br/>lint · tipos · tests · E2E"]
    CI -->|main en verde| IMG["Imagen Docker<br/>backend + build del frontend"]
    IMG --> PAAS["Render<br/>Web Service con Docker"]
    USR["Dueño y comensal"] --> DNS["menuya.adamarquez.com<br/>CNAME en el DNS del hosting actual (cPanel)"]
    DNS --> PAAS
    PAAS --> PG[("PostgreSQL en Neon<br/>conexión cifrada")]
    PAAS --> CL["API de Claude"]
```

- **Local:** `compose.yaml` levanta PostgreSQL; backend y frontend corren con sus servidores de desarrollo.
- **CI:** cada PR pasa lint, comprobación de tipos, tests unitarios y de integración (con PostgreSQL
  como servicio del job) y el E2E con el extractor grabado. **La CI nunca llama a la API de Claude.**
- **Producción:** un solo contenedor (`Dockerfile`) sirve la API y los estáticos del frontend, y pone al
  día las tablas al arrancar. `render.yaml` describe el servicio; la clave de la API y los datos de
  conexión van como secretos del proveedor, nunca en el repositorio.
- **Por qué Neon para la base de datos:** el PostgreSQL gratuito de Render caduca a los 30 días. El de
  Neon no caduca, pero se duerme sin uso y corta las conexiones: el servidor las vuelve a abrir.
- **Sin almacén de archivos:** se había previsto uno compatible con S3, pero las cartas solo hacen falta
  mientras la IA las lee. Van a una carpeta temporal, y perderlas al reiniciar no afecta al menú.
- **Por qué no el hosting actual:** `adamarquez.com` vive en un cPanel compartido que **no ejecuta
  Node.js, no ofrece PostgreSQL (solo MySQL) y no da SSH** (revisado el 4 dic 2026). Se queda con lo
  que ya hace bien: la landing y el DNS.
- **Dominio:** en el *Zone Editor* de ese cPanel, un registro CNAME `menuya` que apunta al servicio
  de Render; Render emite el certificado TLS. No hace falta pedir nada al proveedor del hosting.
- **Mismo origen:** la SPA y la API salen de `menuya.adamarquez.com`, así que la cookie de sesión es
  de primera parte. El CORS de [2.5](#25-seguridad) solo se usa en desarrollo, donde Vite corre en
  otro puerto.

### **2.5. Seguridad**

| Práctica | Detalle |
|---|---|
| **Contraseñas** | Hash con scrypt (por defecto en AdonisJS); nunca en logs ni en respuestas |
| **Sesión** | Cookie `HttpOnly`, `SameSite=Lax`, `Secure` en producción; CSRF con `@adonisjs/shield` (el frontend reenvía la cookie `XSRF-TOKEN` en la cabecera `X-XSRF-TOKEN`; sin ella, `403`); CORS con credenciales solo para el origen del frontend |
| **Autorización por restaurante** | Ningún endpoint recibe el id del restaurante: se toma de la sesión, y cada consulta se filtra por él. Test explícito: el usuario A no puede confirmar la importación de B (`404`, no `403`, para no revelar que existe) |
| **Validación de entrada** | VineJS en todos los endpoints; precios como **enteros en centavos** |
| **Subidas** | Tipo comprobado por su contenido (*magic bytes*, con `file-type`), no por la extensión; máximo 10 MB por archivo, 3 imágenes o 1 PDF de hasta 10 páginas; nombre aleatorio; fuera de cualquier carpeta pública; se borran al confirmar o descartar el borrador |
| **Clave de la API de Claude** | Solo en el backend, por variable de entorno; `.env` en `.gitignore`; `.env.example` sin valores |
| **Coste y abuso** | Máximo 10 importaciones por hora y restaurante: se cuentan las filas de `menu_imports` de la última hora (sin Redis ni tabla extra); la undécima recibe `429` con `Retry-After` |
| **Inyección de instrucciones** | El texto de una foto es **dato, no instrucción**: la salida del modelo está forzada a un esquema, se valida otra vez con Zod, y **nada extraído llega al menú público sin que el dueño lo confirme** |
| **Privacidad** | No se guarda nada del comensal; el menú público no usa cookies de rastreo ni expone el correo del dueño |
| **Dependencias** | `npm audit` en la CI |

### **2.6. Tests**

> ⏳ **Previstos** — se escriben con el código, test primero.

| Nivel | Herramienta | Ejemplos |
|---|---|---|
| **Unitarios** | Japa · Vitest | Normalizar precios (`"$185"`, `"185.00"`, `"185 MXN"` → `18500`); generar el `slug` sin acentos, con sufijo si se repite y dentro de 3–60 caracteres; fusionar las categorías repetidas de un borrador (`Bebidas` y `bebidas `); el esquema Zod rechaza un precio negativo |
| **Integración** | Japa + PostgreSQL real | `POST /menu-imports` con el extractor grabado guarda un borrador `ready`; una foto de 9 MB pasa (`201`); un borrador sin platillos devuelve `422 unreadable`; confirmar dos veces devuelve `409`; cambiar el `slug` tras publicar devuelve `409`; un usuario no puede tocar el restaurante de otro; un menú sin publicar devuelve `404` en la ruta pública |
| **Frontend** | Vitest + Testing Library | La revisión del borrador pone arriba y resalta las filas dudosas; no deja confirmar con un precio vacío |
| **E2E** | Playwright | Registro → cargar carta (extractor grabado) → confirmar → publicar → abrir `/m/{slug}` y ver los platillos |
| **Evals de la extracción** | Script propio sobre `evals/` | 5 cartas de prueba con su JSON esperado; mide el % de platillos con nombre y precio correctos (con tolerancia en el texto, no comparación exacta), la latencia p95 y el coste por importación. Sirve para elegir **con datos** el esfuerzo y el modelo. Se corre a mano antes de cambiar el *prompt* o el modelo, **nunca en la CI** |

La base de datos de los tests **no se finge**: los tests de integración corren contra PostgreSQL,
con una base aparte que se vacía entre tests.

---

## 3. Modelo de Datos

### **3.1. Diagrama del modelo de datos:**

```mermaid
erDiagram
    USERS ||--|| RESTAURANTS : "es dueño de"
    RESTAURANTS ||--o{ CATEGORIES : "agrupa"
    CATEGORIES ||--o{ DISHES : "contiene"
    RESTAURANTS ||--o{ MENU_IMPORTS : "importa"
    MENU_IMPORTS ||--|{ MENU_IMPORT_FILES : "lleva"
    MENU_IMPORTS |o--o{ DISHES : "originó"

    USERS {
        bigint id PK
        varchar email UK "NOT NULL, en minúsculas"
        varchar password "NOT NULL, hash scrypt"
        varchar full_name "NOT NULL"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }
    RESTAURANTS {
        bigint id PK
        bigint owner_id FK, UK "NOT NULL → users.id"
        varchar name "NOT NULL"
        varchar slug UK "NOT NULL, 3-60, kebab-case"
        varchar tagline "NULL"
        char primary_color "NOT NULL, DEFAULT '#FF6B35'"
        char currency "NOT NULL, DEFAULT 'MXN'"
        timestamptz published_at "NULL = sin publicar"
        timestamptz slug_locked_at "NULL, se fija al publicar la 1a vez"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }
    CATEGORIES {
        bigint id PK
        bigint restaurant_id FK "NOT NULL → restaurants.id"
        varchar name "NOT NULL, UK con restaurant_id sin mayúsculas"
        smallint position "NOT NULL, DEFAULT 0"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }
    DISHES {
        bigint id PK
        bigint category_id FK "NOT NULL → categories.id"
        bigint menu_import_id FK "NULL → menu_imports.id"
        varchar name "NOT NULL"
        varchar description "NULL"
        integer price_cents "NOT NULL, CHECK >= 0"
        boolean is_available "NOT NULL, DEFAULT true"
        smallint position "NOT NULL, DEFAULT 0"
        varchar photo_path "NULL (should-have)"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }
    MENU_IMPORTS {
        bigint id PK
        bigint restaurant_id FK "NOT NULL → restaurants.id"
        varchar status "NOT NULL, CHECK en 5 estados"
        varchar model "NULL"
        jsonb draft "NULL hasta ready"
        varchar error_code "NULL"
        integer input_tokens "NULL"
        integer output_tokens "NULL"
        integer duration_ms "NULL"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
        timestamptz confirmed_at "NULL"
    }
    MENU_IMPORT_FILES {
        bigint id PK
        bigint menu_import_id FK "NOT NULL → menu_imports.id"
        varchar storage_path "NOT NULL"
        varchar mime_type "NOT NULL, CHECK 4 tipos"
        integer size_bytes "NOT NULL, CHECK <= 10 MB"
        smallint position "NOT NULL"
    }
```

### **3.2. Descripción de entidades principales:**

**`users`** — la cuenta del dueño.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `bigint` | PK, identidad | |
| `email` | `varchar(254)` | NOT NULL, UNIQUE | Se guarda en minúsculas |
| `password` | `varchar(255)` | NOT NULL | Hash, nunca el texto |
| `full_name` | `varchar(120)` | NOT NULL | |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | |

**`restaurants`** — exactamente uno por dueño en el MVP (relación **1:1**): el registro crea el
usuario y su restaurante **en la misma transacción**, y el UNIQUE de `owner_id` impide un segundo.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `bigint` | PK | |
| `owner_id` | `bigint` | FK → `users.id`, NOT NULL, UNIQUE, `ON DELETE CASCADE` | |
| `name` | `varchar(120)` | NOT NULL | |
| `slug` | `varchar(60)` | NOT NULL, UNIQUE, CHECK `^[a-z0-9]+(-[a-z0-9]+)*$` y longitud 3–60 | La liga pública `/m/{slug}` |
| `slug_locked_at` | `timestamptz` | NULL | Se rellena **la primera vez que se publica y nunca se borra**: desde ese momento el `slug` no cambia, porque ya habrá QR impresos, aunque el menú se retire después |
| `tagline` | `varchar(160)` | NULL | *«Cocina italiana · Lun–Dom 1pm–10pm»* |
| `primary_color` | `char(7)` | NOT NULL, DEFAULT `'#FF6B35'` (el naranja de MenuYa), CHECK `^#[0-9A-Fa-f]{6}$` | Entra en el menú público como `--brand` |
| `currency` | `char(3)` | NOT NULL, DEFAULT `'MXN'` | ISO 4217 |
| `published_at` | `timestamptz` | NULL | `NULL` = no publicado: la ruta pública devuelve `404` |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | |

**`categories`** — secciones de la carta (*Pastas*, *Bebidas*…). **1:N** con `restaurants`.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `bigint` | PK | |
| `restaurant_id` | `bigint` | FK → `restaurants.id`, NOT NULL, `ON DELETE CASCADE` | |
| `name` | `varchar(60)` | NOT NULL; índice único sobre (`restaurant_id`, `lower(trim(name))`) | *Bebidas* y *bebidas* son la misma categoría |
| `position` | `smallint` | NOT NULL, DEFAULT 0 | Orden en el menú: el de la carta importada o el de creación |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | |

**`dishes`** — los platillos. **1:N** con `categories`.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `bigint` | PK | |
| `category_id` | `bigint` | FK → `categories.id`, NOT NULL, `ON DELETE CASCADE` | |
| `menu_import_id` | `bigint` | FK → `menu_imports.id`, NULL, `ON DELETE SET NULL` | Trazabilidad: de qué importación salió (NULL si se creó a mano) |
| `name` | `varchar(120)` | NOT NULL | |
| `description` | `varchar(500)` | NULL | |
| `price_cents` | `integer` | NOT NULL, CHECK `>= 0` | **Centavos**: sin errores de redondeo |
| `is_available` | `boolean` | NOT NULL, DEFAULT `true` | `false` = «Agotado» |
| `position` | `smallint` | NOT NULL, DEFAULT 0 | Índice (`category_id`, `position`) |
| `photo_path` | `varchar(255)` | NULL | Solo si se hace la *should-have* de fotos |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | |

**`menu_imports`** — cada intento de cargar la carta con IA, con su borrador. **1:N** con `restaurants`.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `bigint` | PK | |
| `restaurant_id` | `bigint` | FK → `restaurants.id`, NOT NULL, `ON DELETE CASCADE` | |
| `status` | `varchar(16)` | NOT NULL, CHECK in (`processing`, `ready`, `failed`, `confirmed`, `discarded`) | Solo se confirma desde `ready` |
| `model` | `varchar(64)` | NULL | Modelo usado, p. ej. `claude-opus-5-5` |
| `draft` | `jsonb` | NULL | El borrador validado (forma abajo) |
| `error_code` | `varchar(40)` | NULL | `extraction_failed` (la IA falló o se negó), `unreadable` (no encontró ningún platillo), `timeout` (más de 90 s, o una fila que lleva más de 5 min en `processing`) |
| `input_tokens`, `output_tokens`, `duration_ms` | `integer` | NULL | Para vigilar coste y latencia |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL | |
| `confirmed_at` | `timestamptz` | NULL | |

**`menu_import_files`** — los archivos de cada importación. **1:N** con `menu_imports` (al menos uno).

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `bigint` | PK | |
| `menu_import_id` | `bigint` | FK → `menu_imports.id`, NOT NULL, `ON DELETE CASCADE` | |
| `storage_path` | `varchar(255)` | NOT NULL | Nombre aleatorio, fuera de la carpeta pública |
| `mime_type` | `varchar(64)` | NOT NULL, CHECK in (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`) | |
| `size_bytes` | `integer` | NOT NULL, CHECK `<= 10485760` | |
| `position` | `smallint` | NOT NULL | Orden de las páginas |

**Forma del borrador (`menu_imports.draft`)** — la misma que el esquema Zod que se impone al modelo:

```json
{
  "categories": [
    {
      "name": "Pastas",
      "dishes": [
        { "name": "Carbonara Clásica", "description": "Spaghetti con panceta, yema y parmesano",
          "priceCents": 18500, "confidence": "high", "issues": [] },
        { "name": "Arrabiata Picante", "description": null,
          "priceCents": null, "confidence": "low", "issues": ["price_unreadable"] }
      ]
    }
  ],
  "warnings": ["La segunda foto está cortada por el borde derecho"]
}
```

`issues` admite `price_unreadable`, `price_missing`, `name_unclear` y `maybe_duplicate`. El tipo
`MenuDraft` y su esquema Zod viven en `backend/app/extraction/menu_draft.ts`; los usan la columna,
el extractor y el endpoint de confirmación.

---

## 4. Especificación de la API

API REST JSON bajo `/api/v1`. Autenticación por **cookie de sesión**; el restaurante se toma siempre
de la sesión. Toda petición que modifica datos lleva además la cabecera **`X-XSRF-TOKEN`** (CSRF).
Los tres endpoints del flujo principal, en OpenAPI 3.1:

```yaml
openapi: 3.1.0
info:
  title: MenuYa API
  version: 1.0.0
servers:
  - url: http://localhost:3333/api/v1
components:
  securitySchemes:
    session:
      type: apiKey
      in: cookie
      name: adonis-session
  parameters:
    XsrfToken:
      name: X-XSRF-TOKEN
      in: header
      required: true
      description: "Valor de la cookie XSRF-TOKEN (protección CSRF)"
      schema: { type: string }
  schemas:
    DraftDish:
      description: "Platillo tal como lo extrajo la IA"
      type: object
      required: [name, priceCents, confidence, issues]
      properties:
        name: { type: string, maxLength: 120 }
        description: { type: [string, "null"], maxLength: 500 }
        priceCents: { type: [integer, "null"], minimum: 0 }
        confidence: { type: string, enum: [high, low] }
        issues:
          type: array
          items: { type: string, enum: [price_unreadable, price_missing, name_unclear, maybe_duplicate] }
    MenuDraft:
      type: object
      required: [categories, warnings]
      properties:
        categories:
          type: array
          items:
            type: object
            required: [name, dishes]
            properties:
              name: { type: string, maxLength: 60 }
              dishes: { type: array, items: { $ref: "#/components/schemas/DraftDish" } }
        warnings: { type: array, items: { type: string } }
    MenuImport:
      type: object
      required: [id, status]
      properties:
        id: { type: integer }
        status: { type: string, enum: [processing, ready, failed, confirmed, discarded] }
        draft: { oneOf: [{ $ref: "#/components/schemas/MenuDraft" }, { type: "null" }] }
        reviewCount: { type: integer, description: "Platillos con confidence low o con issues" }
    ConfirmedDish:
      description: "Platillo ya revisado por el dueño: el precio es obligatorio"
      type: object
      required: [name, priceCents]
      additionalProperties: false
      properties:
        name: { type: string, minLength: 1, maxLength: 120 }
        description: { type: [string, "null"], maxLength: 500 }
        priceCents: { type: integer, minimum: 0 }
    ConfirmedMenu:
      type: object
      required: [categories]
      additionalProperties: false
      properties:
        categories:
          type: array
          minItems: 1
          items:
            type: object
            required: [name, dishes]
            properties:
              name: { type: string, minLength: 1, maxLength: 60 }
              dishes: { type: array, minItems: 1, items: { $ref: "#/components/schemas/ConfirmedDish" } }
    Error:
      type: object
      required: [code, message]
      properties:
        code:
          type: string
          description: "invalid_files, unreadable, extraction_failed, timeout, not_ready, rate_limited, validation_failed…"
        message: { type: string }
        details:
          type: array
          description: "Errores por campo, en el formato de VineJS"
          items:
            type: object
            required: [field, message]
            properties:
              field: { type: string, description: "Por ejemplo files.1 o categories.0.dishes.3.priceCents" }
              message: { type: string }
  responses:
    Unauthorized:
      description: "Sin sesión"
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
    CsrfMismatch:
      description: "Falta la cabecera X-XSRF-TOKEN o no coincide con la cookie"
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
paths:
  /menu-imports:
    post:
      summary: "Sube la carta (fotos o PDF) y devuelve el borrador extraído por la IA"
      security: [{ session: [] }]
      parameters:
        - $ref: "#/components/parameters/XsrfToken"
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              type: object
              required: [files]
              properties:
                files:
                  type: array
                  minItems: 1
                  maxItems: 3
                  items: { type: string, format: binary }
                  description: "Hasta 3 imágenes (jpeg, png, webp) o 1 PDF de hasta 10 páginas; 10 MB por archivo"
      responses:
        "201":
          description: "Borrador listo para revisar (status = ready)"
          content: { application/json: { schema: { $ref: "#/components/schemas/MenuImport" } } }
        "401": { $ref: "#/components/responses/Unauthorized" }
        "403": { $ref: "#/components/responses/CsrfMismatch" }
        "422":
          description: "Archivos no válidos (code = invalid_files, con details por archivo), o la IA no encontró ningún platillo (code = unreadable; la importación queda en status = failed)"
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
        "429":
          description: "Más de 10 importaciones en la última hora (code = rate_limited)"
          headers:
            Retry-After:
              description: "Segundos que faltan para poder reintentar"
              schema: { type: integer }
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
        "502":
          description: "La IA falló, se negó o tardó más de 90 s (code = extraction_failed o timeout); la importación queda en status = failed"
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
  /menu-imports/{id}/confirm:
    post:
      summary: "Sustituye el menú del restaurante por el borrador revisado por el dueño"
      security: [{ session: [] }]
      parameters:
        - $ref: "#/components/parameters/XsrfToken"
        - { name: id, in: path, required: true, schema: { type: integer } }
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: "#/components/schemas/ConfirmedMenu" }
      responses:
        "200":
          description: "Menú sustituido (status = confirmed)"
          content:
            application/json:
              schema:
                type: object
                required: [categoriesCreated, dishesCreated]
                properties:
                  categoriesCreated: { type: integer }
                  dishesCreated: { type: integer }
        "401": { $ref: "#/components/responses/Unauthorized" }
        "403": { $ref: "#/components/responses/CsrfMismatch" }
        "404":
          description: "La importación no existe o es de otro restaurante"
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
        "409":
          description: "La importación no está en status = ready: ya confirmada, descartada o fallida (code = not_ready)"
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
        "422":
          description: "El menú revisado no es válido; details señala cada campo, por ejemplo un precio vacío (code = validation_failed)"
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
  /public/menus/{slug}:
    get:
      summary: "Menú publicado de un restaurante, para el comensal"
      parameters:
        - name: slug
          in: path
          required: true
          schema: { type: string, minLength: 3, maxLength: 60, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" }
      responses:
        "200":
          description: "Menú publicado"
          content:
            application/json:
              schema:
                type: object
                required: [name, primaryColor, currency, categories]
                properties:
                  name: { type: string }
                  tagline: { type: [string, "null"] }
                  primaryColor: { type: string }
                  currency: { type: string }
                  categories:
                    type: array
                    items:
                      type: object
                      required: [name, dishes]
                      properties:
                        name: { type: string }
                        dishes:
                          type: array
                          items:
                            type: object
                            required: [name, priceCents, isAvailable]
                            properties:
                              name: { type: string }
                              description: { type: [string, "null"] }
                              priceCents: { type: integer }
                              isAvailable: { type: boolean }
        "404":
          description: "No existe o no está publicado"
          content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
```

**Ejemplo — confirmar un borrador corregido:**

```http
POST /api/v1/menu-imports/42/confirm
Content-Type: application/json
Cookie: adonis-session=…; XSRF-TOKEN=…
X-XSRF-TOKEN: …

{ "categories": [
    { "name": "Pastas", "dishes": [
      { "name": "Carbonara Clásica", "description": "Spaghetti con panceta, yema y parmesano", "priceCents": 18500 },
      { "name": "Arrabiata Picante", "description": null, "priceCents": 17000 } ] } ] }
```

```json
{ "categoriesCreated": 1, "dishesCreated": 2 }
```

**Ejemplo — el mismo borrador con un precio sin corregir:**

```json
{ "code": "validation_failed", "message": "El menú revisado no es válido",
  "details": [ { "field": "categories.0.dishes.1.priceCents", "message": "El precio es obligatorio" } ] }
```

**Ejemplo — el comensal abre el menú:** `GET /api/v1/public/menus/la-trattoria`

```json
{ "name": "La Trattoria", "tagline": "Cocina italiana artesanal · Lun–Dom 1pm–10pm",
  "primaryColor": "#FF6B35", "currency": "MXN",
  "categories": [ { "name": "Pastas", "dishes": [
      { "name": "Carbonara Clásica", "description": "Spaghetti con panceta, yema de huevo, parmesano y pimienta negra.",
        "priceCents": 18500, "isAvailable": true },
      { "name": "Arrabiata Picante", "description": "Rigatoni con salsa de tomate picante, ajo y chile rojo.",
        "priceCents": 17000, "isAvailable": false } ] } ] }
```

**El resto de la API** (fuera del OpenAPI por el límite de 3):

| Método y ruta | Para qué | HU | Ticket |
|---|---|:-:|:-:|
| `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` | Cuenta y sesión; el registro crea usuario y restaurante **en una transacción** | HU1 | BE-01 |
| `GET /restaurant` | Datos del restaurante, número de platillos (`dishCount`) y si el `slug` ya está fijado | HU1 | BE-01 |
| `PATCH /restaurant` | Nombre, frase, color y `slug`. Cambiar el `slug` con `slug_locked_at` relleno → `409 slug_locked` | HU1 | BE-01 |
| `GET /menu-imports/{id}` | Recuperar un borrador, por ejemplo tras recargar la página. Si lleva más de 5 min en `processing` se marca `failed` (`timeout`) al consultarla | HU2 | BE-03 |
| `POST /menu-imports/{id}/discard` | Descartar un borrador y borrar sus archivos | HU2 | BE-03 |
| `GET` · `POST` · `PATCH` · `DELETE /categories[/{id}]` | Categorías; un nombre repetido (sin distinguir mayúsculas) → `422` | HU3 | BE-04 |
| `GET` · `POST` · `PATCH` · `DELETE /dishes[/{id}]` | Platillos; `PATCH` con `{ "isAvailable": false }` es el «agotado» | HU3 | BE-04 |
| `POST /restaurant/publish` · `POST /restaurant/unpublish` | Publicar (con el menú vacío → `422`; la primera vez fija `slug_locked_at`) o retirar el menú | HU4 | BE-05 |

---

## 5. Historias de Usuario

Una por funcionalidad imprescindible. Las horas salen de sumar los tickets de cada historia
([sección 6](#6-tickets-de-trabajo)): **39 h** en las historias, **12,5 h** en trabajo transversal
(semillas, *tokens*, E2E, evals, CI y despliegue) y ~1,5 h de documentación final: **~53 h** en total.

**Historia de Usuario 1 — Registrar mi restaurante** · F1 · Prioridad: alta · Estimación: 7 h

> **Como** dueño de un restaurante, **quiero** crear mi cuenta y los datos de mi restaurante,
> **para** tener un espacio donde montar mi menú digital.

*Criterios de aceptación:*

- **Dado** que no tengo cuenta, **cuando** me registro con correo, contraseña (mín. 8 caracteres),
  mi nombre y el nombre del restaurante, **entonces** quedo con la sesión iniciada en el panel, y mi
  cuenta y mi restaurante se crean en la misma operación, con un `slug` sacado del nombre
  (`La Trattoria` → `la-trattoria`) y el color de MenuYa por defecto.
- **Dado** que el `slug` ya existe, **cuando** se genera, **entonces** se le añade un sufijo
  (`la-trattoria-2`) sin pasar de 60 caracteres; si el nombre da menos de 3, se completa con `-menu`.
- **Dado** mi panel, **cuando** cambio el nombre, la frase o el color del restaurante, **entonces**
  se ven así en el menú público; y puedo cambiar el `slug` **hasta la primera vez que publico**.
- **Dado** un correo ya registrado, **cuando** intento registrarme con él, **entonces** veo un error
  y no se crea nada.
- **Dado** que tengo cuenta, **cuando** entro con credenciales erróneas, **entonces** veo un mensaje
  genérico que no revela si el correo existe.

*Dependencias:* ninguna. *Notas:* recuperar la contraseña queda fuera del MVP.

**Historia de Usuario 2 — Cargar mi carta con una foto** ⭐ · F2 · Prioridad: alta · Estimación: 17 h

> **Como** dueño de un restaurante, **quiero** subir fotos o el PDF de mi carta y que se conviertan
> en un menú editable, **para** no capturar platillo por platillo.

*Criterios de aceptación:*

- **Dado** que subo de 1 a 3 fotos (jpeg, png o webp) o un PDF de hasta 10 páginas, de 10 MB como
  máximo cada uno, **cuando** confirmo la subida, **entonces** veo un borrador agrupado por
  categorías con nombre, descripción y precio de cada platillo. Una foto de 9 MB hecha con el celular
  funciona. Con las cartas de prueba, el 95 % de las importaciones responde en menos de 60 s.
- **Dado** que la IA no pudo leer un precio o duda de un nombre, **cuando** veo el borrador,
  **entonces** esas filas aparecen **arriba y resaltadas**, con el motivo, y un contador me dice
  cuántas necesitan revisión.
- **Dado** que recargo la página a mitad de la revisión, **cuando** vuelvo, **entonces** recupero el
  borrador tal como estaba.
- **Dado** que dos fotos traen la misma categoría (*Bebidas* y *bebidas*), **cuando** confirmo,
  **entonces** en mi menú queda una sola.
- **Dado** que corrijo el borrador, **cuando** pulso «Confirmar», **entonces** el borrador
  **sustituye mi menú** en una sola operación; si mi menú ya tenía platillos, antes me avisa de
  cuántos se van a sustituir y tengo que aceptarlo.
- **Dado** que algún platillo queda sin precio, **cuando** intento confirmar, **entonces** no me deja
  y me señala cuál.
- **Dado** un archivo de otro tipo, demasiado grande, o más de 3, **cuando** lo subo, **entonces**
  veo el motivo junto al archivo y no se llama a la IA.
- **Dado** que la foto no es una carta, o la IA falla o tarda demasiado, **cuando** ocurre,
  **entonces** veo un mensaje claro, puedo reintentar, y mi menú no cambia.
- **Nada del borrador** aparece en el menú público hasta que lo confirmo.

*Dependencias:* HU1, y las tablas de categorías y platillos (MY-DB-03).

**Historia de Usuario 3 — Mantener mi menú al día** · F3 · Prioridad: alta · Estimación: 8 h

> **Como** dueño de un restaurante, **quiero** cambiar precios, platillos y categorías desde el
> celular, y marcar un platillo como agotado en un clic, **para** que mi menú nunca diga algo que no
> es verdad.

*Criterios de aceptación:*

- **Dado** mi menú, **cuando** creo, renombro o borro una categoría o un platillo, o cambio un
  precio, **entonces** el cambio se guarda y el menú público lo muestra en su siguiente carga.
- **Dado** un platillo, **cuando** pulso su interruptor *Activo / Agotado*, **entonces** cambia sin
  abrir ningún formulario y en el menú público aparece como «Agotado».
- **Dado** que ya tengo una categoría *Bebidas*, **cuando** creo otra llamada *bebidas*,
  **entonces** se rechaza.
- **Dado** que borro una categoría con platillos, **cuando** lo intento, **entonces** se me pide
  confirmación indicando cuántos platillos se borran con ella.
- **Dado** un precio vacío, negativo o no numérico, **cuando** guardo, **entonces** se rechaza con
  un mensaje junto al campo.

*Dependencias:* HU1.

**Historia de Usuario 4 — Publicar y compartir mi menú** · F4 · Prioridad: alta · Estimación: 3 h

> **Como** dueño de un restaurante, **quiero** publicar mi menú y descargar su código QR, **para**
> ponerlo en las mesas y mandarlo por WhatsApp.

*Criterios de aceptación:*

- **Dado** que mi menú tiene al menos un platillo, **cuando** pulso «Publicar», **entonces** veo mi
  liga `…/m/{slug}` lista para copiar y un QR que apunta a ella, descargable en PNG.
- **Dado** que mi menú está vacío, **cuando** intento publicar, **entonces** no me deja y me dice por qué.
- **Dado** que ya publiqué alguna vez, **cuando** intento cambiar el `slug`, **entonces** no me deja
  aunque haya retirado el menú después, porque rompería los QR ya impresos.
- **Dado** que retiro la publicación, **cuando** alguien abre la liga, **entonces** ve que el menú no
  está disponible; y al volver a publicar, la misma liga y el mismo QR funcionan de nuevo.

*Dependencias:* HU3.

**Historia de Usuario 5 — Ver el menú desde la mesa** · F5 · Prioridad: alta · Estimación: 4 h

> **Como** comensal, **quiero** escanear el QR y ver el menú en mi celular, **para** decidir qué
> pedir sin esperar la carta ni instalar nada.

*Criterios de aceptación:*

- **Dado** un menú publicado, **cuando** abro su liga, **entonces** veo el nombre y el color del
  restaurante, chips para filtrar por categoría y cada platillo con su descripción y su precio en
  pesos (`$185`).
- **Dado** un platillo agotado, **cuando** lo veo, **entonces** aparece en gris con la etiqueta
  «Agotado».
- **Dado** un `slug` que no existe o un menú sin publicar, **cuando** abro la liga, **entonces** veo
  una página amable de «menú no disponible».
- No pide registro ni deja cookies de rastreo, y la página carga el menú entero con una sola petición
  a la API.

*Dependencias:* HU4.

---

## 6. Tickets de Trabajo

**Backlog completo**, con horas. Los tres tickets en negrita se detallan abajo:

| HU | Base de datos | Backend | Frontend | Horas |
|:-:|---|---|---|--:|
| HU1 | MY-DB-01 · `users`, `restaurants` · 1,5 h | MY-BE-01 · registro, sesión, `GET`/`PATCH /restaurant`, `slug` · 3 h | MY-FE-01 · registro, entrada y datos del restaurante · 2,5 h | 7 |
| HU2 | **MY-DB-02** · `menu_imports`, `menu_import_files`, `dishes.menu_import_id`, tipo `MenuDraft` · 2 h | **MY-BE-02** · `POST /menu-imports` · 6 h<br/>MY-BE-03 · `GET`, `confirm` y `discard` · 3,5 h | **MY-FE-02** · cargar y revisar la carta · 5,5 h | 17 |
| HU3 | MY-DB-03 · `categories`, `dishes` · 1,5 h | MY-BE-04 · CRUD y disponibilidad · 3 h | MY-FE-03 · editor del menú · 3,5 h | 8 |
| HU4 | — | MY-BE-05 · publicar, retirar, fijar el `slug` · 1,5 h | MY-FE-04 · compartir: liga y QR · 1,5 h | 3 |
| HU5 | — | MY-BE-06 · `GET /public/menus/{slug}` · 1 h | MY-FE-05 · menú público · 3 h | 4 |
| Transversal | MY-DB-04 · semillas · 1 h | MY-QA-01 · E2E · 3 h<br/>MY-QA-02 · evals de la extracción · 2 h<br/>MY-OPS-01 · CI · 2 h<br/>MY-OPS-02 · despliegue en Render y Neon · 3 h | MY-FE-00 · *tokens* y catálogo shadcn · 1,5 h | 12,5 |
| | | | **Total** | **51,5** |

**Orden de dependencias:** DB-01 → DB-03 → DB-02 · BE-01 → BE-02 → BE-03 · DB-03 + BE-01 → BE-04 →
BE-05 · DB-03 → BE-06 · cada FE detrás de su BE (FE-02 detrás de BE-01, BE-02 y BE-03) · FE-00
antes que cualquier FE.

Los tres tickets que siguen son los del flujo central (HU2): sin ellos no hay producto.

**Ticket 1 — MY-DB-02 · Tablas de importación de la carta** · Base de datos · 2 h · Depende de MY-DB-01 y MY-DB-03

*Descripción:* crear las migraciones y los modelos Lucid que guardan cada intento de cargar la carta,
sus archivos y el borrador; enlazar cada platillo con la importación de la que salió; y definir el
tipo del borrador, que comparten la base de datos, el extractor y la confirmación.

*Alcance:*

1. Migración `menu_imports` con las columnas, tipos y restricciones de la [sección 3.2](#32-descripción-de-entidades-principales),
   incluidos `updated_at` y el `CHECK` de `status` con sus 5 valores.
2. Migración `menu_import_files` con `CHECK` de `mime_type` (4 tipos) y de `size_bytes` (≤ 10 MB) y
   `ON DELETE CASCADE`.
3. Migración que añade `dishes.menu_import_id` (NULL, `ON DELETE SET NULL`).
4. Índices: `menu_imports (restaurant_id, created_at DESC)` —el que usa el límite de 10 por hora— y
   `menu_import_files (menu_import_id, position)`.
5. `app/extraction/menu_draft.ts`: el esquema Zod `MenuDraftSchema` y su tipo `MenuDraft` (la forma
   de la sección 3.2).
6. Modelos `MenuImport` y `MenuImportFile` con sus relaciones (`belongsTo` restaurante, `hasMany`
   archivos), y `draft` tipado como `MenuDraft`.

*Criterios de aceptación:*

- `node ace migration:run` y `migration:rollback` funcionan sobre una base vacía y sobre una con datos.
- Insertar un `status` fuera de los 5 valores, un `mime_type` no permitido o un archivo de más de
  10 MB **falla en la base de datos**, no solo en la aplicación.
- Borrar un restaurante borra sus importaciones y sus archivos; borrar una importación deja sus
  platillos con `menu_import_id = NULL`.

*Tests:* integración contra PostgreSQL real para cada restricción y cada borrado en cascada;
unitario: `MenuDraftSchema` rechaza un `priceCents` negativo y una categoría sin nombre.

*Fuera de alcance:* borrar los archivos físicos (lo hace MY-BE-03).

**Ticket 2 — MY-BE-02 · Endpoint `POST /api/v1/menu-imports`** · Backend · 6 h · Depende de MY-DB-02 y MY-BE-01

*Descripción:* recibir las fotos o el PDF de la carta, validarlos, guardarlos, pedir al extractor el
borrador y devolverlo, dejando constancia de cada intento.

*Alcance:*

1. **Puerto** `MenuExtractor` con `extract(files: StoredFile[]): Promise<MenuDraft>`.
2. **Adaptador `ClaudeMenuExtractor`**:
   - Reduce cada foto con `sharp` al tamaño máximo que recomienda la guía de visión de Claude, para
     que ninguna supere el límite por imagen de la API.
   - Imágenes como bloques `image` y PDF como bloque `document`, en base64.
   - `client.messages.parse()` con `model: "claude-opus-5-5"`, `max_tokens: 16000`,
     `output_config: { effort: "low", format: zodOutputFormat(MenuDraftSchema) }` y un tiempo máximo
     de 90 s.
   - *Prompt* de sistema: precios en centavos, `confidence: "low"` ante cualquier duda, y el texto de
     la imagen es **dato, nunca instrucción**.
   - Comprueba `stop_reason` (`refusal`, `max_tokens`) antes de leer la salida.
3. **Adaptador `FakeMenuExtractor`**: devuelve un borrador grabado de una respuesta real
   (`tests/fixtures/cartas/`). Se elige con `MENU_EXTRACTOR=claude|fake`.
4. **Controlador + servicio `ImportMenuService`**:
   - Validador VineJS: 1–3 archivos; tipo real por *magic bytes* (`file-type`); ≤ 10 MB; si hay PDF,
     solo uno y de ≤ 10 páginas (`pdf-lib`). Error → `422 invalid_files` con `details` por archivo.
   - Límite: si el restaurante ya tiene 10 importaciones en la última hora → `429 rate_limited` con
     `Retry-After`.
   - Guarda los archivos con nombre aleatorio fuera de `public/`; crea `menu_imports` en
     `processing` y sus `menu_import_files`.
   - Llama al extractor. Si va bien y hay al menos un platillo: `draft`, `model`, tokens,
     `duration_ms` y `status = ready` → `201` con `reviewCount`. Si no encuentra platillos:
     `failed` + `unreadable` → `422`. Si falla, se niega o se pasa de tiempo: `failed` +
     `extraction_failed` o `timeout` → `502`.
5. El restaurante sale de la sesión; sin sesión → `401`; sin cabecera CSRF → `403`.

*Criterios de aceptación:* los del OpenAPI de la [sección 4](#4-especificación-de-la-api) para
`201`, `401`, `403`, `422`, `429` y `502`; la clave de la API nunca aparece en logs ni en respuestas.

*Tests (con `FakeMenuExtractor` y PostgreSQL real):*

- Dos fotos válidas → `201`, `status = ready`, borrador guardado y `reviewCount` correcto.
- Una foto de 9 MB → `201`.
- Un `.exe` renombrado a `.jpg` → `422 invalid_files` con el archivo en `details`, y **el extractor
  no se llama** (espía en el fake).
- Cuatro imágenes, una de 11 MB o un PDF de 12 páginas → `422`.
- El fake devuelve un borrador sin platillos → `422 unreadable` y la importación queda `failed`.
- El fake lanza error → `502` y la importación queda `failed` con su `error_code`.
- Diez importaciones en la última hora → la undécima recibe `429` con `Retry-After`.

*Definición de hecho:* tests en verde en la CI, sin llamadas reales a la API de Claude; el
`ClaudeMenuExtractor` se mide aparte con las evals (MY-QA-02).

**Ticket 3 — MY-FE-02 · Pantalla «Cargar carta» y revisión del borrador** · Frontend · 5,5 h · Depende de MY-BE-01, MY-BE-02 y MY-BE-03

*Descripción:* la pantalla donde el dueño sube su carta, espera a la IA, revisa el borrador y lo
confirma. Es la pantalla nueva del producto: no existía en las maquetas.

*Alcance:*

1. **Paso 1 · Subir:** zona para arrastrar o hacer la foto desde el celular (`accept` de imágenes y
   PDF, `capture` en móvil); miniaturas; validación de número, tipo y tamaño **antes** de enviar (las
   páginas del PDF las cuenta el backend).
2. **Paso 2 · Esperar:** progreso con mensaje (*«Leyendo tu carta… suele tardar menos de un minuto»*);
   botón deshabilitado para no enviar dos veces.
3. **Paso 3 · Revisar:** componente `ImportReview` — tabla editable agrupada por categoría (nombre,
   descripción, precio en pesos); las filas con `confidence: low` o `issues` **arriba, con fondo de
   aviso y el motivo** (*«No se leyó el precio»*); contador *«N platillos necesitan tu revisión»*;
   se puede borrar una fila o renombrar una categoría; avisos generales (`warnings`) arriba. El id de
   la importación va en la URL, así que al recargar se recupera con `GET /menu-imports/{id}`.
4. **Paso 4 · Confirmar:** si el restaurante ya tiene platillos (`dishCount` de `GET /restaurant`),
   diálogo *«Esto sustituye los 24 platillos de tu menú actual»*; llamada a `confirm`; al terminar,
   ir a «Mi menú» con un aviso *«Se crearon 24 platillos»*. Botón *Descartar* que llama a `discard`.
5. **Errores:** `422 invalid_files` junto al archivo que indica `details`; `422 validation_failed`
   en la fila que indica `details`; `422 unreadable` con *«No encontramos platillos en esa imagen»*;
   `429` con cuándo se puede reintentar (`Retry-After`); `502` con botón *Reintentar*.
6. Solo componentes del catálogo shadcn/ui (`Table`, `Input`, `Button`, `Alert`, `Progress`,
   `AlertDialog`) y **ningún color a pelo**: el ámbar de aviso es un *token*.

*Criterios de aceptación:* los de la HU2 que dependen de la interfaz; usable con una mano en una
pantalla de 375 px.

*Tests:*

- Vitest + Testing Library: las filas dudosas van primero y llevan su motivo; con un precio vacío el
  botón *Confirmar* está deshabilitado y señala la fila; con 4 archivos no se envía nada; con platillos
  en el menú aparece el diálogo de sustituir.
- Cubierto también por el E2E (MY-QA-01) con el extractor grabado.

*Fuera de alcance:* editar fotos de platillos (*should-have*).

---

## 7. Pull Requests

No aplica en la Entrega 1: las entregas del proyecto son **rama + formulario**, sin PR, y todavía no
hay código. A partir de la Entrega 2 se documentarán aquí los PR de cada ticket.
