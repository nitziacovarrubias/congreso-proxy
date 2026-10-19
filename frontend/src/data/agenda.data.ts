export type AgendaTag =
    | "featured"
    | "normal"
    | "soft"
    | "social"
    | "visit"
    | "workshop";

export type AgendaItemStatus = "confirmed" | "pending";

export type AgendaItem = {
    time: string;
    title: string;
    subtitle?: string;
    tag: AgendaTag;
    status?: AgendaItemStatus;
    location?: string;
    sponsor?: string;
    speakers?: string[];
    note?: string;
};

export type AgendaBlock = {
    id: "manana" | "tarde" | "noche";
    label: string;
    items: AgendaItem[];
};

export type AgendaDay = {
    id: string;
    offset: number;
    focus: string;
    blocks: AgendaBlock[];
};

const WEEKDAYS = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
];

const MONTHS = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
];

export function getCongressDate(start: Date, offset: number) {
    const d = new Date(start);
    d.setDate(d.getDate() + offset);

    return {
        date: d,
        dayNumber: offset + 1,
        weekday: WEEKDAYS[d.getDay()],
        label: `${d.getDate()} de ${MONTHS[d.getMonth()]}`,
    };
}

export const agenda: AgendaDay[] = [
    /* =====================================================
       DÍA 1 · LUNES 26 DE OCTUBRE
    ===================================================== */
    {
        id: "day-1",
        offset: 0,
        focus: "Inauguración del congreso y conferencias magistrales.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Inauguración y conferencias",
                items: [
                    {
                        time: "08:00–08:20",
                        title: "Registro de participantes",
                        tag: "soft",
                    },

                    {
                        time: "08:30–09:00",
                        title: "Ceremonia de inauguración",
                        tag: "featured",
                    },

                    {
                        time: "09:00–11:00",
                        title: "Arturo Benavides",
                        subtitle:
                            "Acelere de las ideas a la innovación: Impulsando la IA para la transformación del negocio",
                        tag: "featured",
                        status: "confirmed",
                        speakers: ["Arturo Benavides"],
                        note:
                            "Conferencia Magistral · Director de Preventas de Dell Technologies en México.",
                    },

                    {
                        time: "11:00–12:30",
                        title: "Helena Noyola",
                        subtitle: "Fundar una empresa Tech sin manual",
                        tag: "normal",
                        status: "confirmed",
                        speakers: ["Helena Noyola"],
                        note:
                            "Conferencia Especial · CEO y fundadora de Sowla y Women Up. Experta en desarrollo de negocios.",
                    },

                    {
                        time: "12:30–13:00",
                        title: "Coffee Break",
                        tag: "soft",
                    },

                    {
                        time: "13:00–15:00",
                        title: "Luica Larios",
                        subtitle: "AuraIA: Cómo la IA transforma una agencia digital",
                        tag: "normal",
                        status: "confirmed",
                        speakers: ["Luica Larios"],
                        note:
                            "Conferencia Especial · Profesional con más de 20 años de experiencia en publicidad digital. Dirige Aura AI, plataforma white label utilizada por agencias de marketing para gestionar campañas de sus clientes en México y Estados Unidos.",
                    },

                    {
                        time: "15:10",
                        title: "Salida",
                        tag: "soft",
                    },
                ],
            },

            {
                id: "tarde",
                label: "Tarde · Gamer Night",
                items: [
                    {
                        time: "18:00–20:00",
                        title: "Gamer Night",
                        subtitle: "Evento especial del día",
                        tag: "social",
                        status: "confirmed",
                        location: "ITH - L5",
                    },
                ],
            },
        ],
    },

    /* =====================================================
       DÍA 2 · MARTES 27 DE OCTUBRE
    ===================================================== */
    {
        id: "day-2",
        offset: 1,
        focus: "Jornada de talleres técnicos y actividades especiales.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Talleres",
                items: [
                    {
                        time: "08:00–13:00",
                        title: "Cómo construimos una plataforma real de pedidos de café en AWS",
                        subtitle: "Tallerista: Luis Altobeli",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["Luis Altobeli"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "React Básico + Bonus de IA",
                        subtitle: "Tallerista: Tadeo Zamora",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["Tadeo Zamora"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "Storytelling Disruptivo",
                        subtitle: "Talleristas: Loida Yahuaca y Alejandro Rivera",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["Loida Yahuaca", "Alejandro Rivera"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "Ciberseguridad Aplicada: Auditoría de Vulnerabilidades y Respuesta a Incidentes",
                        subtitle: "Comité de Ciberseguridad",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["Comité de Ciberseguridad"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "Taller Introductorio y Avanzado de Git: Buenas Prácticas, IA y Eficiencia de Trabajo",
                        subtitle: "Estudiantes de Ing. en Sistemas",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["Estudiantes de Ing. en Sistemas"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "Ethical Hacking",
                        subtitle: "Tallerista: Raúl Armenta",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["Raúl Armenta"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "Visión por Computadora: Cómo Observa una Inteligencia Artificial — Detección de Objetos en Tiempo Real con YOLO",
                        subtitle: "Talleristas: José Pablo Ibarra y José Alberto Leyva",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: ["José Pablo Ibarra", "José Alberto Leyva"],
                    },
                    {
                        time: "08:00–13:00",
                        title: "MySQL: Entendiendo el uso y optimización de caché, bases de datos y procesos en el servidor",
                        subtitle: "Talleristas: Esmeralda Encinas, Sofía Gastélum y Raúl Ynzunza",
                        tag: "workshop",
                        status: "confirmed",
                        speakers: [
                            "Esmeralda Encinas",
                            "Sofía Gastélum",
                            "Raúl Ynzunza",
                        ],
                    },
                ],
            },

            {
                id: "tarde",
                label: "Actividad especial",
                items: [
                    {
                        time: "Por confirmar",
                        title: "Evento sorpresa",
                        subtitle: "Actividad especial",
                        tag: "social",
                        status: "pending",
                    },
                ],
            },
        ],
    },

    /* =====================================================
       DÍA 3 · MIÉRCOLES 28 DE OCTUBRE
    ===================================================== */
    {
        id: "day-3",
        offset: 2,
        focus: "Panel de egresados, inteligencia artificial y astronomía.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Panel y conferencias",
                items: [
                    {
                        time: "08:00–08:30",
                        title: "Registro de participantes",
                        tag: "soft",
                    },

                    {
                        time: "08:30–10:30",
                        title: "Panel de Egresados",
                        subtitle: "Ingenieros en Sistemas Computacionales o Informática",
                        tag: "featured",
                        status: "confirmed",
                        speakers: [
                            "Eduardo Díaz Almada",
                            "Carlos Martínez",
                            "Karina Lerma",
                            "Arnulfo Ochoa",
                        ],
                        note: "Participan Eduardo Díaz Almada, Carlos Martínez, Karina Lerma y Arnulfo Ochoa.",
                    },

                    {
                        time: "10:30–11:30",
                        title: "Manuel Correa Martínez",
                        subtitle:
                            "Arquitectura del Diagnóstico: Cómo la Inteligencia Artificial refina la detección de tumores cerebrales complejos",
                        tag: "normal",
                        status: "confirmed",
                        speakers: ["Manuel Correa Martínez"],
                    },

                    {
                        time: "11:30–13:00",
                        title: "Raquel Torres",
                        subtitle:
                            "Pienso, luego existo. La importancia de usar la IA sin entrar en piloto automático",
                        tag: "normal",
                        status: "confirmed",
                        speakers: ["Raquel Torres"],
                    },

                    {
                        time: "13:00–13:30",
                        title: "Coffee Break",
                        tag: "soft",
                    },

                    {
                        time: "13:30–15:00",
                        title: "Yilen Gómez Maqueo Chew",
                        subtitle: "Exoplanetas",
                        tag: "featured",
                        status: "confirmed",
                        speakers: ["Yilen Gómez Maqueo Chew"],
                        note:
                            "Conferencia Magistral · Doctora en Física e investigadora del Instituto de Astronomía de la UNAM. Desde 2016 coordina el proyecto SAINT-EX. Su trabajo se enfoca en el estudio de estrellas y sistemas planetarios, y es reconocida por su trayectoria científica internacional y su compromiso con una ciencia más inclusiva.",
                    },

                    {
                        time: "15:10",
                        title: "Salida",
                        tag: "soft",
                    },
                ],
            },

            {
                id: "tarde",
                label: "Actividad especial",
                items: [
                    {
                        time: "Por confirmar",
                        title: "Evento sorpresa",
                        subtitle: "Actividad especial",
                        tag: "social",
                        status: "pending",
                    },
                ],
            },
        ],
    },

    /* =====================================================
       DÍA 4 · JUEVES 29 DE OCTUBRE
    ===================================================== */
    {
        id: "day-4",
        offset: 3,
        focus: "Visitas empresariales y vinculación con la industria.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Visitas empresariales",
                items: [
                    {
                        time: "08:00",
                        title: "Aviada",
                        subtitle: "Visita empresarial",
                        tag: "visit",
                        status: "confirmed",
                    },

                    {
                        time: "08:00",
                        title: "Pinnacle Aerospace",
                        subtitle: "Visita empresarial",
                        tag: "visit",
                        status: "confirmed",
                    },

                    {
                        time: "09:00",
                        title: "Interlogic",
                        subtitle: "Visita empresarial",
                        tag: "visit",
                        status: "confirmed",
                    },

                    {
                        time: "09:00",
                        title: "Coforge",
                        subtitle: "Visita empresarial",
                        tag: "visit",
                        status: "confirmed",
                    },

                    {
                        time: "10:00",
                        title: "Intugo",
                        subtitle: "Visita empresarial",
                        tag: "visit",
                        status: "confirmed",
                    },

                    {
                        time: "10:00",
                        title: "Compuproveedores",
                        subtitle: "Visita empresarial",
                        tag: "visit",
                        status: "confirmed",
                    },
                ],
            },

            {
                id: "tarde",
                label: "Actividad especial",
                items: [
                    {
                        time: "Por confirmar",
                        title: "Evento sorpresa",
                        subtitle: "Actividad especial",
                        tag: "social",
                        status: "pending",
                    },
                ],
            },
        ],
    },

    /* =====================================================
       DÍA 5 · VIERNES 30 DE OCTUBRE
    ===================================================== */
    {
        id: "day-5",
        offset: 4,
        focus:
            "Conferencias internacionales, clausura y cierre del Congreso PROXY.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Conferencias y clausura",
                items: [
                    {
                        time: "08:00–08:30",
                        title: "Registro de participantes",
                        tag: "soft",
                    },

                    {
                        time: "08:30–10:30",
                        title: "Alejandro Estrella",
                        subtitle: "Conferencia Internacional",
                        tag: "featured",
                        status: "confirmed",
                        speakers: ["Alejandro Estrella"],
                        note:
                            "Ingeniero de Google Core, enfocado en tecnologías fundamentales e infraestructura a gran escala.",
                    },

                    {
                        time: "10:30–11:30",
                        title: "Fernanda Ochoa",
                        subtitle:
                            "Seguridad por oscuridad y otras estrategias que pensamos que funcionan",
                        tag: "normal",
                        status: "confirmed",
                        speakers: ["Fernanda Ochoa"],
                    },

                    {
                        time: "11:30–12:00",
                        title: "Coffee Break",
                        tag: "soft",
                    },

                    {
                        time: "12:30–14:00",
                        title: "Emma Muller",
                        subtitle: "Lidera tu vida: las habilidades que pueden cambiar tu futuro",
                        tag: "normal",
                        status: "confirmed",
                    },

                    {
                        time: "14:00–15:00",
                        title: "Ceremonia de Clausura y Despedida",
                        subtitle:
                            "Agradecimientos · Mensaje final · Fotografía oficial",
                        tag: "featured",
                        status: "confirmed",
                    },

                    {
                        time: "15:10",
                        title: "Salida",
                        tag: "soft",
                    },
                ],
            },

            {
                id: "noche",
                label: "Noche · Evento especial",
                items: [
                    {
                        time: "21:00",
                        title: "Evento sorpresa",
                        subtitle: "Evento especial de cierre",
                        tag: "social",
                        status: "pending",
                    },
                ],
            },
        ],
    },
];
