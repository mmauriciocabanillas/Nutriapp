# CODEX_IMPLEMENTATION_RULES.md — Fase 6: Métricas Reales Extra

---

## Reglas generales de esta fase

1. **No alterar el motor nutricional existente.** Ningún cálculo de calorías/macros/metas debe ser modificado. Solo leer datos ya calculados.
2. **No crear tablas sin validar primero** que no existen. Ejecutar `SELECT * FROM information_schema.tables` o equivalente en Supabase antes de migrar.
3. **No hardcodear umbrales de cumplimiento.** Los valores de "meta alcanzada" deben venir de `profiles` o de la tabla de goals real. Si no existen campos de meta, Codex los identifica antes de inventar.
4. **No duplicar componentes de gráficas.** Si `WeekChart` o `MonthChart` ya consume `weight_logs`, no crear un nuevo componente paralelo. Extender o envolver el existente.
5. **No agregar funcionalidades fuera del alcance definido.** Agua, actividad física, food rating, AI coach, suscripción: prohibidos.
6. **Componentes condicionales.** Cada métrica se monta solo si sus datos prerequisito existen. Usar guards explícitos: `if (!weightLogs || weightLogs.length < 2) return null`.
7. **Cálculo de BMI solo en frontend.** No crear columna `bmi` en DB. No crear endpoint. Solo derivación en tiempo de render.

---

## Qué NO tocar

| Zona | Razón |
|------|-------|
| Motor nutricional (`/lib/nutrition*`, hooks de cálculo) | Riesgo de romper cálculos de calorías/macros |
| Supabase auth / RLS policies | Solo leer datos del user autenticado con el cliente existente |
| `ProfileForm` / `SettingsForm` existentes | No alterar campos ni validaciones. Solo leer datos. |
| `DayView` / `AddMealLogModal` | No modificar. Solo agregar `DayComplianceIndicator` externo en header. |
| Variables `.env` / configuración Vercel | No tocar |
| Tipos/interfaces de comidas y logs existentes | Extender si hace falta, no modificar los existentes |
| Queries de `meal_logs` que ya funcionan | Solo agregar query de aggregación nueva, no modificar las existentes |

---

## Qué SÍ puede agregar si falta

### Base de datos
```sql
-- Solo si no existe:
CREATE TABLE weight_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg DECIMAL(5,2) NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)  -- un registro por día por usuario
);

-- RLS:
ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own weight logs"
  ON weight_logs FOR ALL USING (auth.uid() = user_id);
```

### Hooks nuevos permitidos
```typescript
// useWeightLogs(userId: string, limit?: number)
// → devuelve WeightLog[] ordenados por date ASC

// useDailyCompliance(userId: string, year: number, month: number)
// → devuelve DayCompliance[] con { date, calories_actual, protein_actual, status: 'empty'|'partial'|'complete' }

// useBMI(weightKg: number | null, heightCm: number | null)
// → devuelve { bmi: number | null }
// Implementación: si alguno es null → return { bmi: null }
// bmi = weightKg / Math.pow(heightCm / 100, 2)
```

### Componentes nuevos permitidos
```
src/components/metrics/WeightProgressCard.tsx
src/components/metrics/WeightProgressExpanded.tsx
src/components/metrics/WeightSparkline.tsx
src/components/metrics/WeightChip.tsx
src/components/metrics/BMICard.tsx
src/components/metrics/BMIChip.tsx
src/components/metrics/ComplianceStrip.tsx       // 7 días dashboard
src/components/metrics/ComplianceDayDot.tsx      // átomo: círculo de estado
src/components/metrics/ComplianceWeekGrid.tsx    // vista semanal analytics
src/components/metrics/ComplianceMonthCalendar.tsx // vista mensual analytics
src/components/metrics/DayComplianceIndicator.tsx  // header diary
```

### Queries de aggregación permitidas
```typescript
// Aggregación cumplimiento mensual — ejemplo de estructura:
// SELECT date, SUM(calories) as cal_total, SUM(protein) as prot_total
// FROM food_entries
// JOIN meal_logs ON meal_logs.id = food_entries.meal_log_id
// WHERE meal_logs.user_id = $userId
//   AND date >= $startOfMonth AND date <= $endOfMonth
// GROUP BY date
// Codex debe adaptar a nombres reales de tablas/columnas del repo.
```

---

## Condiciones para NO implementar algo

| Condición | Acción |
|-----------|--------|
| `weight_logs` no existe Y usuario nunca ingresó peso | No mostrar WeightProgressCard ni WeightChip. Ocultar silenciosamente. |
| `profiles.weight_kg` o `profiles.height_cm` es null | No mostrar BMICard ni BMIChip. Sin mensaje de error. |
| `meal_logs` no tiene registros del mes | Mostrar calendario con todos los días en estado "vacío". No crashear. |
| Motor nutricional no tiene campos de meta en profiles | Codex debe identificar dónde están las metas antes de implementar cumplimiento. No asumir columnas. |
| Componente de peso ya existe con datos reales | No crear componente paralelo. Solo aplicar tokens visuales al existente. |
| Query de aggregación tarda >2s en producción | Considerar caché local con `useMemo` o query paginada por semana. No crear endpoint dedicado salvo que sea necesario. |

---

## Umbrales de cumplimiento — validación requerida

Codex debe responder estas preguntas antes de implementar la lógica de estados:

1. ¿Existen columnas `calorie_goal`, `protein_goal` en `profiles`? ¿O en tabla separada?
2. ¿El motor nutricional calcula `calories_consumed` por día en alguna query existente?
3. ¿Existen tests que validen los cálculos de metas? No alterar esa lógica.
4. Propuesta de umbrales (sujeta a datos reales):
   - **Completo**: `calories_actual >= calorie_goal * 0.90` AND `protein_actual >= protein_goal * 0.85`
   - **Parcial**: hay registros del día pero no alcanza umbrales de completo
   - **Vacío**: sin registros de comidas ese día
5. Si las metas no existen como dato, el sistema de cumplimiento no se implementa hasta que existan.

---

## Notas de integración en rutas reales

```
/dashboard    → Añadir <WeightProgressCard /> y <ComplianceStrip /> al final del scroll,
                debajo de sección "Today's Meal". Condicionales.

/analytics    → Añadir tabs o secciones: "Peso" (WeightProgressExpanded) + "BMI" (BMICard)
                + "Cumplimiento" (ComplianceWeekGrid + ComplianceMonthCalendar).
                No reemplazar tabs existentes de Calories/Macros/Nutrients.

/diary        → Añadir <DayComplianceIndicator /> en el header, junto a la fecha.
                Solo indicador del día actual.

/settings     → Añadir <WeightChip /> y <BMIChip /> en sección de datos del perfil.
                Solo lectura.
```
