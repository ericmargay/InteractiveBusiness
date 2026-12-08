# Identidad visual

## Colores y tema

Todos los colores salen de variables CSS en `src/styles/index.css` (bloques `:root, .light` y `.dark`). Para
adaptar la marca, edite solo esos bloques:

| Variable | Uso |
|---|---|
| `--bg`, `--surface`, `--surface-2/3`, `--border` | Fondos, tarjetas y bordes |
| `--fg`, `--fg-muted`, `--fg-subtle` | Texto |
| `--accent` | Color de marca (azul por defecto) |
| `--positive`, `--negative`, `--warning` | Indicadores financieros y advertencias |
| `--series-1…8` | Paleta categórica de gráficas (orden validado para daltonismo); no la reordene sin validarla |
| `--st-confirmed/estimate/demo/pending` | Estado de cada dato del diagnóstico |

El modo oscuro es el predeterminado (`DEFAULT_UI.theme` en `src/state/store.ts`).

## Tipografía

Geist y Geist Mono se empaquetan localmente (`@fontsource-variable/*`), así funcionan sin conexión. Para cambiarlas,
reemplace los `@import` y `--font-sans` / `--font-mono` en `src/styles/index.css`.

## Logotipo y nombre

* Marca en la barra superior: componente `Brand` en `src/components/app/TopBar.tsx`.
* Ícono de la app / PWA: `public/icon.svg` y el `manifest` en `vite.config.ts`.
* Título del documento: `index.html`.
* Nombre en exportaciones: `APP_NAME` en `src/export/data.ts`.

## Textos

Los textos están junto a cada componente como pares `t('español', 'English')`. El idioma predeterminado es español
(`DEFAULT_UI.lang`).
