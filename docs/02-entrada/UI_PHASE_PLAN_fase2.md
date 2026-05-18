# UI_PHASE_PLAN.md — Fase 2: Entrada
> Splash · Login · Onboarding · Personal Program Ready

---

## Orden de implementación

| Orden | Pantalla | Ruta | Descripción |
|---|---|---|---|
| 1 | Splash | `/` | Componente SplashScreen, solo visual + redirect |
| 2 | Login | `/login` | Rediseño visual completo sobre auth existente |
| 3 | Onboarding | `/onboarding` | Wizard visual sobre ProfileForm existente |
| 4 | Program Ready | `/onboarding` (paso final) | Pantalla final, consume output de computeTargets |

---

## Dependencias entre pasos

- **Splash** → no depende de nada. Implementar primero.
- **Login** → depende de Supabase auth (solo envolver visualmente, no modificar handlers).
- **Onboarding** → depende de campos reales en `ProfileForm`. Codex debe auditar campos antes de comenzar.
- **Program Ready** → depende de que `computeTargets` devuelva datos utilizables. Verificar output antes de diseñar.

---

## Componentes probables a crear o rediseñar

| Componente | Acción | Notas |
|---|---|---|
| `SplashScreen` | Crear nuevo | Solo visual, sin lógica de negocio |
| `/login` page | Rediseñar visual completo | Mantener handlers de Supabase intactos |
| `OnboardingWizard` | Crear wrapper visual | Envuelve los campos existentes de ProfileForm |
| `OnboardingStep` | Crear | Componente genérico: título, input/selector, botón next |
| `GoalSelector` | Crear | Tarjetas seleccionables para campo `goal` |
| `GenderSelector` | Crear | Tarjetas con avatar para campo `gender` |
| `NumberPicker` | Crear | Scroll picker numérico para altura/peso/edad |
| `PreparingScreen` | Crear | Pantalla de transición con spinner radial |
| `ProgramReadyScreen` | Crear | Pantalla final, recibe datos de computeTargets como props |
| `MacroBar` | Crear | Barra de progreso individual por macro |
| `WeightProjectionChart` | Crear | Gráfica simple de línea peso actual → meta |

---

## Riesgos identificados

| # | Riesgo | Impacto | Acción |
|---|---|---|---|
| 1 | `ProfileForm` puede tener validaciones acopladas que impidan separar por pasos | Alto | Codex audita si los campos son independientes antes de crear el wizard |
| 2 | `computeTargets` puede no devolver semanas estimadas ni ritmo semanal | Medio | Excluir esos datos del UI si no existen en el output |
| 3 | Paso "Choose the progress" puede no tener campo equivalente en el repo | Medio | Excluir el paso si no existe `pace`, `intensity` o similar en el schema |
| 4 | El campo `birth_date` puede estar como `age` (número entero) | Bajo | Codex valida tipo y adapta el picker correspondiente |
| 5 | La ruta `/onboarding` puede ya tener redirección condicional implementada | Medio | No duplicar lógica. Solo envolver visualmente el flujo |
| 6 | La pantalla "Program Ready" puede no existir como ruta separada | Bajo | Codex decide si es paso final en `/onboarding` o ruta `/onboarding/ready` |
| 7 | El login puede ya tener lógica de redirect post-auth | Bajo | No modificar. Solo rediseñar capa visual |
| 8 | Social login puede estar parcialmente implementado | Bajo | Si existe: rediseñar botón visualmente. Si no: no implementar |

---

## Validaciones previas requeridas (antes de implementar)

```
[ ] Auditar campos exactos de ProfileForm en repo
[ ] Verificar output completo de computeTargets()
[ ] Confirmar si existe campo de velocidad/intensidad en schema Supabase
[ ] Confirmar tipo de campo birth_date (date string vs age integer)
[ ] Revisar si /login ya tiene redirección post-auth definida
[ ] Verificar si existe ruta /onboarding/ready o si es paso interno
[ ] Confirmar si social login (Google/Apple) existe en el repo
```
