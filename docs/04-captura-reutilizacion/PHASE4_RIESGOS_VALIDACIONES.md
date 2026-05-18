# Riesgos y Validaciones para Codex — Fase 4: Captura y Reutilización

---

## R1 — BarcodeFlow: stream de cámara vs overlay CSS

**Riesgo:** El overlay y las esquinas del viewfinder pueden no verse si el `<video>` de cámara tiene `z-index` mayor o `position: relative` sin stacking context.

**Validación requerida:**
- Codex debe inspeccionar el DOM de `BarcodeFlow` para identificar el elemento `<video>` o `<canvas>` del stream.
- El overlay DIV debe estar en el mismo stacking context, con `z-index` explícitamente mayor.
- Si la librería de barcode (ej: `zxing`, `quagga`, `html5-qrcode`) genera su propio canvas, el overlay debe ir ENCIMA del canvas, no del body.

---

## R2 — Open Food Facts: campos ausentes

**Riesgo:** OFF retorna respuestas con campos altamente variables. Un producto puede tener `nutriments.proteins_100g` pero no `nutriments.fat_100g`. El componente puede crashear si asume todos los campos presentes.

**Validación requerida:**
- Codex debe verificar que el código existente de `BarcodeFlow` ya maneja campos opcionales.
- Si no los maneja: agregar optional chaining (`product?.nutriments?.fat_100g ?? null`) en la capa de display.
- NO modificar la capa de fetch ni el schema de validación.

---

## R3 — FrequentMeals: existencia y shape de datos

**Riesgo:** No se sabe si `FrequentMeals` component/query retorna alimentos frecuentes por frecuencia de uso (calculado desde logs) o por marcado explícito del usuario. El shape del objeto puede ser distinto al esperado.

**Validación requerida:**
- Codex debe buscar en el repo: `FrequentMeals` component → identificar la query Supabase o el hook que lo alimenta.
- Confirmar el shape: `{ id, name, calories, ... }` o diferente.
- Si la query no existe aún → el componente visual puede crearse con prop `items: FrequentItem[]` y marcar el hook como TODO.

---

## R4 — Recetas guardadas: campo en Supabase

**Riesgo:** Puede no existir un campo `is_saved` o `is_favorite` en la tabla de recetas. El botón ♡ no tiene dónde persistir.

**Validación requerida:**
- Codex debe revisar el schema de la tabla `recipes` (o la que corresponda) en el repo/migrations.
- Si no existe campo → el botón ♡ es solo visual sin persistencia por ahora. Marcar con TODO en el componente.
- NO agregar migraciones de Supabase sin aprobación del equipo.

---

## R5 — "Guardar en frecuentes" desde Scan Results

**Riesgo:** No hay certeza de que exista un endpoint o función para guardar un alimento escaneado como frecuente.

**Validación requerida:**
- Codex debe buscar en `/api/*` y en los hooks si hay alguna función `addToFrequent` o `saveFoodItem`.
- Si existe → conectar el CTA secundario del sheet.
- Si no existe → CTA visible pero desactivado con `disabled` y tooltip. Marcar como TODO.

---

## R6 — RecipeBuilder: tipo de navegación (modal vs ruta)

**Riesgo:** No está claro si `RecipeBuilder` se abre como modal/sheet dentro de `/recipes` o como subruta (ej: `/recipes/new`).

**Validación requerida:**
- Codex debe verificar el routing actual de `/recipes` en `app/recipes/`.
- Si es subruta: el FAB debe usar `router.push('/recipes/new')`.
- Si es modal: el FAB debe togglear estado local `showBuilder: true`.
- El rediseño visual aplica en cualquier caso; solo el trigger cambia.

---

## R7 — Preview nutricional en RecipeBuilder

**Riesgo:** El preview de macros totales puede no estar implementado en tiempo real. Si se anima un total que no existe aún, puede mostrar 0 o NaN.

**Validación requerida:**
- Codex debe verificar si `RecipeBuilder` tiene lógica de `totalNutrients` calculado.
- Si existe → solo aplicar estilos al contenedor existente.
- Si no existe → mostrar la card de preview pero solo cuando `ingredients.length > 0` y renderizar el valor que exista (aunque sea parcial). No mostrar "0 kcal" como si fuera correcto.

---

## R8 — iOS Safari: permisos de cámara

**Riesgo:** En iOS Safari, `getUserMedia` requiere HTTPS y el usuario debe aceptar el permiso explícitamente. Si el permiso es rechazado, `BarcodeFlow` puede quedar en pantalla negra sin feedback.

**Validación requerida:**
- Codex debe confirmar que ya existe manejo de error de permiso en `BarcodeFlow`.
- Si no existe: agregar un estado de error de permiso con mensaje visible y CTA de "Buscar manualmente" que navega a `FoodSearch`.
- Solo agregar el estado visual; no modificar la lógica de `getUserMedia`.

---

## R9 — Bottom sheet: conflicto con bottom navigation

**Riesgo:** El bottom sheet de resultados de scan puede quedar tapado por el bottom navigation si el z-index no está correctamente configurado.

**Validación requerida:**
- Bottom navigation definida en Fase 1 tiene un z-index base. El bottom sheet debe tener z-index mayor.
- Si `BarcodeFlow` es fullscreen (por encima del nav): verificar que el sheet sea un portal/fixed que no quede bajo el nav.
- El sheet debe tener `position: fixed; bottom: 0; left: 0; right: 0` con z-index explícito.

---

## Resumen de validaciones rápidas (checklist para Codex antes de empezar)

- [ ] ¿Qué librería de escaneo usa `BarcodeFlow`? (zxing, quagga, html5-qrcode, otra)
- [ ] ¿El fetch a OFF ya maneja campos opcionales?
- [ ] ¿Cuál es el shape del array de `FrequentMeals`?
- [ ] ¿Existe campo `is_saved`/`is_favorite` en tabla recipes de Supabase?
- [ ] ¿Existe función/endpoint para guardar alimento como frecuente?
- [ ] ¿RecipeBuilder es modal o subruta?
- [ ] ¿Existe cálculo de `totalNutrients` en RecipeBuilder?
- [ ] ¿Existe manejo de error de permiso de cámara?
- [ ] ¿Cuál es el z-index del bottom navigation definido en Fase 1?
