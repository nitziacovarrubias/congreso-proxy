const sessionSecurity = [{ sessionCookie: [] }];

const pathId = {
    in: "path",
    name: "id",
    required: true,
    schema: { type: "string" },
};

const registrationId = {
    in: "path",
    name: "registrationId",
    required: true,
    schema: { type: "string" },
};

export const openApiDocument = {
    openapi: "3.1.0",
    info: {
        title: "Congreso PROXY API",
        version: "3.0.0",
        description: "API REST para registros, pagos, carnets, actividades, asistencias, finanzas y control de accesos.",
    },
    servers: [{ url: "http://localhost:4000", description: "Desarrollo local" }],
    components: {
        securitySchemes: {
            sessionCookie: { type: "apiKey", in: "cookie", name: "proxy_admin_session" },
        },
    },
    tags: [
        { name: "Público" },
        { name: "Autenticación" },
        { name: "Registros" },
        { name: "Pagos" },
        { name: "Carnets" },
        { name: "Actividades" },
        { name: "Asistencias" },
        { name: "Finanzas" },
        { name: "Configuración" },
        { name: "Usuarios" },
    ],
    paths: {
        "/api/health": {
            get: { summary: "Estado del servicio", responses: { "200": { description: "Servicio disponible" } } },
        },
        "/api/public/event": {
            get: { tags: ["Público"], summary: "Consultar el evento activo", responses: { "200": { description: "Evento" } } },
        },
        "/api/public/packages": {
            get: { tags: ["Público"], summary: "Consultar los paquetes activos", responses: { "200": { description: "Paquetes" } } },
        },
        "/api/public/registrations": {
            post: {
                tags: ["Público"],
                summary: "Crear un registro público",
                parameters: [
                    { in: "header", name: "Idempotency-Key", schema: { type: "string" } },
                    { in: "header", name: "X-Registration-Token", schema: { type: "string" } },
                ],
                responses: { "201": { description: "Registro creado" }, "409": { description: "Registro existente o posible duplicado" } },
            },
        },
        "/api/public/registrations/current": {
            get: {
                tags: ["Público"],
                summary: "Consultar el registro asociado al navegador",
                parameters: [{ in: "header", name: "X-Registration-Token", required: true, schema: { type: "string" } }],
                responses: { "200": { description: "Registro vigente" }, "404": { description: "Registro no encontrado" } },
            },
        },
        "/api/admin/auth/login": {
            post: { tags: ["Autenticación"], summary: "Iniciar sesión con número de control o correo", responses: { "200": { description: "Sesión creada" } } },
        },
        "/api/admin/auth/me": {
            get: { tags: ["Autenticación"], summary: "Consultar el perfil, rol y permisos", security: sessionSecurity, responses: { "200": { description: "Cuenta activa" } } },
        },
        "/api/admin/auth/logout": {
            post: { tags: ["Autenticación"], summary: "Cerrar sesión", security: sessionSecurity, responses: { "200": { description: "Sesión cerrada" } } },
        },
        "/api/admin/auth/confirm-action": {
            post: { tags: ["Autenticación"], summary: "Autorizar una acción volviendo a ingresar la contraseña", security: sessionSecurity, responses: { "200": { description: "Autorización de un solo uso" } } },
        },
        "/api/admin/registrations": {
            get: { tags: ["Registros"], summary: "Listar registros", security: sessionSecurity, responses: { "200": { description: "Registros paginados" } } },
            post: { tags: ["Registros"], summary: "Crear un registro manual", security: sessionSecurity, responses: { "201": { description: "Registro creado" } } },
        },
        "/api/admin/registrations/export": {
            get: { tags: ["Registros"], summary: "Exportar registros en Excel", security: sessionSecurity, responses: { "200": { description: "Archivo XLSX" } } },
        },
        "/api/admin/registrations/package-summary": {
            get: { tags: ["Registros"], summary: "Consultar contadores por paquete", security: sessionSecurity, responses: { "200": { description: "Resumen" } } },
        },
        "/api/admin/registrations/{id}": {
            get: { tags: ["Registros"], summary: "Consultar un expediente", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Expediente" } } },
            patch: { tags: ["Registros"], summary: "Actualizar participante, paquete, color o actividades", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Registro actualizado" } } },
            delete: { tags: ["Registros"], summary: "Eliminar un registro de forma lógica", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Registro eliminado" } } },
        },
        "/api/admin/registrations/{id}/payments": {
            post: { tags: ["Pagos"], summary: "Registrar un abono o liquidación", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Movimiento registrado" } } },
        },
        "/api/admin/registrations/{id}/payments/{paymentId}/void": {
            post: { tags: ["Pagos"], summary: "Anular un movimiento mediante un contramovimiento", security: sessionSecurity, parameters: [pathId, { ...pathId, name: "paymentId" }], responses: { "200": { description: "Movimiento anulado" } } },
        },
        "/api/admin/registrations/{id}/cancel-reservation": {
            post: { tags: ["Pagos"], summary: "Cancelar un apartado y registrar su ajuste", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Apartado cancelado" } } },
        },
        "/api/admin/activities": {
            get: { tags: ["Actividades"], summary: "Listar talleres y visitas", security: sessionSecurity, responses: { "200": { description: "Actividades" } } },
        },
        "/api/admin/activities/{type}": {
            post: { tags: ["Actividades"], summary: "Crear un taller o visita", security: sessionSecurity, parameters: [{ ...pathId, name: "type" }], responses: { "201": { description: "Actividad creada" } } },
        },
        "/api/admin/activities/{id}": {
            patch: { tags: ["Actividades"], summary: "Actualizar una actividad", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Actividad actualizada" } } },
        },
        "/api/admin/attendance-sessions": {
            get: { tags: ["Asistencias"], summary: "Listar sesiones por tipo y fecha", security: sessionSecurity, responses: { "200": { description: "Sesiones" } } },
            post: { tags: ["Asistencias"], summary: "Abrir una sesión con responsable", security: sessionSecurity, responses: { "201": { description: "Sesión abierta" } } },
        },
        "/api/admin/attendance-sessions/{id}/scan": {
            post: { tags: ["Asistencias"], summary: "Registrar un QR, folio o participante seleccionado por nombre", security: sessionSecurity, parameters: [pathId],
                requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: {
                    qrToken: { type: "string" }, folio: { type: "string" }, registrationId: { type: "string" }, source: { type: "string", enum: ["QR_CAMERA", "MANUAL"] },
                }, description: "Enviar solo uno de qrToken, folio o registrationId. Folio y registrationId requieren source MANUAL." } } } },
                responses: { "201": { description: "Asistencia registrada" }, "200": { description: "Asistencia existente" }, "403": { description: "Participante no autorizado para la actividad" }, "404": { description: "Asistencia eliminada o inexistente" }, "409": { description: "Asistencia cerrada" } } },
        },
        "/api/admin/attendance-sessions/{id}": {
            get: { tags: ["Asistencias"], summary: "Consultar una asistencia visible", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Asistencia" }, "404": { description: "Eliminada o inexistente" } } },
            patch: { tags: ["Asistencias"], summary: "Editar nombre, descripción, responsable y actividad (actividad solo sin registros)", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Asistencia actualizada" }, "409": { description: "No puede cambiar la actividad porque existen registros" } } },
            delete: { tags: ["Asistencias"], summary: "Eliminar lógicamente una asistencia (SUPER_ADMIN y contraseña)", security: sessionSecurity, parameters: [pathId,
                { in: "header", name: "x-action-authorization", required: true, schema: { type: "string" }, description: "Autorización de un solo uso para DELETE_ATTENDANCE_SESSION y este id" }],
                responses: { "200": { description: "Asistencia oculta; historial conservado" }, "403": { description: "Solo administrador general con autorización vigente" } } },
        },
        "/api/admin/attendance-sessions/{id}/participants": {
            get: { tags: ["Asistencias"], summary: "Buscar participantes elegibles de la sesión para registro manual (SCANNER_USE)", security: sessionSecurity, parameters: [pathId,
                { in: "query", name: "q", schema: { type: "string", maxLength: 120 }, description: "Mínimo 2 caracteres; nombre, folio o paquete; máximo 20 resultados" }],
                responses: { "200": { description: "items y hasMore; solo pagados con carnet activo y asignación correspondiente" }, "409": { description: "Asistencia cerrada" } } },
        },
        "/api/admin/attendance-sessions/{id}/close": {
            post: { tags: ["Asistencias"], summary: "Cerrar una sesión", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Sesión cerrada" } } },
        },
        "/api/admin/attendance-sessions/{id}/records": {
            get: { tags: ["Asistencias"], summary: "Consultar y buscar asistentes", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Asistencias registradas" } } },
        },
        "/api/admin/attendance-sessions/{id}/export": {
            get: { tags: ["Asistencias"], summary: "Exportar una asistencia en Excel", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Archivo XLSX" } } },
        },
        "/api/admin/badges/{registrationId}/preview": {
            get: { tags: ["Carnets"], summary: "Previsualizar un carnet", security: sessionSecurity, parameters: [registrationId], responses: { "200": { description: "Imagen PNG" } } },
        },
        "/api/admin/badges/{registrationId}/png": {
            get: { tags: ["Carnets"], summary: "Descargar un carnet PNG", security: sessionSecurity, parameters: [registrationId], responses: { "200": { description: "Imagen PNG" } } },
        },
        "/api/admin/badges/{registrationId}/pdf": {
            get: { tags: ["Carnets"], summary: "Descargar un carnet PDF", security: sessionSecurity, parameters: [registrationId], responses: { "200": { description: "Archivo PDF" } } },
        },
        "/api/admin/badges/batch-pdf": {
            post: { tags: ["Carnets"], summary: "Descargar carnets en un PDF general", security: sessionSecurity, responses: { "200": { description: "Archivo PDF" } } },
        },
        "/api/admin/badges/{registrationId}/regenerate": {
            post: { tags: ["Carnets"], summary: "Regenerar un carnet", security: sessionSecurity, parameters: [registrationId], responses: { "200": { description: "Carnet regenerado" } } },
        },
        "/api/admin/badges/{registrationId}/revoke": {
            post: { tags: ["Carnets"], summary: "Revocar un carnet", security: sessionSecurity, parameters: [registrationId], responses: { "200": { description: "Carnet revocado" } } },
        },
        "/api/admin/badges/packages/{packageId}": {
            patch: { tags: ["Configuración"], summary: "Actualizar el precio de un paquete", security: sessionSecurity, parameters: [{ ...pathId, name: "packageId" }], responses: { "200": { description: "Precio actualizado" } } },
        },
        "/api/admin/financials": {
            get: { tags: ["Finanzas"], summary: "Consultar totales diarios, operadores y movimientos", security: sessionSecurity, responses: { "200": { description: "Resumen financiero" } } },
        },
        "/api/admin/financials/export": {
            get: { tags: ["Finanzas"], summary: "Exportar el reporte financiero en Excel", security: sessionSecurity, responses: { "200": { description: "Libro XLSX con varias hojas" } } },
        },
        "/api/admin/users": {
            get: { tags: ["Usuarios"], summary: "Listar cuentas y permisos efectivos", security: sessionSecurity, responses: { "200": { description: "Cuentas administrativas" }, "403": { description: "Acceso exclusivo para administración" } } },
        },
        "/api/admin/users/{id}/permissions": {
            patch: { tags: ["Usuarios"], summary: "Actualizar permisos adicionales con confirmación de contraseña", security: sessionSecurity, parameters: [pathId], responses: { "200": { description: "Permisos actualizados" }, "403": { description: "Autorización requerida" } } },
        },
    },
};
