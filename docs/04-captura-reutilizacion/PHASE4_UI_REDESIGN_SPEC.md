# UI_REDESIGN_SPEC.md — Fase 4: Captura y Reutilización

---

## 4.1 Barcode / Scan Meal

### Pantalla de escaneo (BarcodeFlow)

**Ruta real:** componente `BarcodeFlow`  
**Trigger:** botón de cámara en bottom navigation o CTA en diary/add meal

**Layout:**
- Fondo: cámara en fullscreen (sin bordes, ocupa 100% del contenedor mobile 390px)
- Overlay semitransparente oscuro en bordes (`rgba(0,0,0,0.5)`)
- Zona de escaneo central: rectángulo 260×260px con esquinas redondeadas blancas (4 esquinas tipo `border-corner`, grosor 3px, longitud 24px, color `--color-white`)
- Header flotante sobre overlay:
  - Izquierda: botón X circular (`--bg-surface-elevated`, 36px, icono ×)
  - Derecha: botón flash (`--bg-surface-elevated`, 36px, icono rayo)
- Footer flotante sobre overlay (bottom 40px):
  - Izquierda: thumbnail cuadrado 52px (última foto tomada o placeholder gris)
  - Centro: botón captura circular 68px (`--color-primary` verde sólido, borde blanco 3px)
  - Derecha: botón flip-cámara 52px (`--bg-surface-elevated`)
- Texto instrucción debajo de la zona de escaneo: `"Apunta al código de barras"`, 13px, `--color-text-muted`, centrado

**Estados visuales:**

| Estado | Cambio visual |
|--------|--------------|
| `scanning` | Línea horizontal animada que barre la zona de escaneo verticalmente (verde, 2px, animación loop 1.5s) |
| `found` | Zona de escaneo borde verde full, vibración haptica, transición a pantalla de resultado |
| `not_found` | Toast inferior: icono ⚠️ amarillo + texto "Objeto no encontrado. Intenta de nuevo." 3s, fondo `--color-warning-bg` |
| `error` | Toast inferior: icono ✕ rojo + texto "Error de escaneo. Intenta con búsqueda manual." + botón "Buscar" que navega a FoodSearch |
| `confirming` | Bottom sheet deslizable aparece desde abajo con resultado (ver 4.2) |

**Mapeo Figma → componente real:**
- Figma "Scan Food" (página 4, columna 4): cámara fullscreen con viewfinder cuadrado con esquinas blancas → `BarcodeFlow` wrapper
- Figma "Object not found" (página 7, fila 2, col 8): toast con icono amarillo → estado `not_found`
- Figma resultado "Chicken thigh" (página 7, fila 2, col 9): bottom sheet con minicard → estado `confirming`

---

## 4.2 Scan Food Results

### Bottom sheet de resultado (tras escaneo exitoso)

**Componente real:** parte de `BarcodeFlow` + datos de Open Food Facts (OFF)

**Layout — Bottom Sheet (draggable, altura inicial ~65% viewport):**

```
┌─────────────────────────────────────┐
│  ── (handle bar centrado)           │
│                                     │
│  [Imagen producto 80×80px]          │
│  Nombre producto          [marca]   │
│  Porción: 100g  ▼ (selector)        │
│                                     │
│  ┌─────┬──────┬───────┬──────────┐  │
│  │Prot │ Cal  │  Fat  │  Carbs   │  │
│  │450g │220g  │ 100g  │  49g     │  │
│  └─────┴──────┴───────┴──────────┘  │
│                                     │
│  Detalles ▼ (expandible)            │
│  Ingredientes  [chip] [chip] [chip] │
│                                     │
│  [Agregar al diario]  ← CTA primary │
│  [Agregar a frecuentes] ← secondary │
└─────────────────────────────────────┘
```

**Especificaciones detalladas:**

- Handle bar: 36×4px, `--color-border`, border-radius 2px, centrado top 8px
- Imagen producto: 80×80px, `border-radius: 12px`, `background: --color-surface-alt`, object-fit: contain. Si no hay imagen OFF: placeholder icono alimento `--color-text-muted`
- Nombre producto: 18px, `--font-weight-semibold`, `--color-text-primary`, 1 línea con ellipsis
- Marca (subtítulo): 13px, `--color-text-muted`
- Selector de porción: chip pill `--bg-surface-elevated`, texto "100g" + chevron down. Al tocar → inline input numérico que recalcula macros en tiempo real
- Fila macros: 4 pills horizontales iguales (flex 1 cada uno):
  - Valor: 20px, `--font-weight-bold`, color específico por macro (ver tokens)
  - Label: 11px, `--color-text-muted`, uppercase
  - Fondo: `--color-surface-alt`, border-radius 12px, padding 12px 8px
