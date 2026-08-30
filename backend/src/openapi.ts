export const openApiDocument = {
    openapi: "3.1.0",
    info: {
        title: "Congreso PROXY API",
        version: "2.0.0",
        description: "API REST para solicitudes, administración, carnets y control de asistencias.",
    },
    servers: [{ url: "http://localhost:4000", description: "Desarrollo local" }],
    tags: [
        { name: "Público" },
        { name: "Autenticación" },
        { name: "Registros" },
        { name: "Carnets" },
        { name: "Configuración" },
        { name: "Asistencias" },
    ],
    paths: {
        "/api/health": { get: { summary: "Estado del servicio", responses: { "200": { description: "Servicio disponible" } } } },
        "/api/public/event": { get: { tags: ["Público"], summary: "Edición activa", responses: { "200": { description: "Evento" } } } },
        "/api/public/packages": { get: { tags: ["Público"], summary: "Paquetes activos", responses: { "200": { description: "Paquetes" } } } },
        "/api/public/registrations": {
            post: {
                tags: ["Público"],
                summary: "Crear solicitud pública",
                parameters: [
                    { in: "header", name: "Idempotency-Key", schema: { type: "string" } },
                    { in: "header", name: "X-Registration-Token", schema: { type: "string" } },
                ],
                responses: { "201": { description: "Solicitud creada" }, "409": { description: "Posible duplicado" } },
            },
        },
        "/api/public/registrations/current": {
            get: {
                tags: ["Público"],
                summary: "Consultar el registro guardado en el navegador",
                parameters: [{ in: "header", name: "X-Registration-Token", required: true, schema: { type: "string" } }],
                responses: { "200": { description: "Registro vigente" }, "404": { description: "Registro no encontrado" } },
            },
        },
        "/api/admin/auth/login": { post: { tags: ["Autenticación"], summary: "Iniciar sesión", responses: { "200": { description: "Cookie de sesión creada" } } } },
        "/api/admin/auth/logout": { post: { tags: ["Autenticación"], summary: "Cerrar sesión", responses: { "200": { description: "Sesión cerrada" } } } },
        "/api/admin/auth/confirm-action": { post: { tags: ["Autenticación"], summary: "Autorizar una acción mediante NIP", responses: { "200": { description: "Autorización de un solo uso" } } } },
        "/api/admin/registrations": {
            get: { tags: ["Registros"], summary: "Listar registros paginados", responses: { "200": { description: "Registros" } } },
            post: { tags: ["Registros"], summary: "Registro manual", responses: { "201": { description: "Participante creado" } } },
        },
        "/api/admin/registrations/export": { get: { tags: ["Registros"], summary: "Exportar registros en Excel", responses: { "200": { description: "Archivo XLSX" } } } },
        "/api/admin/registrations/package-summary": { get: { tags: ["Registros"], summary: "Contadores por paquete", responses: { "200": { description: "Resumen" } } } },
        "/api/admin/registrations/{id}/mark-paid": { post: { tags: ["Registros"], summary: "Confirmar pago y generar carnet con diseño seleccionado", responses: { "200": { description: "Pago confirmado" } } } },
        "/api/admin/badges/batch-pdf": { post: { tags: ["Carnets"], summary: "PDF carta de carnets", responses: { "200": { description: "PDF" } } } },
        "/api/admin/badges/packages/{packageId}": { patch: { tags: ["Configuración"], summary: "Actualizar precio del paquete", responses: { "200": { description: "Paquete actualizado" } } } },
        "/api/admin/attendance-sessions": {
            get: { tags: ["Asistencias"], summary: "Listar asistencias", responses: { "200": { description: "Sesiones" } } },
            post: { tags: ["Asistencias"], summary: "Abrir asistencia", responses: { "201": { description: "Sesión abierta" } } },
        },
        "/api/admin/attendance-sessions/{id}/scan": {
            post: {
                tags: ["Asistencias"],
                summary: "Registrar QR o folio",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
                responses: { "201": { description: "Registrada" }, "200": { description: "Ya registrada" } },
            },
        },
    },
};