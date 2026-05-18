# CODEX_IMPLEMENTATION_RULES.md — Fase 4: Captura y Reutilización

---

## Regla general de Fase 4

Codex solo aplica cambios visuales (clases Tailwind, tokens CSS, estructura JSX de presentación) sobre componentes existentes. No modifica lógica, no cambia APIs, no refactoriza hooks.

---

## 4.A BarcodeFlow — Reglas

### ✅ SÍ rediseñar:
- Wrapper visual de la pantalla de escaneo (overlay, viewfinder, botones flotantes)
- Animación CSS de la línea de escaneo (si no existe, agregar `@keyframes scanLine`)
- Estilos de toast para estados: `not_found`, `error`
- Bottom sheet `ScanResultSheet`: layout, pills macro, CTA buttons, handle bar
- Skeleton loading del sheet mientras carga datos OFF

### ❌ NO tocar:
- Lógica de inicialización de cámara (`getUserMedia`, permisos)
- Integración Open Food Facts: fetch, parsing, manejo de respuesta
- Callbacks de confirmación (el `onConfirm` que dispara el log)
- Overrides o correcciones manuales de producto OFF
- Validación de código de barras

### Regla de overlay:
El overlay oscuro en bordes DEBE aplicarse con `box-shadow: inset 0 0 0 9999px rgba(0,0,0,0.5)` sobre el contenedor del viewfinder, NO sobre el `<video>` directamente. Verificar z-index para que los botones flotantes queden sobre el overlay.

### Regla de viewfinder:
Las esquinas del frame de escaneo se implementan con un `<div>` absoluto posicionado, usando pseudoelementos o SVG. NO usar `border` completo en el rectángulo (solo las 4 esquinas en L).

```css
/* Esquema de esquina — adaptar a token */
.scan-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border-color: var(--color-white);
  border-style: solid;
  border-width: 0;
}
.scan-corner.tl { top: 0; left: 0; border-top-width: 3px; border-left-width: 3px; }
.scan-corner.tr { top: 0; right: 0; border-top-width: 3px; border-right-width: 3px; }
.scan-corner.bl { bottom: 0; left: 0; border-bottom-width: 3px; border-left-width: 3px; }
.scan-corner.br { bottom: 0; right: 0; border-bottom-width: 3px; border-right-width: 3px; }
```

### Regla de animación:
```css
@keyframes scanLine {
  0%   { top: 0; }
  50%  { top: calc(100% - 2px); }
  100% { top: 0; }
}
.scan-line {
  position: absolute;
  left: 0; right: 0;
  height: 2px;
  background: var(--color-primary);
  animation: scanLine 1.5s ease-in-out infinite;
}
```
Aplicar solo cuando el estado del componente sea `scanning`. Si el componente usa un estado booleano distinto, Codex debe mapear al estado correspondiente.

---

## 4.B Scan Results — Reglas

### ✅ SÍ rediseñar:
- Layout del bottom sheet resultado: handle, imagen, nombre, pills macro, accordion detalles, chips ingredientes, CTAs
- Colores por macro (ver tokens)
- Skeleton loading (3 pills grises con `animate-pulse`)
- Estado "no encontrado": mensaje + CTA "Buscar manualmente"
- Selector de porción inline

### ❌ NO tocar:
- Fetch a OFF ni parsing del response
- Validación o confirmación del log nutricional
- Cálculo real de macros por porción (solo visual; si ya está implementado, respetar la función existente)
- Ninguna tabla Supabase directamente

### Regla de pills macro:
Cada pill tiene color de valor específico por macro. NO usar el mismo color para todos:

