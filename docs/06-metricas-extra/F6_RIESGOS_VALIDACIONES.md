# Riesgos y Validaciones para Codex — Fase 6

---

## Checklist de validación previa (ejecutar antes de implementar)

### weight_logs
- [ ] Confirmar existencia de tabla en Supabase: `weight_logs` o nombre equivalente.
- [ ] Confirmar columnas mínimas: `user_id`, `weight_kg`, `date`.
- [ ] Confirmar RLS activa para que usuario solo vea sus propios logs.
- [ ] Confirmar si existe hook/query que ya consume estos datos.
- [ ] Confirmar si `WeekChart` o `MonthChart` ya muestra evolución de peso — si sí, no duplicar.
- [ ] Confirmar si existe acción para insertar nuevo registro de peso.

### profiles / metas nutricionales
- [ ] Confirmar que `profiles.weight_kg` y `profiles.height_cm` existen y son poblados en onboarding.
- [ ] Confirmar qué campos de `profiles` o tabla de goals contienen `calorie_goal` y `protein_goal`.
- [ ] Si las metas no existen como columnas reales → NO implementar lógica de cumplimiento hasta que existan.

### meal_logs / food_entries
- [ ] Confirmar nombres reales de tablas que almacenan registros de comidas con fecha.
- [ ] Confirmar si existe query de aggregación (SUM de calorías+proteína por fecha por user).
- [ ] Si no existe → crear `useDailyCompliance` hook con query GROUP BY date.

### Motor nutricional
- [ ] Confirmar que ninguna de las queries nuevas modifica tablas que alimentan el motor nutricional.
- [ ] Solo leer. Nunca escribir en tablas del motor desde componentes de métricas.

---

## Tabla de riesgos completa

| # | Riesgo | Probabilidad | Impacto | Mitigación |
|---|--------|-------------|---------|------------|
| 1 | `weight_logs` no existe en DB | Media | Alto | Crear tabla con migración mínima. Validar antes de UI. |
| 2 | WeightChart ya existe y duplicaría | Media | Medio | Codex audita `WeekChart`/`MonthChart` antes de crear componente nuevo. |
| 3 | Metas nutricionales no en `profiles` | Alta | Alto | Codex identifica tabla real de goals. No asumir nombre de columna. |
| 4 | Umbrales de cumplimiento no definidos en codebase | Alta | Alto | Definir solo después de validar motor nutricional. No hardcodear. |
| 5 | BMI con datos desactualizados de perfil | Baja | Bajo | Siempre leer `profiles` live al montar componente. No cachear indefinidamente. |
| 6 | Aggregation mensual lenta para usuarios con muchos logs | Baja | Medio | Limitar query al mes visible. Agregar índice en `(user_id, date)` si falta. |
| 7 | Calendario mensual con crash en meses sin datos | Baja | Medio | Si query retorna vacío → mostrar todos los días en estado "empty". |
| 8 | Sparkline con <2 puntos causa error de render | Baja | Bajo | Guard: si `weightLogs.length < 2` → mostrar solo valor actual sin gráfico. |
| 9 | Tap en día de calendario con fecha null/inválida | Baja | Bajo | Validar fecha antes de construir query param. Solo días válidos del mes son interactivos. |
| 10 | Componente BMI renderiza con height_cm = 0 (división por cero) | Media | Alto | Guard explícito: `if (!heightCm || heightCm <= 0) return null`. |

---

## Notas finales

- Ningún componente de esta fase debe renderizar si sus datos prerequisito son null/vacío. Fallar silenciosamente.
- Ningún componente de esta fase debe mostrar mensajes diagnósticos, clínicos o recomendaciones médicas.
- Si Codex no puede confirmar alguna de las validaciones del checklist, debe pausar esa sub-tarea y reportar al desarrollador antes de continuar.
- Los tokens CSS y JSON de esta fase se fusionan con el archivo global `lifeFit-tokens.css` existente. No reemplazar tokens globales.
