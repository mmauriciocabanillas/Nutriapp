# UI_PHASE_PLAN.md — Fase 4: Captura y Reutilización

---

## Orden interno de implementación recomendado

### Semana/Sprint recomendado

```
1. BarcodeFlow — rediseño visual del wrapper/pantalla
2. Scan Results — bottom sheet con datos OFF
3. FrequentMeals — tabs Alimentos | Recetas
4. RecipeBuilder — lista + formulario crear receta
```

Motivo del orden: Barcode es independiente de datos propios. FrequentMeals depende de datos reales existentes. RecipeBuilder es el más complejo y debe ir último.

---

## 4.1 BarcodeFlow — Rediseño visual

### Componentes probables a tocar (SOLO CSS/JSX visual):
- `BarcodeFlow` — overlay, viewfinder frame, botones flotantes
- Toast component (si existe en `src/components/ui/*`) — reutilizar para estados not_found/error
- No tocar: lógica de escaneo, integración OFF, callbacks

### Checklist de implementación visual:
- [ ] Overlay oscuro semitransparente en bordes (CSS clip-path o box-shadow inset)
- [ ] Viewfinder: 4 esquinas con `::before`/`::after` o SVG inline, NO border completo
- [ ] Animación línea de escaneo: `@keyframes scanLine` vertical loop 1.5s
- [ ] Botón X y flash: posición absolute sobre overlay, z-index correcto
- [ ] Botón captura: círculo verde con borde blanco 3px
- [ ] Texto instrucción bajo viewfinder
- [ ] Tres estados de toast: not_found (amarillo), error (rojo), confirming (bottom sheet sube)

### Riesgos:
- El viewfinder CSS puede conflictuar con el stream de cámara nativo. Codex debe validar si es `<video>` tag o librería de terceros.
- La animación de línea debe aplicarse solo al overlay, no al video stream.
- En iOS Safari: `getUserMedia` requiere HTTPS y permisos explícitos. No bloquear el UI si no hay permiso.

### Validaciones funcionales:
- [ ] Al escanear código válido → aparece bottom sheet con datos OFF
- [ ] Al escanear código inválido → toast "not_found" 3s, vuelve a estado scanning
- [ ] Botón flash: toggle ON/OFF, cambio ícono visual
- [ ] Botón X: cierra BarcodeFlow, regresa a pantalla anterior

---

## 4.2 Scan Results — Bottom Sheet

### Componentes probables:
- Nuevo subcomponente: `ScanResultSheet` dentro de `BarcodeFlow`
- Reutilizar `Sheet` o `Modal` de `src/components/ui/*` si existe
- No tocar: lógica OFF fetch, parsing de respuesta OFF

### Checklist de implementación visual:
- [ ] Bottom sheet draggable con handle bar
- [ ] Imagen producto con fallback placeholder
- [ ] Selector de porción: input inline con recálculo visual de macros
- [ ] 4 pills macro con colores diferenciados
- [ ] Accordion "Detalles" con tabla nutrientes
- [ ] Chips ingredientes (máx 4 + "ver todos")
- [ ] CTA primario "Agregar al diario"
- [ ] CTA secundario "Guardar en frecuentes"
- [ ] Estado loading: skeleton en lugar de datos (3 pills grises animados)

### Validaciones funcionales:
- [ ] Porción editable recalcula macros visualmente (no necesariamente llama API)
- [ ] "Agregar al diario" → dispara la acción real de log del componente existente
- [ ] "Guardar en frecuentes" → Codex debe validar si FrequentMeals tiene endpoint POST o se hace via otra tabla Supabase
- [ ] Si `image_url` ausente → placeholder sin crash
- [ ] Si `nutriments` parcial → mostrar "—" en pill sin crash

### Riesgos:
- Recálculo de porción: si el motor nutricional hace el cálculo en backend, no hacer recálculo local falso. Mostrar solo el valor base 100g y que el usuario ajuste al confirmar.
- "Guardar en frecuentes": puede no existir endpoint directo. Codex debe validar antes de conectar el botón.

