export type AgendaTag = "featured" | "normal" | "soft" | "social" | "visit" | "workshop";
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

const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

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
    {
        id: "day-1",
        offset: 0,
        focus: "Inauguración del congreso y primeras conferencias.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Apertura y conferencias",
                items: [
                    {
                        time: "08:00–08:20",
                        title: "Registro de participantes",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "08:20–08:35",
                        title: "Preámbulo",
                        subtitle: "Introducción y apertura del evento.",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "08:35–09:00",
                        title: "Ceremonia de inauguración",
                        tag: "featured",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "09:00–11:00",
                        title: "Kurt Yañez",
                        subtitle: "Conferencia magistral",
                        tag: "featured",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Kurt Yañez"],
                        note: "",
                    },
                    {
                        time: "11:00–12:00",
                        title: "AWS",
                        subtitle: "Conferencia especial",
                        tag: "normal",
                        location: "Auditorio de Teatro COBACH",
                        sponsor: "AWS",
                        note: "",
                    },
                    {
                        time: "12:00–13:00",
                        title: "Coffee Break",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "12:30–13:00",
                        title: "Actividad de entretenimiento",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "13:00–15:00",
                        title: "Conferencia sorpresa",
                        subtitle: "Participación especial",
                        tag: "normal",
                        status: "pending",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "15:10",
                        title: "Salida",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Evento social",
                items: [
                    {
                        time: "18:00–20:00",
                        title: "Gamer Night",
                        subtitle: "Evento social del día.",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
        ],
    },

    {
        id: "day-2",
        offset: 1,
        focus: "Jornada de talleres técnicos y prácticos.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Talleres",
                items: [
                    {
                        time: "08:00–13:00",
                        title: "ReactJS",
                        subtitle: "Tadeo Zamora",
                        tag: "workshop",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Tadeo Zamora"],
                        note: "",
                    },
                    {
                        time: "08:00–13:00",
                        title: "Sistemas Distribuidos AWS",
                        subtitle: "Luis Altobeli",
                        tag: "workshop",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Luis Altobeli"],
                        sponsor: "AWS",
                        note: "",
                    },
                    {
                        time: "08:30–13:00",
                        title: "Arquitectura de Decisiones",
                        subtitle: "Mauricio Velázquez",
                        tag: "workshop",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Mauricio Velázquez"],
                        note: "",
                    },
                    {
                        time: "09:00–13:00",
                        title: "Storytelling Disruptivo",
                        subtitle: "Loida Yahuaca y Alejandro Rivera",
                        tag: "workshop",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Loida Yahuaca", "Alejandro Rivera"],
                        note: "",
                    },
                    {
                        time: "09:00–13:00",
                        title: "Keras y Redes Neuronales",
                        subtitle: "Julio Waissman",
                        tag: "workshop",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Julio Waissman"],
                        note: "",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Evento social",
                items: [
                    {
                        time: "19:00–21:00",
                        title: "Go Karts",
                        subtitle: "Evento social del día.",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
        ],
    },

    {
        id: "day-3",
        offset: 2,
        focus: "Panel de egresados y nueva jornada de conferencias.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Conferencias",
                items: [
                    {
                        time: "08:00–08:30",
                        title: "Registro de participantes",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "08:30–10:30",
                        title: "Panel de egresados",
                        subtitle: "Eduardo Díaz Almada + invitados",
                        tag: "featured",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Eduardo Díaz Almada"],
                        note: "",
                    },
                    {
                        time: "10:30–11:30",
                        title: "Manuel Correa Martínez",
                        subtitle: "Conferencia especial",
                        tag: "normal",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Manuel Correa Martínez"],
                        note: "",
                    },
                    {
                        time: "11:30–13:00",
                        title: "Conferencia sorpresa",
                        subtitle: "Participación especial",
                        tag: "normal",
                        status: "pending",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "13:00–13:30",
                        title: "Coffee Break",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "13:15–13:30",
                        title: "Actividad de entretenimiento",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "13:30–15:00",
                        title: "Yilen Gómez Maqueo",
                        subtitle: "Conferencia especial",
                        tag: "normal",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Yilen Gómez Maqueo"],
                        note: "",
                    },
                    {
                        time: "15:10",
                        title: "Salida",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Evento social",
                items: [
                    {
                        time: "19:00–21:00",
                        title: "Evento social sorpresa",
                        subtitle: "Actividad especial",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
        ],
    },

    {
        id: "day-4",
        offset: 3,
        focus: "Vinculación con empresas y convivencia social.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Visitas empresariales",
                items: [
                    {
                        time: "Por confirmar",
                        title: "Visitas empresariales",
                        subtitle: "Empresas y logística por confirmar",
                        tag: "visit",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Evento social",
                items: [
                    {
                        time: "19:00–21:00",
                        title: "Billar",
                        subtitle: "Evento social del día.",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
        ],
    },

    {
        id: "day-5",
        offset: 4,
        focus: "Cierre del congreso, últimas conferencias y clausura.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Conferencias y clausura",
                items: [
                    {
                        time: "08:00–08:30",
                        title: "Registro de participantes",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "08:30–10:30",
                        title: "Conferencia sorpresa",
                        subtitle: "Participación especial",
                        tag: "normal",
                        status: "pending",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "10:30–11:30",
                        title: "Fernanda Ochoa",
                        subtitle: "Conferencia especial",
                        tag: "normal",
                        location: "Auditorio de Teatro COBACH",
                        speakers: ["Fernanda Ochoa"],
                        note: "",
                    },
                    {
                        time: "11:30–12:00",
                        title: "Coffee Break",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "11:45–12:00",
                        title: "Actividad de entretenimiento",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "12:30–14:00",
                        title: "Conferencia sorpresa",
                        subtitle: "Participación especial",
                        tag: "normal",
                        status: "pending",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "14:00–15:00",
                        title: "Ceremonia de clausura",
                        tag: "featured",
                        location: "Auditorio de Teatro COBACH",
                    },
                    {
                        time: "15:10",
                        title: "Salida",
                        tag: "soft",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Evento social",
                items: [
                    {
                        time: "21:00–01:00",
                        title: "Panic Botanic",
                        subtitle: "Evento social de cierre.",
                        tag: "social",
                        location: "Auditorio de Teatro COBACH",
                    },
                ],
            },
        ],
    },
];