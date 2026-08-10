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
                parameters: [{ in: "header", name: "Idempotency-Key", schema: { type: "string" } }],
                responses: { "201": { description: "Solicitud creada" }, "409": { description: "Posible duplicado" } },
            },
        },
        "/api/admin/auth/login": { post: { tags: ["Autenticación"], summary: "Iniciar sesión", responses: { "200": { description: "Cookie de sesión creada" } } } },
        "/api/admin/auth/logout": { post: { tags: ["Autenticación"], summary: "Cerrar sesión", responses: { "200": { description: "Sesión cerrada" } } } },
        "/api/admin/auth/confirm-action": { post: { tags: ["Autenticación"], summary: "Autorizar una acción mediante NIP", responses: { "200": { description: "Autorización de un solo uso" } } } },
        "/api/admin/registrations": {
            get: { tags: ["Registros"], summary: "Listar registros paginados", responses: { "200": { description: "Registros" } } },
            post: { tags: ["Registros"], summary: "Registro manual", responses: { "201": { description: "Participante creado" } } },
        },
        "/api/admin/badges/batch-pdf": { post: { tags: ["Carnets"], summary: "PDF carta de carnets", responses: { "200": { description: "PDF" } } } },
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