# Agenda Monorepo

Sistema de agenda con flujo de solicitudes, aprobacion por secretaria y sincronizacion con Google Calendar.

## Resumen
- `apps/backend`: API REST con Express, Prisma, PostgreSQL, JWT y Google Calendar.
- `apps/frontend`: cliente web con React, Vite y Zustand.
- `packages/shared`: tipos y DTOs compartidos.

## Flujo principal
1. Un usuario entra a `/app` o `/request` y revisa slots disponibles.
2. Crea una solicitud sobre un slot libre.
3. La secretaria revisa `/secretary/inbox` y aprueba o rechaza.
4. Si aprueba, el slot pasa a `LOCKED` y se crea el evento en Google Calendar.
5. Si el evento se elimina en Google Calendar, el sistema libera el slot otra vez al sincronizar.

## Funcionalidades actuales

### Usuario
- Calendario de slots con estados `Libre`, `Pendiente` y `Tomado/Agendado`.
- Pantalla `/request` con mini calendario, seleccion por fecha y validaciones de negocio.
- Perfil con datos personales y resumen de solicitudes por estado.
- Restriccion para no crear otra solicitud si ya existe una `PENDING` o una cita `APPROVED` vigente.

### Secretaria / Admin
- Dashboard `/secretary` con calendario mixto y panel Google Calendar.
- Gestion de slots en `/secretary/slots`.
- Inbox de pendientes en `/secretary/inbox`.
- Vista de agendadas en `/secretary/scheduled`, filtrable por fecha con mini calendario.
- Sincronizacion de aprobaciones con Google Calendar.

### Backend
- Job automatico para mantener slots futuros creados.
- Filtro publico que no expone slots con solicitudes activas.
- Validaciones de negocio en backend para pendientes y citas ya agendadas.
- Sincronizacion bidireccional basica con Google:
  - crea eventos al aprobar
  - libera el slot si el evento fue borrado en Google
  - elimina eventos en Google si localmente la cita ya no sigue agendada

## Estructura
```txt
Agenda/
|- apps/
|  |- backend/
|  `- frontend/
|- packages/
|  `- shared/
|- package.json
`- README.md
```

## Requisitos
- Node.js 20+
- npm 10+
- PostgreSQL en ejecucion

## Instalacion
1. Instalar dependencias:

```bash
npm install
```

2. Crear los archivos de entorno:

Windows:

```bash
copy apps\\backend\\.env.example apps\\backend\\.env
copy apps\\frontend\\.env.example apps\\frontend\\.env
```

macOS/Linux:

```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
```

3. Ajustar variables minimas:

Backend `apps/backend/.env`
- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`

Frontend `apps/frontend/.env`

```env
VITE_API_URL=http://localhost:4000/api
```

4. Preparar Prisma:

```bash
npm run prisma:generate --workspace @agenda/backend
npm run prisma:migrate --workspace @agenda/backend
npm run prisma:seed --workspace @agenda/backend
```

5. Levantar apps:

```bash
npm run dev --workspace @agenda/backend
```

En otra terminal:

```bash
npm run dev --workspace @agenda/frontend
```

## URLs locales
- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:4000/health`
- Backend API: `http://localhost:4000/api`
- Callback Google local: `http://localhost:4000/api/google/oauth2callback`

## Seed actual
La seed actual deja el sistema listo para pruebas de flujo:
- usuarios demo para `ADMIN`, `SECRETARY` y `USER`
- servicios de ejemplo, incluyendo `Quiropractica`
- slots futuros solo en estado `OPEN`
- solicitudes de ejemplo solo en estado `PENDING`
- sin citas ya agendadas al arrancar

Despues de correr seed, si vas a probar Google Calendar, debes reconectar Google desde `/secretary` porque los usuarios se regeneran.

## Scripts utiles
Desde la raiz:
- `npm run dev`
- `npm run build`
- `npm run lint`

Desde `apps/backend`:
- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run prisma:generate`
- `npm run prisma:migrate`
- `npm run prisma:seed`

Desde `apps/frontend`:
- `npm run dev`
- `npm run build`
- `npm run lint`

## Verificacion realizada
Comandos verificados en este estado del proyecto:

```bash
npx tsc -p apps/backend/tsconfig.json --noEmit
npx tsc -p apps/frontend/tsconfig.json --noEmit
```

## Hallazgos
- `apps/backend/.env.example` tenia credenciales de Google reales de ejemplo. Se reemplazaron por placeholders.
- `npm run lint --workspace @agenda/frontend` falla porque `eslint` no esta instalado ni configurado en el proyecto.
- Los README internos estaban desactualizados respecto a rutas, seed y flujos nuevos; se actualizaron.

## Documentacion interna
- Backend: `apps/backend/README.md`
- Frontend: `apps/frontend/README.md`
