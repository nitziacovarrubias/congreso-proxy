// src/data/faq.data.ts
export type FaqItem = {
    q: string;
    a: string;
};

export const faqs: FaqItem[] = [
    {
        q: "¿Qué incluye mi boleto?",
        a: "Tu acceso incluye conferencias del programa general. Los beneficios exactos dependen del paquete que elijas (talleres, kit, etc.).",
    },
    {
        q: "¿Habrá talleres y cómo se asignan?",
        a: "Sí. Los talleres están sujetos a cupo. Cuando abras tu registro podrás elegir disponibilidad según tu paquete.",
    },
    {
        q: "¿Puedo comprar más de un boleto?",
        a: "Cada registro corresponde a un solo boleto. Si deseas adquirir más de un boleto, es necesario realizar un registro por cada asistente con su información correspondiente.",
    },
    {
        q: "¿Hay reembolsos o cambios de boleto?",
        a: "No hay reembolsos ni cambios. Te recomendamos asegurarte de que la información y selección del boleto sean correctas antes de completar tu compra.",
    },
    {
        q: "¿Cómo funciona el acceso el día del evento?",
        a: "Recibirás tu pase (QR o código) por correo. En la entrada se valida para registrar tu asistencia de forma rápida.",
    },
    {
        q: "¿Habrá constancia?",
        a: "Sí. La constancia se emite con base en tus asistencias registradas durante el congreso.",
    },
    {
        q: "¿Dónde es la sede?",
        a: "La edición 2026 se realizará en el Auditorio de Teatro COBACH Villa de Seris, en Hermosillo, Sonora.",
    },
];
