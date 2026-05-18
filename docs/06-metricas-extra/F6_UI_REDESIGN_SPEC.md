# UI_REDESIGN_SPEC.md — Fase 6: Métricas Reales Extra

---

## 6.1 Peso Histórico Avanzado

### Condición de entrada
- Solo se implementa si `weight-logs` existe en Supabase con datos reales del usuario.
- Codex debe validar: tabla `weight_logs` (o equivalente), columnas `date`, `weight_kg`, relación con `user_id`.
- Si ya existe un componente `WeekChart` o `MonthChart` mostrando peso, esta sección lo mejora visualmente, no lo duplica.
- Si no existe ningún dato de peso real, esta sección NO se renderiza.

### Dónde aparece
| Zona | Presentación |
|------|-------------|
| `/dashboard` | Card compacta "Progreso de peso" debajo de macros. Solo si hay ≥2 registros. |
| `/analytics` | Sección expandida con gráfico completo + entradas. Tab propio o dentro de tab existente. |
| `/settings` (profile) | Chip secundario con peso actual y diferencia desde inicio. |

### Componente: WeightProgressCard (compacta — dashboard)
- Card con fondo `--color-surface` y borde sutil `--color-border`.
- Header: ícono de balanza + label "Progreso de peso".
- Valor principal: diferencia total desde primer registro. Ej: `−3.2 kg` en `--color-primary` si negativo (pérdida), `+1.5 kg` en `--color-accent-orange` si positivo (ganancia).
- Mini sparkline (SVG simple): últimos 7 registros. Línea `--color-primary`, puntos circulares, sin ejes.
- Footer: fecha primer registro → hoy. Texto secundario `--color-text-muted`.
- Tap → navega a `/analytics` con scroll a sección peso.

### Componente: WeightProgressExpanded (analytics)
- Gráfico de línea completo. Eje X: fechas. Eje Y: kg. Rango: todos los registros del usuario.
- Selector temporal: `Semana / Mes / Todo`. Tabs pill estilo LifeFit.
- Punto activo: tooltip flotante con fecha + peso exacto.
- Debajo del gráfico: lista de entradas recientes (últimas 5). Cada entry: fecha | peso | diferencia vs anterior (↑↓ con color).
- Botón `+ Registrar peso hoy` si no hay entrada del día. Acción: modal simple con input numérico kg.
- Color línea: `--color-primary`. Área bajo curva: `--color-primary` al 10% opacity.

### Componente: WeightChip (profile/settings)
- Inline chip: `Peso actual: 65 kg · Inicio: 68 kg · −3 kg`.
- Fondo `--color-surface-muted`, border-radius `--radius-pill`.
- Texto `--color-text-secondary`.

### Datos requeridos
```
weight_logs: { id, user_id, weight_kg, date, created_at }
profiles: { weight_kg (actual), target_weight }
```
- Si `weight_logs` está vacío pero `profiles.weight_kg` existe → mostrar solo chip con peso actual, sin gráfico.

### Qué debe validar Codex
- ¿Existe tabla `weight_logs` en Supabase?
- ¿Hay query/hook para obtener logs por user_id ordenados por fecha?
- ¿`WeekChart` / `MonthChart` ya consume `weight_logs`? Si sí, reutilizar y solo aplicar tokens visuales.
- ¿Existe endpoint/acción para insertar nuevo registro de peso?
- Si todo falta: Codex crea tabla, query, hook y UI. Si parcialmente existe: Codex solo aplica visual.

---

## 6.2 BMI Visual Simple

### Condición de entrada
- Requiere `profiles.weight_kg` y `profiles.height_cm` del usuario.
- Fórmula: `BMI = weight_kg / (height_m)²`
- Si falta alguno de los dos datos → el componente no se renderiza.
- NO es clínico. NO da diagnóstico. NO da recomendaciones médicas.
- Es un dato visual secundario, informativo.

### Dónde aparece
| Zona | Presentación |
|------|-------------|
| `/analytics` | Card secundaria debajo de WeightProgress. |
| `/settings` (profile) | Chip inline junto a datos del usuario. |
| Dashboard | No aparece en dashboard principal (demasiado denso). |

