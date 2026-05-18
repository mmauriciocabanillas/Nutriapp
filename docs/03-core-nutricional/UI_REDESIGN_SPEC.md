# UI_REDESIGN_SPEC.md — Fase 3: Core Nutricional

---

## 3.1 Dashboard "Good Morning"

**Ruta:** `/dashboard` → componente `DayView` (o wrapper de página)

### Layout general

- Header: avatar del usuario (izquierda), fecha con dropdown (centro), botón acción secundaria (derecha, ej. diario/calendario).
- Saludo: "Good Morning [nombre] 🌤️" — texto grande, bold. Subtítulo dinámico solo si hay dato real (ej. "Llevas X kcal registradas hoy").
- Card principal: semicírculo de progreso calórico.
- Card secundaria: macros horizontales (Carbs / Fat / Protein).
- Sección "Today's Meal": lista de comidas del día.
- **EXCLUIR:** sección Water, sección Activity (no existen como dato real).
- **REEMPLAZAR Water/Activity por:** card de "Proteína del día" o "Calorías restantes" si el motor lo entrega, o simplemente no renderizar esa zona.

### Card calórica (semicírculo)

- Fondo: `--card-calorie-bg` (#F0FAF3).
- Arco SVG: stroke verde degradado de `--ring-stroke-active` a `--ring-stroke-track`.
- Centro: ícono gota verde + label "Calories" + número grande (dato real: `consumed_kcal`) + subtext "of X kcal" (dato real: `target_kcal`).
- Si no hay dato real aún: mostrar `--` no `0`.

### Card macros (2–3 columnas)

- Carbs: valor en g, label, barra progress coral.
- Fat: valor en g, label, barra progress naranja.
- Protein: tercera columna si hay espacio. Barra progress lila.
- Porcentaje sobre meta a la derecha de cada barra.

### Sección Today's Meal

- Header: "Today's Meal" bold + botón `...` o `+` pill oscuro.
- Meal rows: ícono comida + nombre (Breakfast/Lunch/Dinner/Snacks según agrupación real) + "X Foods — Y / Z kcal" + chevron.
- Tap → navega a `/diary` con filtro de meal type.
- Estado empty per-meal: "0 Foods — 0 / X kcal" en color muted.

### Mapeo visual Figma → componente real

| Figma | Dato real |
|---|---|
| Semicírculo "Calories 1739 kcal of 2925" | `day_summary.consumed_kcal` / `profile.target_kcal` |
| "134g Total carbs 28%" | `day_summary.carbs_g` + porcentaje vs meta |
| "94g Total fat 81%" | `day_summary.fat_g` + porcentaje vs meta |
| Breakfast "3 Foods — 582/631 kcal" | `meal_logs` agrupados por tipo |
| Water 570/2000ml | **EXCLUIDO** — no existe dato real |
| Activity -545 kcal burnt | **EXCLUIDO** — no existe dato real |

---

## 3.2 Diary / Comidas del día

**Ruta:** `/diary` → `DayView`

### Header

- Flecha back (izquierda) + título "Day's meals" (centro).
- Selector de fecha horizontal tipo scroll (días de la semana visibles, día activo resaltado en pill verde oscuro).

### Agrupación de comidas

- Figma muestra "Active" / "Inactive" — **NO usar esta lógica** si no existe en repo.
- Usar agrupación real del proyecto (Breakfast / Lunch / Dinner / Snacks, o lo que `meal_logs` devuelva).
- Cada grupo = card con fondo `--meal-card-bg-active`, ícono, nombre, kcal totales, icono hamburger menu.

### Meal card por grupo

- Fondo verde suave si tiene items, fondo gris suave si está vacío.
- Al tap → expande lista de alimentos dentro del grupo.
- Botón `+` dentro de cada grupo para añadir alimento.

### Resumen diario

- Total kcal del día (footer sticky o top).
- Opcionalmente: macros en miniatura.

### Estados

| Estado | UI |
|---|---|
| Empty (día sin registros) | Ilustración simple + "No has registrado comidas hoy" + CTA "Añadir comida" |
| Loading | Skeleton cards en lugar de meal cards |
| Error | "No se pudieron cargar tus comidas" + botón reintentar |

### Delete / Edit

- Solo si ya existe en `DayView` o `AddMealLogModal`. No proponer nueva lógica.
- Si existe: swipe-left o botón × visible en cada food item dentro del grupo.

---

## 3.3 Food Search

**Componente:** `FoodSearch` (modal o página)

### Input

- Barra full-width con ícono lupa izquierda + botón X para limpiar (visible solo con texto).
- Placeholder: "Buscar alimento..."
- Debounce: **no tocar lógica existente**.

### Estados

| Estado | UI |
|---|---|
| Inicial/vacío | Lista de frecuentes o recientes si existen, o campo vacío limpio |
| Buscando | Spinner dentro del input o skeleton list |
| Con resultados | Lista: nombre + macros resumidos (kcal, proteína) + botón `+` |
| Sin resultados | Ícono canasta vacía + "Sin resultados para '[query]'" + sugerencia |
| Error | "Error al buscar. Intenta de nuevo." + botón reintentar |

### Result item

- Ícono/emoji o thumbnail genérico.
- Nombre del alimento (bold).
- Kcal + macro resumido en texto muted.
- Botón `+` derecha → abre `AddMealLogModal`.

### Mapeo Figma → real

| Figma | Real |
|---|---|
| "Hot Now" / "Trending" | **EXCLUIDO** — reemplazar por frecuentes si existen |
| Artículos con imagen | **EXCLUIDO** — no es funcionalidad de la app |
| "No Results Found" ícono canasta | Mantener estado empty con mismo ícono |
| Food rating A-E en resultados | **EXCLUIDO** — no implementar |

---

## 3.4 Add Food / Add Meal Modal

**Componente:** `AddMealLogModal`

### Flujo

1. Usuario toca `+` en meal group → modal se abre desde abajo (bottom sheet).
2. Selección de tipo de comida si no viene pre-seleccionada del contexto.
3. Campo gramaje/porción: input numérico + selector de unidad (según API real).
4. Preview nutricional: kcal, carbs, fat, protein calculados al vuelo según gramaje.
5. Botón "Añadir" → POST real → cierra modal → actualiza DayView.

### Layout modal

- Handle bar en top (pill).
- Header: nombre del alimento seleccionado + botón editar si aplica.
- Selector de porción: 3 opciones tipo toggle (½ / 1 / 2 serving) + input manual.
- Preview nutricional: 4 pills horizontales (Kcal / Carbs / Fat / Protein).
- CTA primary: "Agregar a [MealType]".
- Botón cancelar: texto link abajo.

### Estados

| Estado | UI |
|---|---|
| Loading (guardando) | CTA spinner, input deshabilitado |
| Error al guardar | Toast o inline error en rojo bajo CTA |
| Éxito | Modal cierra, diary actualiza |

### Datos reales esperados

- Nombre del alimento: `food.name`
- Kcal por porción: calculado desde motor nutricional real
- Macros: `carbs_g`, `fat_g`, `protein_g` del motor real
- Meal types: enum real del proyecto
- Unidades de porción: las que devuelve la API, no inventar
