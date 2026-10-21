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
        a: "Sí. Después de confirmar el pago, el personal del congreso podrá asignar el taller y la visita incluidos en tu paquete, sujetos a disponibilidad.",
    },
    {
        q: "¿Puedo comprar más de un boleto?",
        a: "Cada registro corresponde a un solo boleto. Si deseas adquirir más de un boleto, es necesario realizar un registro por cada asistente con su información correspondiente.",
    },
    {
        q: "¿Hay reembolsos o cambios de boleto?",
        a: "No hay reembolsos ni cambios. Te recomendamos asegurarte de que la información y selección del boleto sean correctas antes de realizar tu pago.",
    },
    {
        q: "¿Cómo funciona el acceso el día del evento?",
        a: "El día del evento deberás recoger tu carnet de participante. Con este carnet se registrará tu asistencia durante las actividades del Congreso PROXY.",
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
