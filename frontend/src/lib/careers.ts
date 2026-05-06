export const CAREERS = [
    { value: "ING_SISTEMAS_COMPUTACIONALES", label: "Ing. en Sistemas Computacionales" },
    { value: "ING_INFORMATICA", label: "Ing. Informática" },
    { value: "ING_AERONAUTICA", label: "Ing. Aeronáutica" },
    { value: "ING_BIOMEDICA", label: "Ing. Biomédica" },
    { value: "ING_ELECTRICA", label: "Ing. Eléctrica" },
    { value: "ING_ELECTRONICA", label: "Ing. Electrónica" },
    { value: "ING_EN_GESTION_EMPRESARIAL", label: "Ing. en Gestión Empresarial" },
    { value: "ING_INDUSTRIAL", label: "Ing. Industrial" },
    { value: "ING_MECANICA", label: "Ing. Mecánica" },
    { value: "ING_MECATRONICA", label: "Ing. Mecatrónica" },
    { value: "LIC_EN_ADMINISTRACION", label: "Lic. en Administración" },
    { value: "ING_INDUSTRIAL_100_INGLES", label: "Ing. Industrial (100% Inglés)" },
] as const;

export type CareerValue = typeof CAREERS[number]["value"];
