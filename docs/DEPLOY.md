# Instalación y despliegue

## Requisitos

* Node.js 22 o superior (probado con Node 24).
* Para las pruebas de interacción: Google Chrome instalado (Playwright usa `channel: 'chrome'`; no descarga navegadores).

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:5173 (también accesible desde un iPad en la misma red)
npm test             # pruebas unitarias (motor financiero, propuesta, infraestructura, esquema)
npm run test:e2e     # pruebas de interacción (compila y levanta vite preview en :4173)
npm run build        # tsc + vite build + verificación de que la herramienta interna no se filtró
npm run preview      # sirve dist/
```

## Sitio estático (presentación para el cliente)

`npm run build` genera `dist/`, un sitio 100% estático con rutas relativas (`base: './'`): funciona en cualquier
hosting estático (GitHub Pages, Netlify, Cloudflare Pages, S3, un servidor interno) y en cualquier subcarpeta.
Incluye un *service worker* (vite-plugin-pwa): después de la primera carga funciona **sin conexión**, incluidas las
secciones con 3D y mapas. En iPad se puede «Agregar a pantalla de inicio» para abrirla a pantalla completa.

### GitHub Pages

El flujo `.github/workflows/pages.yml` compila y publica `dist/` en cada *push* a `main`. Active *Pages → Source:
GitHub Actions* en la configuración del repositorio.

## Herramienta interna (confidencial)

> La carpeta `internal/` está excluida del repositorio público (`.gitignore`). Respáldela en un repositorio
> **privado** o manténgala solo en su equipo.

La rentabilidad del proveedor es una **aplicación separada** (`internal/`, `vite.internal.config.ts`) que se compila
en `dist-internal/` y **nunca** se publica junto al sitio del cliente. `scripts/check-bundle.mjs` falla la compilación
del cliente si detecta contenido de la herramienta interna en `dist/`.

```bash
npm run dev:internal                                   # http://localhost:5199 (solo en su equipo)
npm run build:internal                                 # dist-internal/
INTERNAL_USER=admin INTERNAL_PASS='una-contraseña-larga' npm run serve:internal
# → http://127.0.0.1:5190 con autenticación HTTP Basic real del servidor
```

Para publicarla en red, póngala detrás de autenticación del servidor (el script anterior detrás de un proxy con
HTTPS, o un servicio con control de acceso como Cloudflare Access). No la suba a un hosting público sin
autenticación.

## Backend futuro

La presentación no necesita backend. El estado vive en un único almacén (`src/state/store.ts`) con un esquema Zod
(`src/state/schema.ts`) que ya sirve como contrato de importación/exportación; un backend futuro puede recibir y
devolver ese mismo JSON (`buildJSON` en `src/export/data.ts`) sin cambiar las secciones.
