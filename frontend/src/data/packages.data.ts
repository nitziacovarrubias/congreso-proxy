export type PackageFeature = {
    text: string;
    highlight?: boolean;
};

export type Package = {
    name: string;
    price: number;
    tagline: string;
    features: PackageFeature[];
    cta: string;
    accent: "megabyte" | "gigabyte" | "terabyte" | "petabyte";
    badge?: string;
    featured?: boolean;
    premium?: boolean;
};

export const PACKAGES: Package[] = [
    {
        name: "MEGABYTE",
        price: 1000,
        tagline: "Acceso esencial a la experiencia PROXY.",
        features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
        ],
        cta: "Elegir MEGABYTE",
        accent: "megabyte",
    },
    {
        name: "GIGABYTE",
        price: 1150,
        tagline: "Más aprendizaje con talleres incluidos.",
        features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
            { text: "Talleres", highlight: true },
        ],
        cta: "Elegir GIGABYTE",
        accent: "gigabyte",
    },
    {
        name: "TERABYTE",
        price: 1300,
        tagline: "La mejor relación valor/precio.",
        features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
            { text: "Talleres" },
            { text: "Kit de bienvenida", highlight: true },
        ],
        cta: "Elegir TERABYTE",
        badge: "Más popular",
        featured: true,
        accent: "terabyte",
    },
    {
        name: "PETABYTE",
        price: 1500,
        tagline: "La experiencia completa PROXY.",
        features: [
            { text: "Conferencias" },
            { text: "Visitas empresariales" },
            { text: "Eventos sociales" },
            { text: "Talleres" },
            { text: "Kit deluxe premium", highlight: true },
        ],
        cta: "Elegir PETABYTE",
        badge: "Deluxe",
        premium: true,
        accent: "petabyte",
    },
];
