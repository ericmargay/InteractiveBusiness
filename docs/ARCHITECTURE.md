# Arquitectura de la aplicación

> Esta es la arquitectura **de la presentación interactiva**. No confundir con el stack preliminar de la
> infraestructura multiagente que se desarrollará después (sección 4 de la app: FastAPI, LangGraph, n8n,
> Ollama/MLX, PostgreSQL + pgvector, etc.).

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · componentes estilo shadcn/ui sobre Radix · Motion · React Three
Fiber + drei (Mac mini 3D) · Recharts · MapLibre GL (mapa sintético sin teselas externas) · Zustand + Immer · Zod ·
jsPDF · Vitest · Playwright · vite-plugin-pwa (sin conexión).

## Módulos

| Módulo del brief | Código |
|---|---|
| Presentation | `src/components/app/` (Shell, TopBar, Sidebar, navegación, atajos, gestos) |
| Client Assessment | `src/config/assessment.ts`, `src/engine/assessment.ts`, `src/sections/02-diagnosis/` |
| Architecture Visualizer | `src/sections/04-architecture/` |
| Agent Catalog | `src/config/agents.ts`, `src/sections/05-agents/` |
| Infrastructure Configurator | `src/engine/hardware.ts`, `src/sections/07-infrastructure/` |
| Cloud Cost Calculator | `src/engine/cloud.ts`, `src/sections/07-infrastructure/` |
| AI Consumption Calculator | `src/engine/ai.ts`, `src/sections/07-infrastructure/` |
| Financial Engine | `src/engine/financial.ts`, `funnel.ts`, `savings.ts`, `comparison.ts` |
| ROI Simulator | `src/sections/09-financial/`, `src/sections/10-roi/` |
| Commercial Proposal | `src/config/modules.ts`, `src/engine/proposal.ts`, `src/sections/14-proposal/` |
| Export Engine | `src/export/` (JSON, CSV, PDF, versión imprimible) |
| Herramienta interna | `internal/` (aplicación separada) |

## Flujo de datos

```
src/config/*            catálogos y valores por defecto (precios, módulos, agentes, campos, fases…)
      │
src/state/schema.ts     esquema Zod de la sesión (tipos inferidos de aquí)
src/state/defaults.ts   sesión en blanco (todo pendiente) y escenario de demostración
src/state/store.ts      almacén único (Zustand + Immer) — compartido por ambos modos
      │
src/engine/derive.ts    derive(session) → todos los números (memoizado por sesión)
      │
src/sections/*          solo presentan y editan; nunca calculan montos por su cuenta
```

* **Un solo estado global.** El modo Presentación y el modo Consultoría leen y escriben la misma sesión.
* **Una sola fuente de números.** `derive()` alimenta secciones, resumen y exportaciones; por eso todo es consistente.
* **Datos desconocidos = `null`.** Los campos del diagnóstico son `{ value, status }` con estado *confirmado*,
  *estimación del cliente*, *supuesto de demostración* o *pendiente*. Al capturar un dato pendiente pasa a
  *estimación*; se puede marcar como *confirmado*.
* **Módulos de la propuesta = fuente única de precio y alcance.** Cada agente es un módulo con precio; los niveles
  (Austera ⊂ Essential ⊂ Professional ⊂ Enterprise) son conjuntos acumulativos de módulos. El catálogo de agentes, la
  propuesta, el plan por fases y el ROI leen los mismos módulos.

## Modos

| | Presentación | Consultoría |
|---|---|---|
| Navegación | Pantalla completa, ← →, espacio, gestos táctiles, menú superpuesto | Menú lateral colapsable, ← → |
| Contenido | Narrativo; detalles ocultos (tecla **D** o «Ver detalles») | Todos los controles y tablas de detalle |
| Estado | El mismo | El mismo |

Atajos: ← → · Espacio · Inicio/Fin · F (pantalla completa) · P (modo) · M (menú) · D (detalles) · L (idioma) ·
T (tema) · ? (ayuda). La URL refleja la sección (`#/roi`).

## Persistencia y privacidad

* Por defecto **sin persistencia** (modo reunión): nada se escribe en el dispositivo; se avisa antes de cerrar con
  cambios.
* **Autoguardado local** opcional (sin cifrar; para demostraciones o datos no sensibles).
* **Sesiones guardadas**: si contienen información del cliente se pide confirmación de autorización y se ofrece
  cifrado AES-GCM 256 con contraseña (PBKDF2-SHA256, 310k iteraciones, WebCrypto).
* Importar/exportar JSON validado con Zod (tolera archivos parciales o de versiones anteriores fusionándolos con
  los valores por defecto), duplicar sesiones y comparar propuestas.
* La aplicación no almacena datos personales de prospectos; la demostración usa datos sintéticos.

## Accesibilidad y rendimiento

* `prefers-reduced-motion` respetado (Motion `reducedMotion="user"` y CSS).
* Gráficas con vista de tabla, leyendas, paleta categórica validada para daltonismo y texto con tokens de texto.
* Secciones cargadas bajo demanda (`React.lazy`); Three.js y MapLibre solo se cargan en sus secciones.
* Service worker con precarga de todos los recursos: funciona sin conexión una vez cargada.