### Componente: BMICard (analytics)
- Card compacta, fondo `--color-surface`.
- Header: "Índice de Masa Corporal" en `--color-text-secondary` pequeño.
- Valor principal: número BMI con 1 decimal. Ej: `22.4`. Fuente grande `--font-size-2xl`, `--color-text-primary`.
- Barra visual horizontal de rangos:
  - Rango bajo (<18.5): `--color-bmi-low` (#60A5FA — azul suave)
  - Rango normal (18.5–24.9): `--color-bmi-normal` (= `--color-primary` verde)
  - Rango alto (25–29.9): `--color-bmi-high` (#FBBF24 — amarillo)
  - Rango muy alto (≥30): `--color-bmi-very-high` (#F87171 — rojo suave)
- Indicador (dot) posicionado sobre la barra según valor del usuario.
- Labels de rangos bajo la barra: "Bajo · Normal · Sobrepeso · Obesidad" en texto `--font-size-xs --color-text-muted`.
- Sin etiqueta diagnóstica. Sin mensaje clínico.
- Footer: "Calculado con tu peso y altura actuales." en `--color-text-muted`.

### Componente: BMIChip (profile)
- Texto inline: `IMC: 22.4` con dot de color de rango.
- No expandible en esta vista.

### Datos requeridos
```
profiles: { weight_kg, height_cm }
```
- Cálculo 100% al vuelo en frontend. No requiere columna en DB.
- No almacenar BMI en base de datos.

### Qué debe validar Codex
- ¿`profiles` tiene `weight_kg` y `height_cm` ya poblados desde onboarding?
- Si alguno falta → componente oculto, sin error visible.
- Cálculo solo en frontend. No crear tabla ni endpoint.

---

## 6.3 Racha / Cumplimiento Diario-Semanal-Mensual

### Concepto
Sistema visual que muestra si el usuario registró comidas y cumplió sus metas nutricionales por día. No es un streak genérico. Se basa en datos reales de `meal_logs` y metas nutricionales del perfil.

### Condición de entrada
- Requiere que existan registros en `meal_logs` (o equivalente) con fecha.
- Metas nutricionales deben existir en `profiles` o tabla de goals.
- Codex debe validar qué define "cumplimiento" con datos reales del motor nutricional.

### Lógica de estados por día
| Estado | Condición | Visual |
|--------|-----------|--------|
| Vacío | Sin registros de comidas ese día | Círculo vacío, borde `--color-border` |
| Parcial | Hay registros pero no alcanza metas clave | Círculo con fill 50%, color `--color-compliance-partial` |
| Completo | Calorías ≥ 90% de meta Y proteína ≥ 85% de meta | Círculo lleno, `--color-compliance-full` con checkmark |

- "Metas clave" = Codex debe validar qué campos del motor nutricional definen esto (calorías objetivo, proteína objetivo). No inventar.
- Día futuro: no renderizado o gris neutro.
- Día de hoy con registros parciales: parcial.

### Dónde aparece
| Vista | Zona |
|-------|------|
| `/dashboard` | Strip horizontal: últimos 7 días (vista diaria compacta). |
| `/analytics` | Sección completa con tabs: Diario / Semanal / Mensual. |
| `/diary` | Indicador del día actual en header. |

### Vista Diaria (dashboard strip)
- 7 círculos horizontales, cada uno 36px.
- Label debajo: inicial del día (L M M J V S D).
- Estado visual según lógica arriba.
- Tap en día → navega a `/diary` con fecha seleccionada.

### Vista Semanal (analytics)
- Grid 7 columnas, 1 fila por semana visible.
- Selector: semana actual / anterior.
- Cada celda: círculo de estado + número de día.
- Resumen debajo: "X / 7 días completos esta semana."
- Texto secundario: calorías promedio alcanzadas / meta.

### Vista Mensual tipo calendario (analytics)
- Grid estándar tipo calendario: 7 cols × ~5 filas.
- Header: nombre mes + año. Flechas < > para navegar meses.
- Días del mes previo/siguiente: opacos, no interactivos.
- Cada día del mes: círculo con estado (vacío / parcial / completo).
- Leyenda al pie: tres estados con color + label.
- Tap en día → modal o navegación a `/diary?date=YYYY-MM-DD`.

### Componente: DayComplianceIndicator (diary header)
- Pequeño indicador en el header de `/diary` del día actual.
- Muestra estado del día (ícono check/parcial/vacío) + texto corto: "Meta alcanzada" / "En progreso" / "Sin registros".

### Datos requeridos
```
meal_logs: { id, user_id, date, meal_type, ... }
food_entries: { calories, protein, carbs, fat, ... }
profiles o goals: { calorie_goal, protein_goal, carb_goal, fat_goal }
```
- Codex debe validar nombres reales de tablas/columnas.
- El cálculo de cumplimiento se hace en frontend o en query agregada. Codex decide según rendimiento.

### Qué debe validar Codex
- ¿Existe query que agregue calorías + proteína por día para un user_id?
- ¿Las metas nutricionales están en `profiles` o en tabla separada?
- ¿Qué umbral define "completo" según el motor nutricional actual?
- ¿Hay componentes `WeekChart` / `MonthChart` reutilizables para la grilla?
- Si no existe agregación por día → Codex crea hook `useDailyCompliance(userId, month)`.

---

## 6.4 Resumen de ubicaciones en la app

| Métrica | Dashboard | Analytics | Profile/Settings | Diary |
|---------|-----------|-----------|-----------------|-------|
| Peso histórico | Card compacta | Expandida completa | Chip | — |
| BMI | — | Card secundaria | Chip inline | — |
| Racha diaria | Strip 7 días | Tab Diario/Semanal/Mensual | — | Indicator header |
