export class AppError extends Error {
    constructor(
        public status: number,
        public code: string,
        message: string,
        public details: unknown = null,
    ) {
        super(message);
        this.name = "AppError";
    }
}

export function requiredParam(value: string | string[] | undefined, name = "id") {
    if (typeof value !== "string" || !value.trim()) {
        throw new AppError(400, "INVALID_ROUTE_PARAMETER", `El parámetro ${name} no es válido.`);
    }
    return value;
}