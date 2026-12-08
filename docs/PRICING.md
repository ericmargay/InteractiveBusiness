# Precios, proveedores y presupuestos

Ningún precio de esta aplicación es una cotización oficial. Cada precio tiene **fuente**, **fecha de consulta** y
**estado de verificación**, y todos se pueden editar durante la reunión. La aplicación **no** actualiza precios
automáticamente ni hace *scraping*.

## Dónde se editan los precios por defecto

| Qué | Archivo | Validación |
|---|---|---|
| Hardware (Mac mini y alternativas), rangos de nube, perfiles de modelos de IA, enlaces a proveedores, tipo de cambio por defecto | `src/config/pricing.json` | Zod en `src/config/pricing.ts`: si el JSON queda mal formado, la app y `npm test` fallan |
| Módulos y niveles de la propuesta (Austera → Enterprise), opcionales, rangos de mercado | `src/config/modules.ts` | `src/engine/engines.test.ts` fija los totales por nivel |
| Actividades del ahorro operativo | `src/config/savings.ts` | — |
| Escenario de demostración | `src/state/defaults.ts` (`DEMO_ASSESSMENT`, `createDemoSession`) | `src/engine/financial.test.ts` |

Los cambios hechos **durante una reunión** se guardan en la sesión (y en sus exportaciones), no en estos archivos.

## Estados de verificación

| Estado | Significado |
|---|---|
| `verified` | Consultado en la fuente oficial en la fecha indicada |
| `reference` | Fuente secundaria o cálculo a partir de una oficial; confirmar antes de cotizar |
| `estimate` | Estimación propia o rango orientativo |
| `unverified` | Sin verificar |

## Estado al 2026-12-08

| Equipo | Precio | Estado | Fuente |
|---|---:|---|---|
| Mac mini M6 · 16 GB / 256 GB | $19,999 | verified | apple.com/mx (tienda) |
| Mac mini M6 · 24 GB | $24,999 | reference | precio base + $5,000 del configurador Apple MX |
| Mac mini M6 · 32 GB | $29,999 | reference | precio base + $10,000 del configurador Apple MX |
| Mac mini M5 Pro · 24 GB / 512 GB | desde $39,999 | reference | Xataka MX / Apple MX |
| Mac mini M5 Pro · 48 GB / 64 GB | rango $40k–60k / $50k–75k | estimate | no verificado |
| Mac Studio, Mini PC Ryzen, estaciones RTX 5070 Ti / 5090 | rangos | estimate | rangos orientativos |

Los rangos de nube (VPS, servidor profesional, base de datos administrada, GPU por hora, APIs de IA,
almacenamiento) son **ilustrativos** y no son cotizaciones de los proveedores mencionados.

## Cómo actualizar un precio

1. Consulte la página oficial (los enlaces están en `providers` de `pricing.json` y en la sección 7).
2. Edite `listPrice` (o `min`/`max`) y actualice `source.checkedAt` (AAAA-MM-DD), `source.url`, `source.status` y
   `source.note`.
3. Ejecute `npm test` (valida el esquema y los totales) y `npm run build`.
4. Para nombres de chips o generaciones, use **solo** lo que publique el fabricante; no invente generaciones,
   especificaciones ni benchmarks.

## Tipo de cambio

Por defecto es un **supuesto editable** (`isReal: false`). Para usar un valor real, capture fecha y origen
(p. ej., «Banxico FIX») en *Ajustes de la sesión* y márquelo como real; las exportaciones lo indican.

## Precios de la propuesta

Los niveles se calculan como suma de módulos (`src/config/modules.ts`). Para cambiar el precio de un nivel, ajuste
los módulos de ese nivel y actualice la prueba `austere → enterprise totals`. Durante la reunión, los precios de cada
módulo se pueden sobrescribir en el configurador (sección 14) sin tocar el código.
