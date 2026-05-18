# UI_PHASE_PLAN.md — Fase 3: Core Nutricional

---

## Orden interno de implementación recomendado

| Paso | Tarea | Componente/Ruta |
|---|---|---|
| 1 | Definir tokens de esta fase antes de tocar componentes | `lifeFit-tokens.css` |
| 2 | Dashboard shell: header + saludo + card calórica semicírculo | `DayView` / `/dashboard` |
| 3 | Card macros: barras de progreso con colores reales | `DayView` |
| 4 | Sección Today's Meal en dashboard: meal rows con datos reales | `DayView` |
| 5 | Diary / DayView: selector fecha + lista de grupos + estados | `/diary` → `DayView` |
| 6 | FoodSearch: input + estados + result list | `FoodSearch` |
| 7 | AddMealLogModal: selección porción + preview pills + guardado | `AddMealLogModal` |
| 8 | Validación E2E: flujo completo cargar → buscar → agregar → ver | Todos |

---

## Componentes probables a rediseñar (solo estilos, no lógica)

- `DayView` — dashboard y diary
- `FoodSearch` — input y listado
- `AddMealLogModal` — bottom sheet completo
- `FrequentMeals` — si se usa como "recientes" en search
- Componentes base: `Card`, `ProgressBar`, `BottomSheet`, `Input`, `Button`

---

## Riesgos por componente

| Componente | Riesgo |
|---|---|
| Card calórica | Puede requerir SVG custom para el arco. Validar si existe `ProgressRing` en `src/components/ui/*` |
| Diary — agrupación | Depende del enum real de `meal_type`. Mapear en capa de display, no en DB |
| AddMealLogModal | Lógica de porción puede ser compleja. Solo rediseñar capa visual |
| FoodSearch | Tiene debounce propio. No duplicar handlers |
| Dashboard — reemplazo Water/Activity | Solo renderizar si `day_summary` devuelve el campo. Si no existe, no renderizar zona |

---

## Validaciones funcionales mínimas post-implementación

- [ ] Dashboard carga con dato real de kcal del día (`consumed_kcal`)
- [ ] Macros muestran porcentaje vs meta real (`target_*`)
- [ ] Diary muestra comidas agrupadas del día actual
- [ ] Cambiar fecha en diary actualiza los datos correctamente
- [ ] FoodSearch retorna resultados reales de la API
- [ ] Agregar alimento actualiza diary y dashboard sin reload completo
- [ ] Estado empty del diary se muestra cuando no hay registros
- [ ] Modal cierra correctamente tanto en éxito como en error
- [ ] Preview nutricional en modal refleja gramaje ingresado (cálculo real)
- [ ] Skeleton visible durante carga inicial del dashboard

---

## Dependencias entre pasos

```
tokens → dashboard shell → macros → meal rows → diary → food search → modal → E2E
```

No pasar al siguiente paso sin validar el anterior con datos reales.
