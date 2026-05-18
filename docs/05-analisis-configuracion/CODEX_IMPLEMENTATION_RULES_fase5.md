# CODEX_IMPLEMENTATION_RULES.md — Fase 5: Análisis y Configuración

---

## Qué SÍ rediseñar (solo visual/layout)

- Layout general de `/analytics` — tabs, cards, estructura
- Layout de `/settings` — hub, secciones, rows
- Layout de `/settings/export` — estados visuales
- Tokens visuales: colores de líneas de chart, cards de stats
- Estados vacíos con mensaje apropiado

---

## Qué NO tocar

- Mapping de datos en `WeekChart` / `MonthChart` — solo envolver en nuevo layout
- Lógica de `SettingsForm` (validación, upsert, tipos)
- `upsertSettings` — no modificar
- Lógica de rango y descarga en `ExportPanel`
- APIs `/api/analytics`, `/api/export`, `/api/weight-logs`
- Motor nutricional (cálculos de metas)
- Tipos/interfaces de settings y analytics

---

## Reglas específicas por sección

### ANALYTICS

```
- Los charts existentes (WeekChart/MonthChart) deben recibir exactamente
  los mismos props que reciben hoy.
- El selector semana/mes debe disparar el mismo mecanismo que ya existe.
- No crear nuevas queries de datos — solo consumir los existentes.
- Si la tab "Nutrients" no tiene datos del motor, mostrar estado vacío, no error.
```

### SETTINGS

```
- SettingsForm sigue siendo el componente de formulario real.
- El nuevo layout de settings es un wrapper visual que renderiza
  SettingsForm internamente.
- Los campos editables son exactamente los que SettingsForm ya maneja.
- No añadir campos nuevos (agua, actividad, etc.).
```

### EXPORT

```
- ExportPanel sigue siendo el componente lógico real.
- El rediseño solo afecta el wrapper visual y los estados
  loading/success/error.
- No cambiar los formatos exportables ni la lógica de descarga.
```

### WEIGHT PROGRESS

```
- Codex debe validar en repo si /api/weight-logs existe y devuelve
  array de { date, weight }.
- Si existe → renderizar WeightProgressWidget.
- Si no existe → componente retorna null.
```

### NUTRITIONAL RECOMMENDATIONS

```
- Solo mostrar si el motor devuelve: calories_goal, carbs_g, fat_g, protein_g.
- Si algún campo falta, omitir esa fila (no mostrar "—" ni placeholder).
- No inventar valores ni textos de recomendación.
- No mostrar "Daily water intake" bajo ninguna circunstancia.
```

---

## Exclusiones absolutas

> No implementar aunque aparezcan en el diseño Figma.

| Elemento | Motivo |
|---|---|
| Sección "Subscription" / "Upgrade plan" | Fuera de alcance |
| "Quick Login / Fingerprint" | Fuera de alcance |
| "Daily water intake" en recommendations | Excluido del proyecto |
| "Activity" en cualquier pantalla | Excluido del proyecto |
| Food rating A-E en nutrients | Excluido del proyecto |
| BMI en esta fase | Va a Fase 6 |
| Racha / streak | Va a Fase 6 |
| Help / Terms & Privacy | Fuera de alcance |
| Renew Plans / Planes premium | Fuera de alcance |

---

## Tabla de riesgos y validaciones

| # | Ítem | Acción requerida |
|---|---|---|
| R1 | Props de WeekChart/MonthChart | Codex valida en repo antes de envolver en nuevo layout |
| R2 | `/api/weight-logs` existencia | Codex verifica si devuelve `{date, weight}[]` |
| R3 | Campos del motor nutricional | Codex confirma qué campos expone — omitir ausentes |
| R4 | Formatos de ExportPanel | Codex verifica CSV/JSON soportados — no mostrar opciones no implementadas |
| R5 | Campos reales de SettingsForm | Codex lista campos actuales — el layout solo muestra esos |
| R6 | Selector período en analytics | Codex verifica si mecanismo semana/mes ya existe |
| R7 | Tab Nutrients | Si no hay datos → estado vacío, no crash |
| R8 | Logout | Llama a Supabase `signOut()` existente — no reimplementar |
| R9 | Avatar/foto | Mostrar inicial del nombre si no hay foto — no implementar upload |
| R10 | Entries list fuente | Codex confirma fuente: `/api/analytics` o diary directo |
