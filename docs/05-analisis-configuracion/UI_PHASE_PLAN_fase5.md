# UI_PHASE_PLAN.md — Fase 5: Análisis y Configuración

---

## Orden de implementación recomendado

### 5A — Analytics layout + tabs (prioridad alta)

- Crear layout `/analytics` con tabs Calories / Macros / Nutrients
- Conectar `WeekChart` y `MonthChart` existentes
- Implementar selector semana/mes
- Estado vacío por tab

### 5B — Weight progress widget (condicional, después de 5A)

- Verificar si `weight-logs` API existe y devuelve datos
- Si sí: widget inline en analytics con chart simple
- Si no: skip, marcar para fase 6

### 5C — Settings hub (paralelo a 5A)

- Rediseñar layout `/settings` con estilo LifeFit
- Secciones: info personal, metas, unidades, app
- Conectar a `SettingsForm` existente sin tocar validación

### 5D — Export panel

- Rediseñar `/settings/export` con `ExportPanel` existente
- Estados loading/success/error visibles
- No tocar lógica de descarga

### 5E — Nutritional recommendations card

- Solo si motor devuelve datos completos
- Card simple dentro de settings o analytics

---

## Componentes probables a crear/rediseñar

| Componente | Descripción |
|---|---|
| `AnalyticsTabs` | Wrapper de tabs Calories/Macros/Nutrients |
| `ReportCard` | Stat individual (valor + label + color) |
| `WeightProgressWidget` | Condicional — solo si hay datos reales |
| `SettingsRow` | Fila editable con label, valor e icono lápiz |
| `SettingsSection` | Grupo de rows con label de sección |
| `ExportStatePanel` | Wrapper visual de estados de ExportPanel |
| `NutritionalGoalCard` | Condicional — solo si motor devuelve metas |

---

## Riesgos identificados

| Riesgo | Descripción |
|---|---|
| Props de charts | WeekChart/MonthChart pueden necesitar props específicos — Codex valida interfaz actual |
| weight-logs | API puede no existir o estar incompleta |
| Motor nutricional | Puede no exponer todos los macros si el perfil está incompleto |
| ExportPanel | Puede tener restricciones de rango no visibles en UI |

---

## Validaciones funcionales requeridas

- [ ] Cargar reportes de semana/mes correctamente
- [ ] Cambiar settings sin romper validación de SettingsForm
- [ ] Exportar datos con estados loading/success/error
- [ ] Verificar weight-logs si existe: `GET /api/weight-logs` → `{date, weight}[]`
- [ ] Verificar que motor nutricional devuelve metas antes de mostrar card
