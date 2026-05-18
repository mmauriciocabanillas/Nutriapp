# CODEX_IMPLEMENTATION_RULES.md — Fase 2: Entrada
> Splash · Login · Onboarding · Personal Program Ready

---

## Lo que Codex NO debe tocar

```
- Supabase auth handlers (signIn, signOut, session management)
- Función computeTargets()         → solo leer su output, nunca modificarla
- Función upsertProfile()          → solo llamarla, no modificarla
- Nombres de campos en ProfileForm → name, goal, gender, birth_date, height_cm, weight_kg, target_weight_kg
- Validaciones existentes en ProfileForm
- Tipos/interfaces de perfil (TypeScript)
- Variables .env de Supabase
- Rutas del App Router             → solo agregar UI encima, no cambiar estructura
```

---

## Lo que Codex SÍ puede rediseñar

```
- Toda la capa visual de /login (JSX + clases Tailwind/CSS)
- Layout y estructura visual de /onboarding
- Crear SplashScreen como componente nuevo en /app o /components
- Crear OnboardingWizard como wrapper visual sobre los campos existentes de ProfileForm
- Añadir animaciones de transición entre pasos (CSS transitions, no librerías pesadas)
- Crear componentes de UI: GoalSelector, GenderSelector, NumberPicker, MacroBar, WeightProjectionChart
- Estilo del botón de submit en login (clases, colores) — sin cambiar el onClick handler
- Pantalla ProgramReadyScreen como componente nuevo que lee output de computeTargets
```

---

## Reglas específicas de implementación

### 1. Onboarding wizard y campos
El onboarding wizard debe seguir usando los mismos field names que `ProfileForm`.
No crear campos nuevos sin validar que existen en el schema de Supabase.

### 2. Botón de avanzar por paso
El botón de avanzar debe estar deshabilitado si el campo del paso está vacío o inválido.
Usar estado local de React (`useState`), no modificar validaciones globales.

### 3. Pantalla "Preparing your plan"
Debe activarse DESPUÉS del submit final del onboarding, mientras se ejecutan `computeTargets` + `upsertProfile`.
Duración mínima visual: 1500ms (aunque el cálculo sea más rápido).
Usar `Promise.all` o similar para esperar ambas operaciones.

### 4. ProgramReadyScreen y datos
Debe recibir los datos de `computeTargets` como props.
No hacer fetch directo a Supabase desde ese componente.
Renderizado condicional: si un dato no existe en el output, no renderizar ese bloque de UI.

### 5. Splash screen
Usar `useEffect` + `router.push` con delay de máximo 2000ms.
No usar `setTimeout` anidados ni bloquear el render.

```tsx
// Patrón correcto
useEffect(() => {
  const timer = setTimeout(() => {
    router.push(session ? '/dashboard' : '/login')
  }, 2000)
  return () => clearTimeout(timer)
}, [session])
```

### 6. Estado de error en login
El estado de error debe venir del handler existente de Supabase auth.
Solo capturar el error y mostrarlo visualmente. No duplicar lógica de validación.

```tsx
// Patrón correcto
const [error, setError] = useState<string | null>(null)
// En el handler existente, solo capturar:
// setError(err.message)
// No reescribir el handler completo
```

### 7. Paso "Choose the progress"
Si no existe campo de velocidad/ritmo en el schema de Supabase, omitir ese paso completamente.
No crear campo nuevo sin aprobación explícita.

### 8. Agua diaria
`daily_water_intake` NO debe aparecer en ProgramReadyScreen.
Si `computeTargets` lo devuelve, ignorarlo en esta pantalla.

### 9. Social login
Si Google/Apple login no existe en el repo: no implementar.
Si existe parcialmente: rediseñar solo el botón visualmente, no modificar el handler.

### 10. Número de pasos del wizard
Construir el wizard de forma que sea fácil agregar/quitar pasos sin romper el flujo.
Sugerencia: array de configuración de pasos, no pasos hardcoded en el componente.

```tsx
// Patrón sugerido
const STEPS = [
  { id: 'name',   field: 'name',            component: NameStep },
  { id: 'goal',   field: 'goal',            component: GoalStep },
  { id: 'gender', field: 'gender',          component: GenderStep },
  // ... etc
]
```

---

## Checklist de validación previa (Codex debe completar antes de implementar)

```
[ ] Listar todos los campos existentes en ProfileForm con sus tipos
[ ] Ejecutar computeTargets() con datos de prueba y documentar el output completo
[ ] Confirmar si existe campo de velocidad/ritmo en schema (pace, intensity, progress_speed...)
[ ] Confirmar tipo exacto del campo de edad (Date string vs number)
[ ] Verificar si /login tiene redirect automático post-login
[ ] Verificar si existe lógica de "ya completó onboarding" para saltar ese flujo
[ ] Confirmar si social login existe en el repo (buscar 'signInWithOAuth' o similar)
```
