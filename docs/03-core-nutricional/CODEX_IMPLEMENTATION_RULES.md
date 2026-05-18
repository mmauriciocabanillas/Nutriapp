# CODEX_IMPLEMENTATION_RULES.md — Fase 3: Core Nutricional

---

## Qué SÍ rediseñar (solo CSS / clases / estructura visual)

- Contenedor del Dashboard: padding, fondo, header layout.
- Card calórica: implementar semicírculo SVG con tokens de color. Bindear a datos existentes.
- Card macros: barras de progreso con colores por macro (carbs=coral, fat=naranja, protein=lila).
- Meal rows en dashboard y diary: rediseñar card con fondo verde-suave, ícono, texto, chevron.
- FoodSearch: rediseñar input, result items, estados empty/error/loading.
- AddMealLogModal: rediseñar bottom sheet, selector porción, preview pills, CTA.
- Skeleton loaders para cada sección.
- Selector de fecha horizontal en diary.

---

## Qué NO tocar

- `fetch` de `day-summary`, `meal-logs`, `foods`.
- Payload del POST en `AddMealLogModal`.
- Lógica de `delete` de meal log (solo rediseñar si ya existe visualmente).
- Agrupación de `meal_type` — usar enum existente tal cual.
- Debounce del `FoodSearch`.
- Cálculo de preview nutricional — solo bindear resultado al display.
- Queries de Supabase.
- Tipos/interfaces de datos.
- Variables `.env`.
- Hooks existentes.

---

## Secciones Figma EXCLUIDAS — no implementar

| Sección Figma | Motivo |
|---|---|
| Water section (dashboard) | No existe dato real |
| Activity section (dashboard) | No existe dato real |
| "Hot Now" / "Trending" en search | No es funcionalidad de la app |
| Food rating A-E | Fuera de alcance aprobado |
| Artículos/blog posts | Fuera de alcance aprobado |
| "Active/Inactive" agrupación diary | No corresponde a lógica real del repo |

---

## Reemplazos aprobados

| Figma original | Reemplazo aprobado |
|---|---|
| Water card | Si `day_summary` devuelve proteína del día: card "Proteína Xg de Yg". Si no: no renderizar. |
| Activity card | No renderizar. |
| "Active/Inactive" en diary | Usar agrupación real de `meal_type` del repo. |
| Food rating A-E en resultados | No mostrar ningún rating. |

---

## Nomenclatura de clases sugerida

```
.dashboard-calorie-ring
.dashboard-macro-section
.macro-bar
.macro-bar--carbs
.macro-bar--fat
.macro-bar--protein
.meal-group-card
.meal-group-card--empty
.meal-row
.food-search-input
.food-search-results
.food-result-item
.food-result-item__name
.food-result-item__meta
.add-meal-modal
.add-meal-modal__handle
.add-meal-modal__serving-toggle
.nutritional-preview-pills
.nutritional-preview-pill
.nutritional-preview-pill--kcal
.nutritional-preview-pill--carbs
.nutritional-preview-pill--fat
.nutritional-preview-pill--protein
.empty-state
.empty-state__icon
.skeleton-card
.date-strip
.date-strip__item
.date-strip__item--active
```

---

## Reglas generales de implementación

1. **Mobile-first fijo:** ancho máximo 430px, centrado en viewport. No romper en desktop.
2. **No usar datos hardcodeados:** si un campo no llega del API, mostrar `--` o no renderizar.
3. **No crear nuevos endpoints:** solo consumir los existentes (`day-summary`, `meal-logs`, `foods`).
4. **SVG del anillo calórico:** usar `stroke-dasharray` + `stroke-dashoffset` calculado desde `consumed_kcal / target_kcal`. Si `target_kcal` es null: anillo sin progreso o no renderizar arco.
5. **Bottom sheet modal:** usar animación `translateY` desde 100% → 0. No librerías nuevas salvo que ya existan en el repo.
6. **Skeleton loaders:** deben tener las mismas dimensiones que el contenido real para evitar layout shift.
7. **Tokens:** siempre usar variables CSS definidas en `lifeFit-tokens.css`. No hardcodear colores ni tamaños en los componentes.

---

## Validaciones que Codex debe hacer antes de implementar

- [ ] Verificar si existe `ProgressRing` o similar en `src/components/ui/*`.
- [ ] Verificar enum real de `meal_type` en Supabase / tipos del proyecto.
- [ ] Verificar campos exactos que devuelve `day-summary` (especialmente `target_kcal`, `protein_g`).
- [ ] Verificar si `AddMealLogModal` ya tiene lógica de unidades de porción y cómo funciona.
- [ ] Verificar si `DayView` ya tiene navegación de fecha y qué componente la maneja.
- [ ] Verificar si `FoodSearch` ya tiene lista de frecuentes/recientes disponible.
