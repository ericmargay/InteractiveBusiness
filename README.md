# Real Estate Intelligence — Interactive Business Proposal

Aplicación web para conducir una reunión comercial completa con una inmobiliaria: presentación narrativa,
levantamiento de requisitos, demostración de agentes, configuración de infraestructura (Mac mini, nube o híbrida),
simuladores financieros y una propuesta personalizada exportable, todo sobre un mismo estado y sin backend.

La solución que se presenta: conectar el CRM existente de la inmobiliaria con una infraestructura de **agentes de IA**
que atienden, califican, dan seguimiento, agendan y registran, con supervisión humana en todo compromiso sensible.

> Todas las cifras son estimaciones editables. Los valores de demostración son hipotéticos y no describen al cliente.
> Ningún precio es una cotización oficial: cada uno muestra su fuente, fecha y estado de verificación.

## Inicio rápido

```bash
npm install
npm run dev            # http://localhost:5173
```

La primera visita abre un **cliente de ejemplo ficticio** (Inmobiliaria Horizonte Norte, con sucursales en
Tultitlán y Cuautitlán, Estado de México). En la reunión: **Cargar escenario de demostración** (menú ⋯) para la
tabla de validación del brief, o **Nuevo cliente** para capturar datos reales en el diagnóstico. Todos los campos desconocidos quedan *pendientes*
(nunca se convierten en cero).

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (accesible desde un iPad en la misma red) |
| `npm test` | Pruebas unitarias del motor (incluye la tabla de validación del brief) |
| `npm run test:e2e` | Pruebas de interacción con Playwright sobre la compilación (usa Google Chrome instalado) |
| `npm run build` | Compilación estática en `dist/` + verificación de que la herramienta interna no se filtró |
| `npm run dev:internal` / `build:internal` / `serve:internal` | Herramienta interna de rentabilidad (confidencial, aplicación separada) |
| `npm run shot -- --section roi --demo` | Captura de pantalla de una sección (requiere `npm run dev`) |

## Dos modos, un estado

* **Presentación**: solo el logotipo y la presentación (sin descargas, tema ni ajustes). Una sección a la vez,
  navegación con teclado (← → espacio) o deslizando en iPad. Para pasar a Consultoría: tecla **P** o mantener
  presionado el logotipo.
* **Consultoría**: tablero con menú lateral y todos los controles, tablas y supuestos.

Ambos comparten la misma sesión: lo que se cambia en uno aparece en el otro. Atajos: **F** pantalla completa,
**P** cambiar de modo, **M** menú, **L** idioma, **T** tema, **?** ayuda.

## Secciones

1. Introducción y propuesta de valor
2. Diagnóstico de la inmobiliaria (cuestionario dinámico con estado por dato: confirmado / estimación del cliente /
   supuesto de demostración / pendiente, % recopilado y variables críticas pendientes)
3. Problemas y oportunidades (embudo comercial animado, actual frente a optimizado; método global o por etapa,
   alternativos y nunca sumados)
4. Arquitectura tecnológica (flujos animados; cambia con local / nube / híbrida; qué datos salen de la empresa)
5. Ecosistema de agentes (12 agentes activables, autonomía 1–4, costos, dependencias, autorizaciones obligatorias)
6. Demostración interactiva (conversación, actividad de agentes y CRM en paralelo; 6 escenarios; datos sintéticos)
7. Infraestructura y hardware (Mac mini en 3D, alternativas, nube y calculadora de consumo de IA)
8. Comparativa local / nube / híbrida (costo acumulado a 6–60 meses, puntos de cruce, capacidad equivalente)
9. Simulador financiero (rentabilidad por escenarios y calculadora de ahorro operativo)
10. Retorno de inversión (flujo, recuperación, VPN, TIR, sensibilidad, mapa de calor, modelo con retrasos)
11. Inteligencia inmobiliaria avanzada (módulos opcionales; mapa y gráficas con datos sintéticos)
12. Seguridad y privacidad (niveles, controles, matriz de permisos, clasificación de datos, anonimización)
13. Implementación (fases 0–5 editables, piloto de 60–90 días, tablero de KPIs con línea base)
14. Configurador comercial (**escalera de alcance desde la versión más austera**, constructor por módulos,
    facturación sin duplicados, planes de pago)
15. Resumen personalizado (cuántas operaciones adicionales pagan la implementación; exportaciones)

## La versión más austera, al frente

El configurador abre con la escalera de alcance acumulativa. Con los precios por defecto (MXN, antes de IVA, sin
hardware ni consumos):

| Nivel | Implementación | Mensualidad | Incluye (resumen) |
|---|---:|---:|---|
| **Austera** | **$50,000** | **$3,500** | Recepción 24/7 y calificación por WhatsApp, registro en el CRM, traspaso a asesor |
| Essential | $80,000 (+$30,000) | $6,000 (+$2,500) | + Seguimiento, base de conocimiento, infraestructura flexible, piloto supervisado |
| Professional | $200,000 (+$120,000) | $12,000 (+$6,000) | + Multicanal, matching, agenda, CRM bidireccional, supervisor, dashboard y reportes |
| Enterprise | $400,000 (+$200,000) | $25,000 (+$13,000) | + Agentes personalizados, multisucursal, analítica avanzada, infraestructura escalable |

Cada nivel indica también lo que **no** incluye y cuántas operaciones adicionales se necesitan para recuperar su
implementación, sin suponer ningún incremento de ventas.

## Exportaciones

Propuesta en **PDF**, resumen financiero en **CSV**, configuración completa en **JSON** (reimportable), **versión
imprimible** y **datos recopilados en la reunión** (CSV). Todas incluyen fecha, moneda, versión de la propuesta,
supuestos y advertencias.

## Persistencia

Por defecto la app funciona **sin persistencia** (modo reunión). Opcionalmente: autoguardado local, sesiones
guardadas (con confirmación de autorización y cifrado AES-GCM con contraseña cuando contienen datos del cliente),
duplicar, comparar propuestas e importar/exportar JSON. Funciona **sin conexión** una vez cargada.

## Herramienta interna (confidencial)

La rentabilidad del proveedor (márgenes, MRR/ARR, punto de equilibrio, rentabilidad por paquete) es una
**aplicación separada** en `internal/`. Esa carpeta **no se sube a este repositorio público** (está en
`.gitignore`): consérvela localmente o en un repositorio privado. No se compila ni se publica con el sitio del cliente; `npm run build` falla
si detecta su contenido en `dist/`. Para servirla con autenticación real: ver [docs/DEPLOY.md](docs/DEPLOY.md).

## Documentación

* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): módulos, flujo de datos, modos, persistencia
* [docs/FORMULAS.md](docs/FORMULAS.md): todas las fórmulas y la tabla de validación
* [docs/PRICING.md](docs/PRICING.md): cómo actualizar precios, proveedores y presupuestos
* [docs/SPEECH.md](docs/SPEECH.md): speech de 7 minutos para presentar al cliente ficticio
* [docs/SCENARIOS.md](docs/SCENARIOS.md): escenario de demostración y escenarios de la simulación
* [docs/BRANDING.md](docs/BRANDING.md): personalizar la identidad visual
* [docs/DEPLOY.md](docs/DEPLOY.md): instalación, despliegue estático y herramienta interna

## Stack de la presentación

React 19, TypeScript, Vite, Tailwind CSS v4, componentes estilo shadcn/ui (Radix), Motion, React Three Fiber,
Recharts, MapLibre GL, Zustand, Zod, jsPDF, Vitest y Playwright. Es el stack **de esta presentación**, no el de la
infraestructura multiagente que se construirá después (ver sección 4 de la app).
