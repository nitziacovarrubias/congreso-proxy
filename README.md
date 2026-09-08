# Congreso PROXY

Sistema de producción para registro de participantes, control de pagos, generación de carnets QR, actividades, asistencias y reportes financieros del Congreso PROXY.

## Requisitos

- Node.js 20 o superior.
- npm 10 o superior.
- PostgreSQL 15 o superior, o Docker para desarrollo local.

## Instalación local

```bash
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up -d postgres
npm run db:generate
npm run db:deploy
npm run db:seed
npm run accounts:provision
```

Define antes las contraseñas del administrador, de asistencias y la contraseña compartida de los ocho operadores, todas con al menos 10 caracteres. Usa también un `JWT_SECRET` aleatorio de al menos 32 caracteres. En Windows PowerShell puedes ejecutar los mismos comandos con `npm.cmd` si la política de ejecución bloquea `npm.ps1`.

Inicia cada aplicación en una terminal:

```bash
npm run dev:backend
npm run dev:frontend
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api`
- OpenAPI: `http://localhost:4000/api/docs`

## Roles y permisos

| Rol | Acceso |
| --- | --- |
| Administrador general | Todas las secciones, carnets, actividades, finanzas y configuración. |
| Operadores de venta de carnets | Ocho cuentas personales identificadas por número de control, con acceso a registros, edición, pagos, apartados, elección de color y contacto por WhatsApp. No pueden visualizar ni descargar carnets. |
| Operador de asistencias | Consulta de registros, asistencias y escáner. No puede modificar participantes ni pagos. |

Todas las cuentas pueden consultar su nombre, usuario, correo cuando corresponda, teléfono y rol en Perfil. Las acciones financieras y destructivas solicitan nuevamente la contraseña de la cuenta activa.

## Pagos y carnets

- Estados financieros: `NO PAGADO`, `APARTADO` y `PAGADO`.
- Cada abono o pago queda como movimiento inmutable con fecha, hora y cuenta operadora.
- Un movimiento erróneo se anula mediante un contramovimiento y una justificación; no se elimina.
- Al completar el importe pendiente se genera automáticamente el carnet con el color elegido.
- Los diseños fijos están en `backend/src/assets/badge-templates/`.
- Solo el administrador general puede visualizar, descargar, regenerar o revocar carnets.
- Al cambiar de paquete se conserva el precio histórico del registro y se recalculan saldo o crédito según los movimientos existentes.

## Talleres, visitas y asistencias

- Megabyte no incluye actividad.
- Gigabyte permite un taller o una visita.
- Terabyte y Petabyte permiten un taller y una visita.
- Las capacidades son informativas y se pueden sobrepasar.
- El administrador gestiona talleres y visitas; las asignaciones se editan desde el expediente del participante.
- Las asistencias se separan en evento, taller y visita, requieren el nombre del responsable y admiten varias sesiones abiertas simultáneamente.
- Cada pestaña del escáner debe seleccionar explícitamente la sesión donde guardará los accesos.
- Un intento en una actividad no asignada se rechaza y muestra las actividades autorizadas para el participante.

## Variables de entorno

Consulta `backend/.env.example` y `frontend/.env.example`. En producción son esenciales:

- `DATABASE_URL`
- `FRONTEND_ORIGIN`
- `COOKIE_DOMAIN`
- `JWT_SECRET`
- `TRUST_PROXY=true`
- Variables `ADMIN_SEED_*`, `PAYMENT_OPERATORS_PASSWORD` y `ATTENDANCE_OPERATOR_*` para provisionar las cuentas.
- `VITE_API_URL` en Vercel, con la URL HTTPS de Render terminada en `/api`.

`FRONTEND_ORIGIN` acepta varios orígenes separados por coma. Las variables `VITE_*` se incorporan durante el build del frontend y requieren un nuevo despliegue al cambiar.

## Base de datos y cuentas

En una instalación nueva:

```bash
npm run db:deploy
npm run db:seed
npm run accounts:provision
```

En una base de datos existente, crea primero un respaldo, despliega las migraciones y ejecuta `accounts:provision`. El aprovisionamiento actualiza roles, nombres, teléfonos y contraseñas solo cuando se proporcionan variables válidas, y crea el catálogo inicial de actividades. No ejecutes el seed general sobre producción salvo que hayas verificado expresamente sus efectos.

## Verificación

```bash
npm run verify
npm run test:integration
```

`verify` ejecuta lint, validación de tipos, pruebas unitarias y builds de producción. La integración usa una PostgreSQL temporal, aplica todas las migraciones, provisiona las cuentas y elimina la instancia al terminar.
