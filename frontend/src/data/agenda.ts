export type AgendaTag = "featured" | "normal" | "soft" | "social" | "visit";

export type AgendaItem = {
    time: string;          // "09:30" o "15:00–18:00"
    title: string;         // título principal
    subtitle?: string;     // opcional: contexto corto
    tag: AgendaTag;        // jerarquía visual
    location?: string;     // "ITH", "Edificio L5", "Sede externa"
    sponsor?: string;      // empresa/aliado (opcional)
    speakers?: string[];   // nombres (opcional)
    note?: string;         // "Cupo limitado", etc. (opcional)
};

export type AgendaBlock = {
    id: "manana" | "tarde" | "noche";
    label: string;
    items: AgendaItem[];
};

export type AgendaDay = {
    id: "lunes" | "martes" | "miercoles" | "jueves" | "viernes";
    label: string;
    focus: string;
    blocks: AgendaBlock[];
};

export const agenda: AgendaDay[] = [
    {
        id: "lunes",
        label: "Lunes",
        focus: "Apertura y fundamentos: IA, DevOps y calidad de software.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Conferencias",
                items: [
                    {
                        time: "08:00",
                        title: "Llegada y registro de asistentes",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "09:00",
                        title: "Ceremonia de apertura",
                        subtitle: "Bienvenida oficial e introducción al congreso.",
                        tag: "featured",
                        location: "ITH",
                    },
                    {
                        time: "09:30",
                        title: "¿Sueñan los robots con ovejas eléctricas?",
                        subtitle: "Una introducción estratégica a la Inteligencia Artificial.",
                        tag: "featured",
                        location: "ITH",
                    },
                    {
                        time: "10:35",
                        title: "IA + DevOps",
                        subtitle: "Reinventando la cadena de valor del software.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "11:35",
                        title: "Coffee break",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "11:55",
                        title: "Quality Engineering",
                        subtitle: "Cómo convertir errores en ventaja competitiva.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "13:00",
                        title: "Cierre de actividades académicas del día",
                        tag: "soft",
                        location: "ITH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Talleres",
                items: [
                    {
                        time: "15:00–18:00",
                        title: "Talleres prácticos (ITH)",
                        subtitle: "Sesiones técnicas con cupo limitado.",
                        tag: "normal",
                        location: "ITH",
                        note: "Cupo limitado · Registro previo",
                    },
                ],
            },
            {
                id: "noche",
                label: "Noche · Social",
                items: [
                    {
                        time: "19:00",
                        title: "Gamer Night",
                        subtitle: "Actividad social para convivir y hacer comunidad.",
                        tag: "social",
                        location: "Edificio L5 (ITH)",
                    },
                ],
            },
        ],
    },

    {
        id: "martes",
        label: "Martes",
        focus: "IA aplicada: explicabilidad, datos y manufactura.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Conferencias",
                items: [
                    {
                        time: "08:00",
                        title: "Llegada y registro de asistentes",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "09:00",
                        title: "IA explicable",
                        subtitle: "Construyendo confianza en sistemas inteligentes.",
                        tag: "featured",
                        location: "ITH",
                    },
                    {
                        time: "10:05",
                        title: "Coffee break",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "10:35",
                        title: "Data-Driven Organizations",
                        subtitle: "El poder de la analítica en la toma de decisiones.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "11:55",
                        title: "IA en manufactura",
                        subtitle: "Automatización inteligente en entornos industriales.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "13:00",
                        title: "Cierre de actividades académicas del día",
                        tag: "soft",
                        location: "ITH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Talleres",
                items: [
                    {
                        time: "15:00–18:00",
                        title: "Talleres técnicos (ITH)",
                        subtitle: "Profundiza con ejercicios y casos reales.",
                        tag: "normal",
                        location: "ITH",
                        note: "Cupo limitado · Registro previo",
                    },
                ],
            },
            {
                id: "noche",
                label: "Noche · Social",
                items: [
                    {
                        time: "19:00",
                        title: "Evento social",
                        subtitle: "Convivencia y networking en sede externa.",
                        tag: "social",
                        location: "Sede externa",
                    },
                ],
            },
        ],
    },

    {
        id: "miercoles",
        label: "Miércoles",
        focus: "Industria 4.0, sociedad e impacto: visión a futuro.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Conferencias",
                items: [
                    {
                        time: "08:00",
                        title: "Llegada y registro de asistentes",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "09:00",
                        title: "Industria 4.0",
                        subtitle: "La nueva era de la inteligencia artificial.",
                        tag: "featured",
                        location: "ITH",
                    },
                    {
                        time: "10:15",
                        title: "Coffee break",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "10:25",
                        title: "Más allá del código",
                        subtitle: "El impacto real de la IA en la sociedad.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "11:30",
                        title: "Clausura académica",
                        subtitle: "Cierre de conferencias y mensajes finales.",
                        tag: "featured",
                        location: "ITH",
                    },
                    {
                        time: "12:00",
                        title: "Cierre del día",
                        tag: "soft",
                        location: "ITH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Talleres",
                items: [
                    {
                        time: "15:00–18:00",
                        title: "Talleres especializados (ITH)",
                        subtitle: "Sesiones avanzadas y prácticas guiadas.",
                        tag: "normal",
                        location: "ITH",
                        note: "Cupo limitado · Registro previo",
                    },
                ],
            },
            {
                id: "noche",
                label: "Noche · Social",
                items: [
                    {
                        time: "19:00",
                        title: "Actividad recreativa",
                        subtitle: "Experiencia grupal para cerrar el día.",
                        tag: "social",
                        location: "Sede externa",
                    },
                ],
            },
        ],
    },

    {
        id: "jueves",
        label: "Jueves",
        focus: "Vinculación y carrera: panel, casos reales y preparación profesional.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Vinculación",
                items: [
                    {
                        time: "09:00",
                        title: "Panel: IA y talento tecnológico",
                        subtitle: "Lo que la industria espera de los futuros ingenieros.",
                        tag: "featured",
                        location: "ITH",
                    },
                    {
                        time: "10:15",
                        title: "Coffee break",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "10:35",
                        title: "Mesa redonda: casos reales en Sonora",
                        subtitle: "Implementaciones, retos y aprendizajes en empresas.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "11:45",
                        title: "Construyendo una carrera en tecnología",
                        subtitle: "CV, portafolio, entrevistas y crecimiento profesional.",
                        tag: "normal",
                        location: "ITH",
                    },
                    {
                        time: "13:00",
                        title: "Cierre de actividades académicas del día",
                        tag: "soft",
                        location: "ITH",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Workshops",
                items: [
                    {
                        time: "15:00–18:00",
                        title: "Workshops de empleabilidad",
                        subtitle: "CV y LinkedIn · entrevistas técnicas · portafolio.",
                        tag: "normal",
                        location: "ITH",
                        note: "Sesiones prácticas · Cupo limitado",
                    },
                ],
            },
            {
                id: "noche",
                label: "Noche · Networking",
                items: [
                    {
                        time: "19:00",
                        title: "Networking Night",
                        subtitle: "Conecta con empresas, ponentes y comunidad.",
                        tag: "social",
                        location: "Sede externa",
                    },
                ],
            },
        ],
    },

    {
        id: "viernes",
        label: "Viernes",
        focus: "Visitas empresariales: tecnología en operación real.",
        blocks: [
            {
                id: "manana",
                label: "Mañana · Visitas empresariales",
                items: [
                    {
                        time: "08:00",
                        title: "Salida y logística de traslado",
                        subtitle: "Punto de reunión y asignación de grupos.",
                        tag: "soft",
                        location: "ITH",
                    },
                    {
                        time: "09:00–13:30",
                        title: "Visitas empresariales",
                        subtitle: "Recorridos guiados + charla técnica + Q&A.",
                        tag: "visit",
                        location: "Empresas",
                        note: "Horario puede variar según la empresa asignada",
                    },
                ],
            },
            {
                id: "tarde",
                label: "Tarde · Cierre",
                items: [
                    {
                        time: "14:30",
                        title: "Regreso y cierre informal del congreso",
                        subtitle: "Conclusiones y próximos pasos para la comunidad.",
                        tag: "normal",
                        location: "ITH",
                    },
                ],
            },
            {
                id: "noche",
                label: "Noche",
                items: [
                    {
                        time: "—",
                        title: "Fin de actividades",
                        tag: "soft",
                    },
                ],
            },
        ],
    },
];
