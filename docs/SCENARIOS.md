# Escenarios de demostración

Todo lo que se describe aquí es **hipotético o sintético**. Sirve para explicar el funcionamiento durante la reunión y
se identifica en pantalla (estado «Demo», insignia «Demostración», banners de datos sintéticos). No describe al cliente.

## 0. Cliente de ejemplo: Inmobiliaria Horizonte Norte (ficticia)

Es lo que se abre en la primera visita (y desde **⋯ → Cliente de ejemplo (Tultitlán–Cuautitlán)**). Una inmobiliaria
**ficticia** con dos sucursales en **Tultitlán y Cuautitlán, Estado de México**. Todos sus valores están marcados
como «Supuesto de demostración»; no describe a ninguna empresa real.

| Variable | Valor |
|---|---|
| Sucursales / empleados / asesores | 2 / 14 / 8 |
| Operación | Venta y renta de casas, departamentos y terrenos |
| Prospectos mensuales | 380 (WhatsApp 40%, Facebook 25%, portales 20%, otros 15%) |
| Primera respuesta | 180 min; 38% de prospectos sin seguimiento |
| Embudo actual | 78% · 48% · 28% · 55% · 20% (≈ 1.15%) |
| Precio promedio · comisión · margen | $2,150,000 · 5% · 40% → $43,000 de contribución por operación |
| CRM | En la nube, API por confirmar |
| Propuesta seleccionada | **Essential** en **nube** ($80,000 + $6,000/mes), costos tomados de la propuesta |

Con el modelo simplificado a 12 meses: conservador −14.4% de ROI, moderado +71.2% (recuperación en 3.6 meses),
optimista +242.4%. Se necesitan **2 operaciones adicionales** (1.86) para pagar la implementación.

## 1. Escenario financiero de demostración

Se carga con **⋯ → Cargar escenario de demostración** (o desde la introducción / el diagnóstico). Reemplaza la sesión;
«Completar pendientes con demo» solo llena los campos que siguen pendientes y conserva lo que el cliente ya dijo.

| Variable | Valor |
|---|---|
| Prospectos mensuales | 500 |
| Conversión actual | 1% (5 ventas/mes) |
| Precio promedio | $3,000,000 MXN |
| Comisión | 5% |
| Margen de contribución sobre la comisión | 40% |
| Inversión inicial | $240,000 MXN (captura manual) |
| Costo operativo mensual total | $18,000 MXN (captura manual) |
| Incremento relativo de ventas | 10% / 20% / 40% (moderado activo) |
| Ahorro administrativo | $0 |
| Embudo actual | contactados 80% · calificados 50% · agendan 25% · visitan 50% · cierran 20% (= 1%) |
| Embudo optimizado (supuesto) | contactados 90% · agendan 27% (resto igual) → +21.5% implícito |

Resultados esperados (modelo simplificado, 12 meses): ver la tabla de validación en [FORMULAS.md](FORMULAS.md).
Con «Desde la propuesta» como fuente de costos, la inversión y la mensualidad salen del configurador comercial
(nivel Professional + Mac mini M6 32 GB por defecto).

Otros datos de demostración: 2 sucursales, 18 empleados, 10 asesores, primera respuesta de 240 min, 35% de
prospectos sin seguimiento, ciclo de venta de 75 días, 320 h administrativas al mes, $120/h, CRM genérico con API,
privacidad «alta», operación fuera de horario requerida. Ver `DEMO_ASSESSMENT` en `src/state/defaults.ts`.

## 2. Simulación de conversación (sección 6)

Motor determinista sin red ni APIs de pago (`src/sections/06-demo/script.ts`), sobre un inventario de 24 propiedades
ficticias en 6 zonas ficticias (`inventory.ts`). Tres paneles simultáneos: conversación, actividad interna de los
agentes y cambios en el CRM (simulado).

| Escenario | Qué muestra |
|---|---|
| Prospecto nuevo | Recepción → calificación → búsqueda en inventario → selección personalizada → visita agendada → CRM actualizado → ficha para el asesor → seguimiento |
| Fuera del horario laboral | Atención nocturna, agenda tentativa y traspaso al asesor al iniciar el día |
| Deja de responder | Secuencia de seguimiento (día 1, 3 y 7) y paso a «inactivo» sin insistir de más |
| Interesado en varias propiedades | Comparación de opciones y visita a varias propiedades |
| Requiere intervención humana | Pregunta legal / de crédito → escalamiento con autorización humana |
| Regresa después de varios meses | Reconocimiento del historial en el CRM y reactivación |

Entradas editables: presupuesto, zona, tipo de inmueble, horario de contacto, recámaras, estacionamiento, mascotas y
amenidades. La búsqueda se amplía de forma explícita (amenidades → zonas cercanas → +15% de presupuesto) y lo dice.
Opcionalmente refleja los agentes y la autonomía configurados en la propuesta (los agentes no contratados pasan el
caso a una persona; autonomía 2 pide aprobación).

## 3. Inteligencia inmobiliaria (sección 11)

Ciudad ficticia con zonas, 56 propiedades, precios por m², demanda, antigüedad de inventario y segmentos de
conversión **sintéticos** (`src/sections/11-intelligence/data.ts`). El mapa no usa teselas externas. Los modelos
reales requieren datos históricos, fuentes autorizadas, cobertura geográfica suficiente y validación estadística.

## 4. Seguridad (sección 12)

Mensaje sintético con nombre, teléfono, correo y domicilio falsos para mostrar anonimización y minimización, y un
ejemplo de instrucción maliciosa contenida en datos externos que el sistema trata como dato, no como orden.
