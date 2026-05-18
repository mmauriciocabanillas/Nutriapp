# UI_PHASE_PLAN.md — Fase 6: Métricas Reales Extra

---

## Orden interno de implementación

### Paso 1 — Validar weight_logs
- Codex abre Supabase y confirma si existe tabla `weight_logs` (u equivalente).
- Verifica columnas: `id`, `user_id`, `weight_kg`, `date`, `created_at`.
- Verifica si hay hook o query existente que la consuma.
- Si no existe tabla → Codex la crea con migración SQL mínima.
- Si no existe query → Codex crea `useWeightLogs(userId)`.
- **Bloqueante para el paso 2.** No continuar sin confirmar.

### Paso 2 — Diseñar/mostrar WeightProgressCard si no está cubierto
- Verificar si `WeekChart` o `MonthChart` ya muestra peso. Si sí, solo aplicar tokens visuales.
- Si no está cubierto: implementar `WeightProgressCard` (compacta, dashboard) y `WeightProgressExpanded` (analytics).
- Implementar mini sparkline SVG con últimos 7 registros.
- Implementar modal `+ Registrar peso hoy` si no hay entry del día.
- Integrar en `/dashboard` debajo de macros y en `/analytics` como sección nueva.

### Paso 3 — BMI simple
- Verificar que `profiles.weight_kg` y `profiles.height_cm` existen y están poblados desde onboarding.
- Implementar cálculo en frontend: `bmi = weight / (height/100)²`.
- Implementar `BMICard` en `/analytics` y `BMIChip` en `/settings`.
- No crear tabla, no llamar a API, solo cálculo derivado.
- Tiempo estimado: bajo. Sin riesgo de backend.

### Paso 4 — Cumplimiento diario (strip 7 días)
- Verificar query de `meal_logs` con agregación de calorías+proteína por día.
- Verificar columnas de metas en `profiles` o tabla goals.
- Implementar hook `useDailyCompliance(userId, dateRange)`.
- Implementar `ComplianceStrip` (7 días) en `/dashboard`.
- Implementar `DayComplianceIndicator` en header de `/diary`.
- Definir umbrales con datos reales (no hardcoded sin validación).

### Paso 5 — Vista semanal
- Reutilizar lógica del paso 4.
- Implementar `ComplianceWeekGrid` en `/analytics` como tab.
- Selector semana actual / anterior.
- Resumen textual de días completos.

### Paso 6 — Vista mensual tipo calendario
- Reutilizar lógica del paso 4.
- Implementar `ComplianceMonthCalendar` en `/analytics`.
- Navegación entre meses (< >).
- Tap en día → navega a `/diary?date=YYYY-MM-DD`.
- Leyenda de estados al pie.

---

## Riesgos

| Riesgo | Probabilidad | Mitigación |
|--------|-------------|------------|
| `weight_logs` no existe en DB | Media | Codex valida en paso 1 antes de cualquier UI |
| `WeekChart`/`MonthChart` ya cubre peso y duplica | Media | Codex reutiliza componente existente, solo aplica tokens |
| Metas nutricionales no están en `profiles` | Alta | Codex identifica dónde viven las metas antes de calcular cumplimiento |
| Umbrales de "completo" no definidos | Alta | Codex consulta motor nutricional existente, no inventa valores |
| Aggregation por día costosa en Supabase | Baja | Query con GROUP BY date + SUM. Si hay volumen alto, considerar vista materializada |
| BMI calculado con datos desactualizados | Baja | Siempre leer de `profiles` live, no cachear |
| Calendario mensual con carga de datos grande | Baja-Media | Limitar query al mes visible. Lazy load al navegar |

---

## Validaciones funcionales

- [ ] `weight_logs` existe con datos reales antes de renderizar WeightProgressCard
- [ ] SparkLine maneja correctamente 0, 1 o 2 registros (no crashea)
- [ ] BMI no renderiza si falta `weight_kg` o `height_cm`
- [ ] BMI no muestra label diagnóstico bajo ninguna condición
- [ ] ComplianceStrip muestra día vacío si no hay registros (no error)
- [ ] Tap en día de calendario navega correctamente con fecha en query param
- [ ] Registro de peso nuevo del día no duplica si ya existe entry de hoy
- [ ] El sistema de cumplimiento no altera el motor nutricional existente
- [ ] Componentes se ocultan gracefully si no hay datos (no placeholder roto)

---

## Qué requiere backend vs qué es al vuelo

| Feature | Requiere backend | Al vuelo (frontend) |
|---------|-----------------|---------------------|
| Weight progress gráfico | Sí — query weight_logs | No |
| Registrar peso hoy | Sí — INSERT weight_logs | No |
| BMI | No | Sí — cálculo derivado |
| Cumplimiento: agregación calorías/proteína por día | Sí — query meal_logs + food_entries GROUP BY date | No |
| Estados visuales (vacío/parcial/completo) | No | Sí — lógica frontend sobre datos |
| Navegación mes calendario | No | Sí — estado local |
| Chip de peso en profile | Parcial — lee profiles live | Diferencia calculada en frontend |
