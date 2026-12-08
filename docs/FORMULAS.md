# Fórmulas financieras

Todas las fórmulas viven en `src/engine/` como funciones puras (sin React) y están cubiertas por pruebas en
`src/engine/*.test.ts`. Ningún componente visual calcula montos por su cuenta: todos leen `derive(session)`
(`src/engine/derive.ts`) a través del hook `useDerived()`.

## Convenciones

| Convención | Detalle |
|---|---|
| Moneda interna | MXN. La conversión a USD ocurre solo al mostrar o exportar, con el tipo de cambio editable de la sesión. |
| Porcentajes | Se guardan como **fracciones** (`0.05` = 5%). La interfaz los muestra ×100. |
| Datos desconocidos | `null`. Un dato pendiente **nunca** se convierte en 0: el resultado que depende de él no se calcula y se muestra «Faltan datos». |
| Meses | El mes 0 es el instante de la inversión; los meses 1…H son meses de operación. Horizonte máximo: 60 meses. |
| Ventas fraccionarias | Son promedios estadísticos (0.5 ventas/mes), no operaciones individuales. |
| Impuestos | Resultados antes de impuestos. El IVA de la propuesta solo entra al ROI si se activa «Incluir IVA en el ROI». |

## Escenario base (`src/engine/financial.ts`)

```
Ventas actuales            = Prospectos mensuales × tasa de conversión actual
Ventas proyectadas         = Ventas actuales × (1 + incremento relativo de ventas)
Ventas adicionales         = Ventas proyectadas − ventas actuales
Comisión por operación     = Precio promedio × % de comisión
Contribución por operación = Comisión por operación × margen de contribución
Contribución adicional     = Ventas adicionales × contribución por operación
Beneficio incremental/mes  = Contribución adicional + ahorros efectivos − costos operativos
Beneficio acumulado        = Σ beneficios mensuales − inversión inicial
ROI (%)                    = Beneficio acumulado / (inversión inicial + costos operativos del periodo) × 100
Recuperación               = primer mes con flujo acumulado ≥ 0 (con interpolación lineal dentro del mes)
Equilibrio operativo       = (costo operativo mensual − ahorros) / contribución por venta adicional
Operaciones para recuperar = inversión inicial / contribución por operación
```

* El **incremento porcentual de ventas no es incremento de utilidad**: con +20% de ventas la utilidad adicional
  depende de la comisión, del margen y del costo del sistema (prueba `a sales increase % is not a profit increase %`).
* Se separan siempre: valor de inmuebles vendidos → comisiones (ingreso bruto) → margen de contribución →
  beneficio incremental → costos → ROI.
* Divisiones entre cero devuelven `null` («—» en pantalla).

### Tabla de validación (brief §15)

Datos de demostración: 500 prospectos, 1% de conversión, $3,000,000, 5% de comisión, 40% de margen,
inversión $240,000, costo mensual $18,000, ahorro $0, horizonte 12 meses, modelo simplificado.

| Indicador | Conservador (+10%) | Moderado (+20%) | Optimista (+40%) |
|---|---:|---:|---:|
| Ventas adicionales/mes | 0.5 | 1 | 2 |
| Contribución adicional/mes | $30,000 | $60,000 | $120,000 |
| Beneficio incremental/mes | $12,000 | $42,000 | $102,000 |
| Beneficio del primer año | −$96,000 | $264,000 | $984,000 |
| ROI del primer año | −21.1% | 57.9% | 215.8% |
| Recuperación | 20 meses | 5.7 meses | 2.4 meses |

Estas cifras están fijadas en `src/engine/financial.test.ts` y en `src/engine/engines.test.ts` (que recorre todo
el flujo `sesión de demostración → derive`). La recuperación «5.7 meses» es fraccional (se cruza durante el mes 6);
la versión entera también se reporta.

## Modelo avanzado (con retrasos)

Con «Modelo avanzado» activo, `project()` recorre mes a mes:

| Variable | Efecto |
|---|---|
| Periodo de desarrollo (`devMonths`) | Sin beneficios ni costos operativos hasta la puesta en producción. La inversión se paga en el mes 0 o se reparte durante el desarrollo. |
| Piloto (`pilotMonths`, `pilotAdoption`) | Durante el piloto la adopción es parcial (p. ej., 40%). |
| Adopción gradual (`rampMonths`) | Rampa lineal de la adopción del piloto al 100%. |
| Retraso de cierre (`closingLagMonths`) | Las ventas adicionales del mes *m* provienen de los prospectos del mes *m − retraso* (con la adopción de ese mes). |
| Estacionalidad | 12 multiplicadores (enero…diciembre) aplicados a los cierres del mes calendario. |
| Crecimiento de prospectos | Compuesto mensual. |
| Inflación de costos | Compuesta: costo × (1 + inflación)^((m − 1)/12). |
| Tasa de descuento | Tasa mensual equivalente (1 + r)^(1/12) − 1 para el **VPN**. |
| Meses sin ventas adicionales | Prueba de estrés: esos meses no aportan ventas adicionales. |

