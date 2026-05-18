# UI_REDESIGN_SPEC.md — Fase 5: Análisis y Configuración

---

## 5.1 Analytics / Reports (`/analytics`)

**Referencias visuales:** Figma pages 7 y 8 (Reports — Calories, Macros, Nutrients tabs + Weight progress + Entries).

### Estructura de pantalla

```
Header
  Avatar + fecha selector (dropdown semana/mes)
  Botón "..." opciones

Tabs: [Calories] [Macros] [Nutrients]

Tab Calories:
  Título grande: "10582 kcal" (total período)
  Subtítulo: "XXX avg/día · XXX Goal/Calc"
  Chart container → WeekChart o MonthChart según selector
    Líneas: Calories (verde primario)
  Stats row:
    Breakfast total | Lunch total | Dinner total | Other total

Tab Macros:
  Chart container → WeekChart/MonthChart
    Líneas: Carbs (verde) · Fat (naranja) · Protein (violeta)
  Stats cards 2x2:
    Carbs total · Fat total · Protein total · [vacío o Fiber si existe]

Tab Nutrients:
  Lista de nutrientes si el motor los devuelve
  Cada fila: nombre · valor acumulado · % de meta
  Si no hay datos → estado vacío con mensaje

Sección Weight Progress (condicional):
  Badge "−X kg" o "+X kg"
  Mini chart línea de peso
  Puntos: inicio · hoy
  Goal weight badge
  → Solo si weight-logs API devuelve datos reales

Sección Entries:
  Lista días recientes
  Cada fila: fecha · kcal total · badge si completó meta
  → Codex debe validar si viene de /api/analytics o de diary directo

Estado vacío (sin datos de período):
  Ilustración simple (SVG inline, sin imagen externa)
  "No hay datos para este período"
  Botón → /diary
```

### Mapeo Figma → Real

| Figma | Ruta/Componente real |
|---|---|
| Reports - Calories tab | `/analytics` + `WeekChart` / `MonthChart` |
| Reports - Macros tab | `/analytics` + `WeekChart` / `MonthChart` |
| Reports - Nutrients tab | `/analytics` (Codex valida si motor expone nutrientes) |
| Weight progress widget | `/analytics` + `weight-logs` API (condicional) |
| Entries list | `/analytics` (Codex valida fuente) |
| BMI score | Fase 6 — no implementar aquí |
| Activity detail | **Excluido** (fuera de alcance) |
| Food rating A-E | **Excluido** |
| Upgrade plan banner | **Excluido** |

---

## 5.2 Profile / Settings (`/settings`)

**Referencias visuales:** PDF páginas 1 (Account + Profile), Figma page 8 (Update goal).

### Pantalla Account (hub de settings)

```
Header: "Settings" centrado

Card usuario:
  Avatar circular (inicial si no hay foto)
  Nombre completo
  Email
  Icono lápiz → editar inline o modal

Sección "Tu información":
  Row: Edad · valor · icono lápiz
  Row: Peso actual · valor + unidad · icono lápiz
  Row: Altura · valor + unidad · icono lápiz
  Row: Género · valor · icono lápiz
  Row: Objetivo · pérdida/ganancia/mantenimiento · icono lápiz

Sección "Metas nutricionales":
  Row: Calorías meta · valor calculado (read-only del motor)
  Row: Carbs % · valor
  Row: Fat % · valor
  Row: Protein % · valor
  Nota: "Calculado por tu perfil" — no editable directo

Sección "Unidades":
  Toggle: kg / lb
  Toggle: cm / ft

Sección "App":
  Row: Exportar datos → /settings/export
  Row: Cerrar sesión (Supabase signOut)
```

> **Excluidos:** Subscription, Quick Login/Fingerprint, Help, Terms, Renew Plans

---

## 5.3 Export (`/settings/export`)

**Componente real:** `ExportPanel`

```
Header: "< Exportar datos"

Card rango de fechas:
  Label "Desde" · DatePicker o input date
  Label "Hasta" · DatePicker o input date

Card formato:
  Toggle/selector: [CSV] [JSON]
  → Solo los formatos que ExportPanel ya soporta

Botón primario: "Exportar"
  Estado loading: spinner + "Generando archivo..."
  Estado success: "✓ Archivo listo" + botón descarga
  Estado error: "Error al exportar" + retry
```

> No tocar lógica de descarga real ni validación de rango.

---

## 5.4 Weight Progress (condicional)

```
Condición: weight-logs API devuelve ≥2 registros.

Si SÍ hay datos:
  Widget en /analytics (no pantalla separada)
  Chart línea simple: peso a lo largo del tiempo
  Badge diferencia: "−X kg desde inicio"
  Badge meta: "Meta: Xkg"
  Punto "Hoy" destacado

Si NO hay datos:
  Widget oculto (display:none o no renderizado)
  → No mostrar estado vacío de peso en analytics, simplemente omitir
  → Marcar para Fase 6 si se implementa captura de peso
```

---

## 5.5 Nutritional Recommendations (condicional)

```
Condición: el motor nutricional devuelve metas calculadas
  (calories_goal, carbs_g, fat_g, protein_g).

Ubicación: card dentro de /settings o resumen en /analytics

Contenido real permitido:
  "Calorías diarias: Xkcal"
  "Carbs: Xg (XX%)"
  "Grasas: Xg (XX%)"
  "Proteína: Xg (XX%)"

→ NO inventar texto de recomendación
→ NO mostrar "Daily water intake" (excluido)
→ Si el motor no devuelve algún macro, omitir esa fila
→ Nota: "Basado en tu perfil" debajo del card
```
