# Frontend del Congreso PROXY

Aplicación React y TypeScript para la landing, el registro público y el panel administrativo.

## Entorno

Copia `.env.example` a `.env` y define:

```env
VITE_API_URL=http://localhost:4000/api
```

En producción utiliza la URL HTTPS pública de la API. Las variables `VITE_*` se incorporan al compilar.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```

El resultado de producción se genera en `dist`. El servidor estático debe redirigir las rutas desconocidas a `index.html` para que funcionen `/registro` y `/admin/*`.