```
adopción(k) = 0 si k ≤ 0; adopciónPiloto si k ≤ piloto; min(1, inicio + (1 − inicio)·(k − piloto)/rampa)
ventasAdicionales(m) = prospectos(m − retraso) × conversión × incremento × adopción(m − retraso − desarrollo) × estacionalidad(m)
ahorro(m) = ahorro mensual × adopción(m)
flujo(m) = contribución(m) + ahorro(m) − costo operativo(m) − inversión repartida(m)
VPN = Σ flujo(t) / (1 + r_mensual)^t,  t = 0…H
TIR = tasa mensual que hace VPN = 0 (bisección); se anualiza (1 + TIR_m)^12 − 1.
```

La TIR solo se muestra cuando existe matemáticamente (hay flujos negativos y positivos y una raíz en el intervalo).

## Método del embudo (alternativo, nunca sumado)

`src/engine/funnel.ts`. Las tasas de cada etapa son condicionales a la anterior:

```
Conversión implícita = contactados × calificados × agendan × visitan × cierran
Incremento implícito = conversión implícita optimizada / conversión implícita actual − 1
```

El escenario «Embudo por etapa» usa ese incremento sobre la conversión implícita actual. Es un método **alternativo**
de cálculo: aparece como columna aparte y nunca se suma a los escenarios por incremento global. Si alguna tasa está
pendiente, la cadena se corta (las etapas siguientes quedan pendientes, no en cero). Se avisa cuando el producto de
etapas difiere más de 10% de la conversión global capturada.

## Ahorro operativo (`src/engine/savings.ts`)

```
Horas brutas      = empleados × horas por empleado
Horas automatizadas = horas brutas × % automatizable
Horas netas       = max(0, horas automatizadas − horas de supervisión)
Capacidad recuperada (valor) = horas netas × costo por hora          ← NO es dinero ahorrado
Ahorro efectivo   = capacidad × % de ahorro realizable                ← solo esto entra al ROI
```

Las actividades marcadas «a ventas» (horas reasignadas a vender) quedan **excluidas** del ahorro efectivo porque su
valor ya está en el incremento de ventas (evita contar dos veces). Como criterio alternativo, identificado en la
interfaz y en las exportaciones, se puede usar el valor de capacidad de las actividades no reasignadas.

## Infraestructura local (`src/engine/hardware.ts`)

```
Inversión = precio unitario × cantidad + mejora de almacenamiento × equipos + UPS + respaldo + red
kWh/mes   = potencia (W) × cantidad × horas/día × 30.42 / 1000
Opex/mes  = kWh × $/kWh + mantenimiento anual/12 + renovación anual/12
Valor en libros(m) = equipos × (1 − (1 − residual) × m/vida)
TCO(m)    = inversión + opex × m + reemplazos(m) − [valor residual si se activa]
Equivalente mensual = (inversión − equipos × residual + opex × vida) / vida
```

Dos equipos no suman su memoria para un mismo modelo (prueba `two machines do not double memory`).

## Nube (`src/engine/cloud.ts`)

```
Mensual = precio (MXN o USD × tipo de cambio) × [1 si mensual | horas si por hora] × cantidad × redundancia
          + almacenamiento + tráfico + respaldos + adicionales
Horas: 730/mes si está siempre encendida; las horas capturadas si es bajo demanda.
```

## Consumo de IA (`src/engine/ai.ts`)

```
Llamadas de prospectos = prospectos × conversaciones/prospecto × mensajes/conversación × llamadas/mensaje
Llamadas internas      = tareas internas × llamadas/tarea
Llamadas totales       = (prospectos + internas) × (1 + reintentos)
Tokens entrada/llamada = entrada + contexto y herramientas;  salida/llamada = salida
Costo por perfil (USD) = llamadas × participación × (tokens_in × $in + tokens_out × $out) / 1e6
Total = (Σ perfiles externos + embeddings) × (1 + contingencia) × tipo de cambio
```

El perfil local no tiene costo de API (su costo está en el hardware). «Ahorro hipotético local» = lo que costaría
esa participación si fuera al modelo de uso general.

## Local vs. nube vs. híbrida (`src/engine/comparison.ts`)

Costo acumulado mes a mes por arquitectura: inversión inicial + opex del hardware + servicios de nube seleccionados +
IA (enrutada según la arquitectura; la nube usa 100% modelos externos) × crecimiento de prospectos. Si el volumen
supera la capacidad estimada por equipo, la proyección agrega equipos. Se reportan los cortes a 6/12/24/36/60 meses,
el mes en que se cruzan las curvas y advertencias de **capacidad no equivalente** (memoria insuficiente, sin
redundancia, sin respaldo externo, privacidad).

## Propuesta (`src/engine/proposal.ts`)

* Los niveles son acumulativos: **Austera $50,000 + $3,500/mes → Essential $80,000 + $6,000/mes →
  Professional $200,000 + $12,000/mes → Enterprise $400,000 + $25,000/mes** (valores por defecto, editables).
* Cada concepto tiene facturación `nuestra`, `incluida` (dentro de la mensualidad) o `terceros` (pago directo del
  cliente al proveedor). El costo para el ROI cuenta cada concepto **una sola vez**:

```
Inversión del cliente = implementación (− descuento) + hardware comprado por el cliente [+ financiamiento] [+ IVA]
Costo mensual del cliente = mensualidad (incluye lo «incluido») + conceptos facturados aparte + pagos a terceros [+ IVA]
```