- Sección "Detalles" (expandible accordion): tabla de nutrientes completa si OFF la entrega (Energía, Grasas saturadas, Fibra, Sodio, etc.), 13px, dos columnas (nombre | valor)
- Chips ingredientes: máx 4 chips visibles + "Ver todos" link si hay más
- CTA primario "Agregar al diario": botón full-width `--color-primary`, `--color-white`, `--radius-button`, 52px alto
- CTA secundario "Guardar en frecuentes": botón full-width `--bg-surface-elevated`, `--color-text-primary`, 44px alto

**Datos reales esperados de OFF:**
- `product_name`, `brands`, `nutriments.energy-kcal_100g`, `nutriments.proteins_100g`, `nutriments.fat_100g`, `nutriments.carbohydrates_100g`, `image_url`, `ingredients_text`
- Si campo ausente: mostrar "—" en lugar del valor, no crashear

**Estado "no encontrado" → corrección manual:**
- Si código de barras no arroja resultado en OFF: modal inline (no nueva ruta)
- Muestra: icono ⚠️ + texto "Producto no encontrado en la base de datos" + botón "Buscar manualmente" → navega a `FoodSearch` con foco en input

**Mapeo Figma → componente real:**
- Figma "Scan Food - Results" (página 4, col 5): imagen hamburger top + 4 pills macro + Details + Ingredients + "Add To Favorites" → convertir "Add To Favorites" a "Agregar al diario" + "Guardar en frecuentes"
- Figma chicken thigh mini-result (página 7): card compacta en bottom sheet → estado `confirming` de `BarcodeFlow`

---

## 4.3 Recipes

### Lista de recetas (`/recipes`)

**Componente real:** `RecipeBuilder`, `/api/recipes`

**Layout página `/recipes`:**

```
┌────────────────────────────────────┐
│ ← Mis Recetas          [+ Nueva]  │  ← header
│                                    │
│ [Búsqueda / filtro chip row]       │
│                                    │
│ ┌──────────────────────────────┐   │
│ │ [img 72×72]  Nombre receta   │   │  ← recipe card
│ │              250 kcal        │   │
│ │              Ingredientes x3 │   │
│ │              [P][C][F] pills │   │  ← macro pills compactos
│ └──────────────────────────────┘   │
│ ┌──────────────────────────────┐   │
│ │ ...                          │   │
│ └──────────────────────────────┘   │
│                                    │
│ [+ Crear nueva receta]  ← FAB      │
└────────────────────────────────────┘
```

**Recipe Card:**
- Alto: 88px, `--radius-card`, `--shadow-card`
- Imagen: 72×72px, left-aligned, `border-radius: 10px`, `--color-surface-alt`
- Nombre: 15px, `--font-weight-semibold`, `--color-text-primary`
- kcal: 13px, `--color-primary`
- Ingredientes count: 12px, `--color-text-muted`
- Fila pills macro (compacta): 3 pills 28px alto: P / C / G con valor en gramos
- Botón favorito ♡ (top-right del card): si receta está guardada → ♥ `--color-primary`

**Estado vacío:**
- Icono olla/bowl 64px `--color-text-muted`
- Texto: "Aún no tienes recetas guardadas"
- Subtexto: "Crea tu primera receta"
- CTA: "Crear receta" → abre `RecipeBuilder`

**Pantalla Crear Receta (RecipeBuilder):**

Layout scrollable, misma ruta `/recipes` con modal/sheet o subruta:

```
┌────────────────────────────────────┐
│ ←  Nueva Receta                   │
│                                    │
│ Nombre [___________________________│
│                                    │
│ Ingredientes                  [+]  │
│ ┌────────────────────────────────┐ │
│ │ [Food icon] Pollo    200g  [×] │ │
│ │ [Food icon] Arroz    100g  [×] │ │
│ └────────────────────────────────┘ │
│ [+ Agregar ingrediente]            │
│                                    │
│ Preview nutricional                │
│ ┌────────────────────────────────┐ │
│ │ 350 kcal  P:30g  C:40g  G:8g  │ │
│ └────────────────────────────────┘ │
│                                    │
│ Instrucciones (opcional)           │
│ [________________________]         │
│                                    │
│ [Guardar receta]  ← CTA primary    │
└────────────────────────────────────┘
```

