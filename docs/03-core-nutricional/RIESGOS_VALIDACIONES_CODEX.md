# RIESGOS_VALIDACIONES_CODEX.md — Fase 3: Core Nutricional

---

## Tabla de riesgos

| # | Riesgo | Acción requerida |
|---|---|---|
| R1 | El semicírculo calórico requiere SVG dinámico con `stroke-dasharray` / `stroke-dashoffset`. Puede no existir este componente en el repo. | Verificar `src/components/ui/*`. Si no existe `ProgressRing` o similar: crear componente SVG puro sin librerías nuevas. |
| R2 | `day-summary` puede no devolver `target_kcal` si el usuario no completó el onboarding. | Si `target_kcal` es null: mostrar consumed sin arco de progreso, o arco sin referencia de meta. No romper layout. |
| R3 | Enum de `meal_type` en `meal_logs`. Figma muestra Breakfast/Lunch/Dinner/Snacks en inglés. El repo puede tener valores diferentes o en español. | Verificar enum real. Hacer el mapeo de label de display en la capa de UI, no en DB. |
| R4 | `AddMealLogModal` puede tener lógica de múltiples unidades de porción compleja. El toggle (½ / 1 / 2 serving) puede no mapear directamente al payload. | Revisar interfaz actual del modal antes de rediseñar. Solo cambiar estilos. No tocar lógica de conversión de unidades. |
| R5 | `FoodSearch` usa debounce propio. Rediseñar solo input y result items. | No agregar `onChange` ni `useEffect` nuevos. No duplicar handlers de búsqueda. |
| R6 | Secciones Water y Activity aparecen en el Figma del dashboard. | No renderizar. Si existen en el componente actual: eliminar o comentar esas zonas. No crear nuevos states para ellas. |
| R7 | Proteína del día como posible reemplazo de Water card. Solo renderizar si `day_summary` devuelve ese campo. | Verificar campos exactos que devuelve `day_summary`. Si `protein_g` no existe en la respuesta: no renderizar ninguna card de reemplazo. |
| R8 | El selector de fecha horizontal en diary puede necesitar scroll horizontal. | Verificar si `DayView` ya tiene navegación de fecha y qué componente la maneja. No proponer nueva lógica de fecha: solo rediseñar el componente existente. |
| R9 | Delete/edit de meal log. Figma muestra icono hamburger menu. | Solo rediseñar si delete/edit ya existe en `DayView` o `AddMealLogModal`. No implementar nueva lógica de eliminación. |
| R10 | Preview nutricional del modal debe reflejar gramaje en tiempo real. | No tocar el cálculo real. Solo bindear el resultado del motor al display de pills. Si el cálculo no es reactivo por defecto, no agregar nueva reactividad. |

---

## Checklist de validaciones previas a implementación

### Antes de tocar Dashboard
- [ ] Confirmar qué campos devuelve `day-summary` exactamente (nombres de campos, tipos).
- [ ] Confirmar si `target_kcal` puede ser null y cuándo.
- [ ] Confirmar si ya existe algún `ProgressRing` o componente de arco en `src/components/ui/`.

### Antes de tocar Diary
- [ ] Confirmar enum real de `meal_type` en la base de datos / tipos TypeScript.
- [ ] Confirmar si `DayView` ya tiene un selector de fecha y cómo funciona.
- [ ] Confirmar si existe lógica de delete en `DayView`.

### Antes de tocar FoodSearch
- [ ] Confirmar si `FrequentMeals` o similar devuelve lista de frecuentes/recientes.
- [ ] Confirmar cómo está implementado el debounce actual (no duplicar).

### Antes de tocar AddMealLogModal
- [ ] Revisar interfaz actual del modal: props, estado interno, cómo maneja unidades.
- [ ] Confirmar cómo se calcula el preview nutricional (¿reactivo a gramaje? ¿cuándo se recalcula?).
- [ ] Confirmar qué meal types acepta el payload del POST.
