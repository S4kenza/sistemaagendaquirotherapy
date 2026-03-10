# Backend - Agenda

API REST para autenticacion, slots, solicitudes y sincronizacion con Google Calendar.

## Stack
- Node.js + Express + TypeScript
- Prisma + PostgreSQL
- JWT access/refresh
- Zod
- Google Calendar API

## Estructura
```txt
apps/backend/
|- src/
|  |- app.ts
|  |- main.ts
|  |- jobs/
|  |- middlewares/
|  |- modules/
|  |  |- auth/
|  |  |- google/
|  |  |- requests/
|  |  |- services/
|  |  |- slots/
|  |  `- users/
|  `- docs/openapi.yaml
|- prisma/
|  |- schema.prisma
|  |- migrations/
|  `- seed/seed.ts
|- package.json
`- .env.example
```

## Funcionalidades
- Registro, login, refresh y logout.
- Perfil propio y administracion basica de usuarios.
- Catalogo de servicios.
- Creacion y cancelacion de slots.
- Generacion automatica de slots futuros.
- Solicitudes de cita con estados `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED_BY_USER`.
- Regla de negocio:
  - un slot no acepta solicitudes activas duplicadas
  - un usuario no puede tener mas de una `PENDING`
  - un usuario no puede crear una nueva solicitud si ya tiene una cita `APPROVED` vigente
- Integracion Google Calendar:
  - conectar cuenta por OAuth2
  - listar eventos
  - crear evento al aprobar
  - liberar slot si el evento desaparece en Google
  - borrar evento en Google si localmente la agenda ya no sigue vigente

## Scripts
- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run prisma:generate`
- `npm run prisma:migrate`
- `npm run prisma:studio`
- `npm run prisma:seed`

## Variables de entorno
Archivo base: `apps/backend/.env.example`

```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password@localhost:5432/agenda?schema=public
JWT_ACCESS_SECRET=change_me_access
JWT_REFRESH_SECRET=change_me_refresh
ACCESS_TOKEN_TTL_MIN=15
REFRESH_TOKEN_TTL_DAYS=14
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:4000/api/google/oauth2callback
GOOGLE_CALENDAR_ID=primary
GOOGLE_SCOPES=https://www.googleapis.com/auth/calendar
```

## Arranque local
```bash
npm install
npm run prisma:generate --workspace @agenda/backend
npm run prisma:migrate --workspace @agenda/backend
npm run prisma:seed --workspace @agenda/backend
npm run dev --workspace @agenda/backend
```

Servidor local:
- health: `GET http://localhost:4000/health`
- api: `http://localhost:4000/api`

## Jobs
- `slotSync.job.ts`: al iniciar el backend y luego cada 30 minutos asegura que existan slots futuros segun la regla de generacion automatica.
- `tokenRefresh.job.ts`: logica de refresco/limpieza de tokens segun implementacion actual.

## Endpoints principales

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Users
- `GET /api/users/me`
- `PATCH /api/users/me/profile`
- `GET /api/users`
- `PATCH /api/users/:id`

### Services
- `GET /api/services`
- `POST /api/services`
- `PATCH /api/services/:id`

### Slots
- `GET /api/slots/public`
- `GET /api/slots/calendar`
- `POST /api/slots`
- `PATCH /api/slots/:id/cancel`

### Requests
- `POST /api/requests`
- `GET /api/requests/my`
- `GET /api/requests/inbox`
- `GET /api/requests/scheduled`
- `PATCH /api/requests/:id/approve`
- `PATCH /api/requests/:id/reject`

### Google
- `GET /api/google/connect`
- `GET /api/google/connect-url`
- `GET /api/google/oauth2callback`
- `GET /api/google/events`
- `GET /api/google/status`

## Seed actual
La seed actual esta pensada para pruebas limpias de agenda:
- crea usuarios demo
- crea servicios de ejemplo
- crea slots futuros solo `OPEN`
- crea solicitudes solo `PENDING`
- no deja citas ya aprobadas al inicio

Si corres seed y luego quieres probar Google Calendar, vuelve a conectar Google desde `/secretary` porque cambian los usuarios.

## Notas tecnicas
- `bigint-json.middleware.ts` serializa `bigint` y `Date`.
- `requests.controller.ts` concentra la mayor parte de las reglas de negocio actuales.
- `google.service.ts` contiene la sincronizacion de eventos y espejos (`eventMirror`).
- `src/docs/openapi.yaml` existe como referencia, pero no esta completamente alineado con todos los endpoints actuales.