- Input nombre: full-width, `--radius-input`, `--color-border`
- Lista ingredientes: cada item tiene ícono de alimento (placeholder), nombre, cantidad editable inline, botón × rojo
- Preview nutricional: card `--color-surface-alt`, `border-radius: 12px`, fila de 4 valores (kcal + 3 macros), se recalcula en vivo al editar cantidades
- Input instrucciones: textarea 3 líneas, opcional
- CTA "Guardar": desactivado si nombre vacío o 0 ingredientes

**Mapeo Figma → componente real:**
- Figma página 8 (breakfast detail): lista de alimentos con cantidad editable → base visual para lista de ingredientes RecipeBuilder
- Figma página 5 (Favorites - Recipes): cards "Chopped Spring Ramen" / "Chicken Tandoori" con kcal + ingredientes → base visual para recipe cards en lista

---

## 4.4 Frecuentes / Guardadas / Recientes

### FrequentMeals — tabs Food | Recetas

**Componente real:** `FrequentMeals`  
**Ruta:** accesible desde diary (Add meal) o tab dedicado si existe

**Layout:**
- Header: "Mis Favoritos" (o "Frecuentes") centrado
- Tab switcher: 2 tabs pill → "Alimentos" | "Recetas", tab activo `--color-primary` blanco, inactivo `--color-surface-alt`
- Contenido por tab:

**Tab Alimentos:**
- Grid 3 columnas, gap 12px
- Cada cell: 80×80px, `border-radius: 16px`, `--color-surface-alt`
  - Icono alimento centrado 40px (emoji o imagen OFF si disponible)
  - Nombre bajo icono: 11px, `--color-text-primary`, centrado, 1 línea ellipsis
- Última cell (+): borde dashed `--color-border`, icono + `--color-primary` → abre FoodSearch
- Si vacío: icono empty-state + "No tienes alimentos frecuentes" + "Buscar alimento" CTA

**Tab Recetas:**
- Lista vertical, gap 12px
- Cada card: igual que recipe cards de sección 4.3 pero más compacto (sin pills macro en este contexto, solo kcal)
- Si vacío: icono empty-state + "No tienes recetas guardadas" + "Crear receta" CTA → `/recipes`

**Estados vacíos (ambos tabs):**
- Icono SVG outline 64px `--color-text-muted`
- Texto principal 16px `--font-weight-medium` `--color-text-secondary`
- Subtexto 13px `--color-text-muted`
- CTA `--color-primary` pill button

**Qué NO mostrar:**
- No "favoritos sociales"
- No rating/likes de otros usuarios
- No comidas de plan semanal inventadas
- Solo datos que vengan de `FrequentMeals` API real

**Mapeo Figma → componente real:**
- Figma "Favorites - Food" (página 5, col 1): grid 3×2 de iconos alimentos → grid alimentos frecuentes
- Figma "Favorites - No Food" (página 5, col 2): empty state icono + "No Foods Found" → estado vacío tab alimentos
- Figma "Favorites - No Recipes" (página 5, col 3): empty state → estado vacío tab recetas
- Figma "Favorites - Recipes" (página 5, col 4): cards "Chopped Spring Ramen" / "Chicken Tandoori" → recipe cards guardadas
- Convertir "Add To Favorites" de Figma → "Guardar en frecuentes" (alimento) / "Guardar receta" (receta)

---

## 4.5 Resumen de estados visuales globales de Fase 4

| Componente | Estados |
|-----------|---------|
| BarcodeFlow | scanning / found / not_found / error / confirming |
| Scan Results | loading / data_ok / no_image / missing_fields / not_in_db |
| RecipeBuilder | empty / editing / preview_ready / saving / saved |
| FrequentMeals | loading / with_data / empty_foods / empty_recipes |

---

## 4.6 Datos reales esperados por pantalla

| Pantalla | Fuente de datos real |
|---------|---------------------|
| BarcodeFlow | Open Food Facts API (OFF) via `BarcodeFlow` |
| Scan Results | OFF response: `product_name`, `brands`, `nutriments.*`, `image_url` |
| RecipeBuilder | `/api/recipes` GET/POST, motor nutricional interno |
| FrequentMeals (alimentos) | `FrequentMeals` query — Codex debe validar si es por frecuencia de uso o guardado explícito |
| FrequentMeals (recetas) | `/api/recipes` filtradas por guardadas/favoritas — Codex debe validar campo en Supabase |
