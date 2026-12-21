# Congreso PROXY 2026

Sistema web desarrollado para la gestión del Congreso PROXY 2026, utilizado en producción con aproximadamente 200 participantes registrados.

## Funcionalidades

- Registro y gestión de participantes.
- Control de pagos y apartados.
- Generación de carnets con códigos QR.
- Gestión de talleres, visitas y asistencias.
- Autenticación y control de acceso por roles.
- Reportes financieros.

## Tecnologías

- Frontend: React, TypeScript, Vite y Tailwind CSS.
- Backend: Node.js y Express.
- Base de datos: PostgreSQL y Prisma.
- Despliegue: Vercel, Render y Supabase.

## Instalación local

Requiere Node.js 20+, npm 10+ y PostgreSQL 15+ o Docker.

```bash
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up -d postgres
```

Configurar las variables de entorno correspondientes antes de continuar.

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
npm run accounts:provision
```

Iniciar el frontend y el backend en terminales independientes.

```bash
npm run dev:backend
npm run dev:frontend
```

- Frontend: http://localhost:5173
- API: http://localhost:4000/api
- Documentación: http://localhost:4000/api/docs

## Pruebas

```bash
npm run verify
npm run test:integration
```
