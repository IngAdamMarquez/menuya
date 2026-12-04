# MenuYa — instrucciones para el agente

Menús digitales para restaurantes pequeños: el dueño sube una foto de su carta, la IA la convierte en
un menú editable, lo revisa y lo publica con un QR. Especificación completa en `readme.md`.

## Stack

- `backend/`: AdonisJS 7 + TypeScript, Lucid, VineJS, Japa. PostgreSQL 17 (`compose.yaml`).
- `frontend/`: React 19 + Vite 8 + TypeScript, Tailwind, shadcn/ui, Vitest.
- `e2e/`: Playwright. `evals/`: cartas de prueba para medir la extracción.

## Reglas

- **Un ticket por cambio** (ids `MY-xx-nn` del readme, sección 6). Si un cambio no cabe en un ticket,
  para y pregunta.
- **Test primero.** Escribe el test que falla, enséñamelo, y luego el código.
- **La base de datos de los tests no se finge:** los tests de integración van contra PostgreSQL.
- **Nunca llames a la API de Claude en tests ni en la CI.** Usa `MENU_EXTRACTOR=fake`. El adaptador
  real solo se mide con `evals/`, y solo cuando yo lo pida, porque cuesta dinero.
- **Precios siempre en centavos (`integer`).** Nunca `float`.
- **Todo endpoint del panel toma el restaurante de la sesión**, nunca de la URL ni del cuerpo.
- **Frontend:** solo componentes de `components/ui/` (se traen con `npx shadcn@latest add`, no se
  editan a mano). **Ningún color escrito a pelo:** usa los *tokens*.
- **Secretos:** nunca escribas valores en `.env.example`, en el código ni en los commits.
- **Datos de prueba inventados.** Ningún restaurante, persona ni carta reales.

## Comandos

- Base de datos: `docker compose up -d db`
- Backend: `cd backend && npm run dev` · tests: `node ace test`
- Frontend: `cd frontend && npm run dev` · tests: `npm test`
- E2E: `npx playwright test` (desde la raíz, con backend y frontend arriba)
