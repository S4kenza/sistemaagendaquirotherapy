# Frontend - Agenda

Aplicacion React para usuarios y secretaria/admin conectada al backend de Agenda.

## Stack
- React + TypeScript
- React Router
- Zustand
- Axios
- Vite
- Tailwind CSS v4

## Estructura
```txt
apps/frontend/
|- src/
|  |- app/
|  |- api/
|  |- components/
|  |- constants/
|  |- features/
|  |  |- auth/
|  |  |- calendar/
|  |  |- profile/
|  |  |- requests/
|  |  `- slots/
|  |- guards/
|  |- store/
|  |- styles/
|  |- types/
|  `- utils/
|- package.json
|- .env.example
`- vite.config.ts
```

## Rutas

### Publicas
- `/login`
- `/register`

### Privadas
- `/app`
- `/request`
- `/profile`

### Privadas para `SECRETARY|ADMIN`
- `/secretary`
- `/secretary/slots`
- `/secretary/inbox`
- `/secretary/scheduled`

## Vistas principales

### `/app`
- calendario de usuario
- estados visuales para libres, pendientes y tomados
- acceso directo para solicitar una cita

### `/request`
- mini calendario para elegir fecha
- lista de todos los horarios del dia seleccionado
- panel lateral con resumen del slot
- bloqueo si ya existe solicitud pendiente
- bloqueo si ya existe una cita aprobada vigente

### `/profile`
- formulario de datos personales
- resumen de pendientes, aprobadas y rechazadas
- tarjeta destacada para la cita aprobada

### `/secretary`
- dashboard principal de secretaria
- calendario combinado con slots y eventos
- panel de conexion Google Calendar
- resumen del dia filtrado por fecha seleccionada

### `/secretary/slots`
- gestion de slots
- lista agrupada por dia
- estados libres, pendientes y agendados
- control de `Ver mas` por fecha

### `/secretary/inbox`
- revision de solicitudes pendientes
- aprobacion y rechazo
- dependencia de Google Calendar conectado

### `/secretary/scheduled`
- agendas aprobadas
- mini calendario para filtrar por fecha
- tarjetas con usuario, horario y motivo

## Cliente API
Base URL: `VITE_API_URL`

`src/api/client.ts`
- agrega `Authorization: Bearer <token>`
- intenta refresh ante `401`
- reintenta la request original si el refresh funciona
- limpia la sesion si el refresh falla

Modulos principales:
- `src/api/auth.api.ts`
- `src/api/google.api.ts`
- `src/api/requests.api.ts`
- `src/api/services.api.ts`
- `src/api/slots.api.ts`

## Estado y guards
- `src/store/auth.store.ts`: sesion persistida
- `src/guards/AuthGuard.tsx`: protege rutas privadas
- `src/guards/RoleGuard.tsx`: restringe rutas de secretaria/admin

## Variables de entorno
Archivo: `apps/frontend/.env.example`

```env
VITE_API_URL=http://localhost:4000/api
```

## Scripts
- `npm run dev`
- `npm run build`
- `npm run lint`

Desde la raiz:
- `npm run dev --workspace @agenda/frontend`
- `npm run build --workspace @agenda/frontend`

## Arranque local
```bash
npm install
copy apps\\frontend\\.env.example apps\\frontend\\.env
npm run dev --workspace @agenda/frontend
```

## Tipos
- contratos principales en `src/types/api.types.ts`
- IDs del backend se manejan como `string`
- `AppointmentRequest` ya contempla `eventMirror` para Google

## Notas
- El script `npm run lint` hoy falla porque `eslint` no esta instalado en el proyecto.
- La UI depende de que `VITE_API_URL` apunte al backend con `/api`.
- El flujo de secretaria asume que Google Calendar este conectado para aprobar o rechazar solicitudes.
