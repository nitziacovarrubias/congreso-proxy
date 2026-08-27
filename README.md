# Congreso PROXY

Sistema web de producción para registro de participantes, administración de pagos, generación de carnets QR y control de asistencias del Congreso PROXY.

## Requisitos

- Node.js 20 o superior.
- npm 10 o superior.
- PostgreSQL 15 o superior, o Docker para el entorno local.

## Instalación local

1. Instala las dependencias desde la raíz:

   ```bash
   npm run install:all
   ```

2. Crea los archivos de entorno:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Define en `backend/.env` una contraseña administrativa, un NIP y un secreto JWT propios. No uses los valores de ejemplo.

4. Inicia PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

   El contenedor queda disponible únicamente en `127.0.0.1:15432`.

5. Prepara la base de datos:

   ```bash
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   ```

6. Inicia la API y el frontend en terminales separadas:

   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

El frontend se abre en `http://localhost:5173`; la API, en `http://localhost:4000/api`; y la documentación OpenAPI, en `http://localhost:4000/api/docs`.

## Variables de producción

Backend (`backend/.env`):

- `NODE_ENV=production`
- `PORT`: puerto interno de la API.
- `DATABASE_URL`: conexión PostgreSQL con TLS según el proveedor.
- `FRONTEND_ORIGIN`: origen HTTPS exacto del frontend, sin ruta final.
- `JWT_SECRET`: secreto aleatorio de al menos 32 caracteres.
- `ADMIN_SEED_EMAIL`: correo del administrador inicial.
- `ADMIN_SEED_PASSWORD`: contraseña inicial de al menos 10 caracteres.
- `ADMIN_CONFIRMATION_PIN`: NIP administrativo de 4 a 12 caracteres.
- `STORAGE_LOCAL_PATH`: directorio persistente para fondos cargados.
- `TRUST_PROXY=true`: cuando Express se ejecuta detrás de un proxy inverso confiable.

Frontend (`frontend/.env`):

- `VITE_API_URL`: URL pública HTTPS de la API terminada en `/api`.

Las variables `VITE_*` se integran durante el build; cualquier cambio requiere volver a construir el frontend.

## Despliegue

1. Configura PostgreSQL y las variables de entorno.
2. Conserva `backend/storage` en un volumen persistente para no perder los fondos cargados desde Configuración.
3. Ejecuta:

   ```bash
   npm run install:all
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   npm run verify
   ```

4. Inicia la API con:

   ```bash
   npm --prefix backend start
   ```

5. Publica `frontend/dist` en un servidor estático con redirección de rutas desconocidas a `index.html`.

El `seed` crea los paquetes y el administrador en la primera ejecución. En ejecuciones posteriores conserva los precios y fondos modificados desde el panel.

## Operación administrativa

- Acceso: `/admin/login`.
- Registros: búsqueda, filtros PAGADO/NO PAGADO, contacto administrativo por WhatsApp, edición y descarga Excel.
- Pago: cantidad y NIP; al confirmarlo se genera o reactiva el carnet.
- Asistencias: sesiones agrupadas por fecha, escáner QR, folio manual y exportación Excel.
- Configuración: precios vigentes y fondo de carnet por paquete.
- Fondos incluidos: `backend/src/assets/badge-background/`.
- Fondos cargados: `backend/storage/uploads/badge-backgrounds/`.

## Verificación

```bash
npm run verify
npm run test:integration
```

`verify` ejecuta lint, validación de tipos, pruebas unitarias y builds de producción. La prueba de integración crea una PostgreSQL efímera, aplica todas las migraciones y elimina la instancia al terminar.