| Macro | Color valor |
|-------|-------------|
| Proteína | `--color-macro-protein` (#4A90D9 azul) |
| Calorías | `--color-primary` (#34C759 verde) |
| Grasa | `--color-macro-fat` (#FF9500 naranja) |
| Carbohidratos | `--color-macro-carbs` (#FF3B30 coral) |

### Regla de fallback:
Si `product.image_url` es null/undefined → mostrar div con `--color-surface-alt` + icono SVG de alimento genérico. NO romper el componente.

Si cualquier `nutriments.*` es null → mostrar `"—"` en el pill correspondiente. NO calcular ni inventar el valor.

### Regla de CTA "Guardar en frecuentes":
Codex debe verificar en el repositorio si existe endpoint o función para guardar un alimento escaneado como frecuente/favorito. Si NO existe → el botón queda visible pero desactivado (opacidad 0.5, `cursor: not-allowed`) con tooltip "Próximamente". Marcar como TODO en el código.

---

## 4.C RecipeBuilder — Reglas

### ✅ SÍ rediseñar:
- Layout de la lista de recetas en `/recipes`
- Recipe card visual (imagen, nombre, kcal, count ingredientes, pills macro compactos)
- Estado vacío de lista
- Layout del formulario RecipeBuilder: secciones nombre, ingredientes, preview, instrucciones
- Preview nutricional card (solo estilos, no lógica de cálculo)
- Botón ♡ guardado (solo toggle visual de clase)
- FAB o botón header "Nueva receta"

### ❌ NO tocar:
- POST de receta a `/api/recipes`
- Lógica de ingredientes (agregar, quitar, calcular)
- Motor nutricional interno
- Validaciones de formulario
- Estado de ingredientes en RecipeBuilder (no refactorizar useState interno)

### Regla de recipe card:
La card de receta es un componente de presentación. Codex debe identificar el componente existente que renderiza cada receta en lista y aplicar los estilos ahí. Si no existe un componente separado, extraer el markup a `RecipeCard` y aplicar tokens.

### Regla del FAB:
El botón "Nueva receta" puede ser un FAB circular fijo en bottom-right (`position: fixed; bottom: 80px; right: 20px;`) o un botón en el header. Codex elige según el layout existente. Si hay bottom navigation, el FAB debe quedar sobre ella con `z-index` correcto y `bottom` mayor al alto del nav.

### Regla de preview nutricional:
Si `RecipeBuilder` ya calcula el total nutricional en tiempo real → solo aplicar estilos a la sección de preview. Si NO lo hace → mostrar la sección solo cuando haya al menos 1 ingrediente con datos completos. NO inventar totales.

---

## 4.D FrequentMeals — Reglas

### ✅ SÍ rediseñar:
- Wrapper de la pantalla FrequentMeals
- Tab switcher pill (componente reutilizable `TabSwitcher` si se crea)
- Grid de alimentos frecuentes
- Cell alimento individual
- Cell "+" agregar
- Lista de recetas guardadas en tab Recetas
- Ambos estados vacíos

### ❌ NO tocar:
- Query de datos de FrequentMeals (cómo se determina qué es "frecuente")
- Lógica de ordenamiento
- Cualquier POST para marcar como favorito (solo rediseñar si ya existe)

### Regla de datos:
Codex debe validar el shape real del array retornado por `FrequentMeals`:
- Si retorna `{ id, name, calories, protein, fat, carbs, image_url }` → mapear directamente
- Si retorna shape distinto → adaptar el mapeo visual sin cambiar la query

### Regla de tab activo:
El tab activo usa `--color-primary` como fondo con texto blanco. El tab inactivo usa `--color-surface-alt` con texto `--color-text-muted`. Implementar con estado local `activeTab: 'foods' | 'recipes'`, NO con routing (no crear subrutas para los tabs).

### Regla de estado vacío:
Ambos estados vacíos DEBEN tener CTA funcional:
- Tab alimentos vacío → CTA navega a `FoodSearch`
- Tab recetas vacío → CTA navega a `/recipes`
NO mostrar datos de ejemplo ni placeholders falsos.

---

## Reglas generales de Fase 4

1. **No inventar datos.** Si la API retorna vacío, mostrar estado vacío. Never hardcode food names o nutrient values.
2. **No crear favoritos sociales.** "Favoritos" = frecuentes + guardados propios del usuario.
3. **No tocar `.env`.** No agregar ni cambiar variables de entorno.
4. **No tocar Supabase client/auth.** Si un CTA requiere una nueva tabla, marcar como TODO + Codex debe validar con el equipo.
5. **Respetar z-index del app shell.** Bottom navigation tiene z-index base definido en Fase 1. Modals/sheets deben estar por encima.
6. **Mobile only.** Todos los layouts de esta fase son para 390px–430px. No agregar breakpoints desktop.
7. **Skeleton loading obligatorio.** BarcodeFlow sheet y FrequentMeals deben tener skeleton loading visible mientras cargan datos reales.