---

## 4.3 RecipeBuilder — Lista + Formulario

### Componentes probables:
- `RecipeBuilder` existente — rediseño visual del layout
- `/recipes` página — rediseño de lista
- No tocar: POST de receta, validación de ingredientes, motor nutricional

### Checklist de implementación visual:
- [ ] Header página `/recipes` con botón "Nueva" (+ FAB o botón header)
- [ ] Recipe card: 88px alto, imagen 72×72, nombre, kcal, count ingredientes, pills macro
- [ ] Estado vacío con CTA
- [ ] Formulario RecipeBuilder: input nombre, lista ingredientes editables, preview nutricional card
- [ ] Preview nutricional: se actualiza visualmente al editar (si el componente ya recalcula, solo aplicar estilos)
- [ ] CTA "Guardar" desactivado si inválido (estado visual: opacidad 0.4)

### Validaciones funcionales:
- [ ] Lista de recetas carga desde `/api/recipes`
- [ ] Botón "Nueva" abre RecipeBuilder (validar si es modal, sheet o subruta)
- [ ] Al guardar receta exitosamente → regresa a lista y aparece nueva card
- [ ] Botón ♡ en card → Codex debe validar si existe campo `saved`/`favorite` en tabla de recetas Supabase

### Riesgos:
- RecipeBuilder puede ser un componente complejo con estado propio. Codex debe limitarse a aplicar clases Tailwind/tokens, NO refactorizar la lógica.
- El preview nutricional en tiempo real puede o no estar implementado. Si no lo está, mostrar solo el total al finalizar.

---

## 4.4 FrequentMeals — Tabs

### Componentes probables:
- `FrequentMeals` existente
- Tab switcher: puede ser nuevo subcomponente `TabSwitcher` reutilizable
- No tocar: queries de frecuencia, lógica de "cuáles son frecuentes"

### Checklist de implementación visual:
- [ ] Tab switcher pill (2 tabs)
- [ ] Grid 3×N para alimentos frecuentes
- [ ] Cell alimento: 80×80px, icono/imagen, nombre
- [ ] Cell "+": borde dashed, icono +
- [ ] Lista de recetas guardadas (misma visual que sección 4.3 compacta)
- [ ] Ambos estados vacíos con CTAs diferenciados

### Validaciones funcionales:
- [ ] Tab "Alimentos": carga datos reales de FrequentMeals. Si retorna array vacío → estado vacío, no crash
- [ ] Tab "Recetas": carga recetas guardadas. Codex debe confirmar si hay campo `is_saved` o `is_favorite` en tabla recetas
- [ ] Cell "+": navega a FoodSearch
- [ ] Tocar alimento frecuente: abre add-food flow con ese alimento pre-seleccionado
- [ ] Tocar receta guardada: abre vista de receta o add-meal con esa receta

### Riesgos:
- FrequentMeals puede retornar estructura distinta a la esperada. Codex debe validar el shape antes de mapear a los cards.
- Si FrequentMeals no existe como tabla separada sino que se calcula desde logs, el tab de alimentos puede ser lento. Considerar skeleton loading.

---

## Dependencias entre sub-tareas

```
BarcodeFlow visual
    └── ScanResultSheet
            └── (conecta con FrequentMeals POST si existe)

FrequentMeals tabs
    └── (conecta con RecipeBuilder para recetas guardadas)

RecipeBuilder lista
    └── RecipeBuilder formulario
```

---

## Criterio de "done" por sub-tarea

| Sub-tarea | Done cuando... |
|----------|---------------|
| BarcodeFlow | Los 5 estados visuales funcionan, overlay no rompe video stream |
| ScanResultSheet | Bottom sheet muestra datos OFF, porción editable, 2 CTAs operativos |
| RecipeBuilder | Lista carga, formulario guarda, preview nutricional visible |
| FrequentMeals | Ambos tabs renderizan con datos reales o estado vacío correcto |
