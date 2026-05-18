# UI_REDESIGN_SPEC.md — Fase 2: Entrada
> Splash · Login · Onboarding · Personal Program Ready

---

## 2.1 Splash

**Ruta real:** `/` (redirecciona a `/login` o `/dashboard` según sesión activa)

### Estructura visual

- Fondo degradado vertical: `--color-primary` (verde LifeFit) → `--color-primary-dark`
- Centro: logo LifeFit (ícono apple/hoja + logotipo texto blanco)
- Subtexto opcional bajo el logo, fuente ligera, color blanco 70% opacidad
- Sin botones. Sin interacción. Solo animación de entrada + redirección automática.

### Comportamiento

- Duración: 1.8s–2.2s
- Animación: fade-in del logo + escala sutil (scale 0.9 → 1.0)
- Al terminar: `router.push('/login')` si no hay sesión, `router.push('/dashboard')` si hay sesión activa
- No bloquear redirección con timers excesivos

### Mapeo Figma → real

| Figma | Real |
|---|---|
| Splash verde con logo LifeFit centrado | `/` → redirección automática |
| Tagline bajo logo | Texto estático, no datos |

**Datos reales usados:** ninguno. Solo branding estático.

---

## 2.2 Login LifeFit

**Ruta real:** `/login`

### Estructura visual

```
[Header área]
  "Welcome Back 👋"
  subtexto: "Hi there, you've been missed"

[Formulario]
  Input: Email
  Input: Password (con toggle show/hide)
  Link: "Forgot password?"

[CTA principal]
  Botón: "Login" → full width, color primario

[Footer]
  Texto: "Don't have an account? Sign up" → link a registro si existe
```

### Estados visuales

| Estado | Comportamiento |
|---|---|
| Default | Inputs vacíos, borde neutro `--input-border` |
| Focus | Borde `--color-primary`, sombra suave |
| Loading | Botón deshabilitado + spinner dentro del botón, texto "Logging in..." |
| Error campo | Input con borde `--color-error`, mensaje bajo el campo afectado |
| Error general | Texto rojo bajo el formulario: "Invalid email or password" |
| Success | Transición suave hacia `/dashboard` u `/onboarding` |

### Excluir del Figma

- "Continue with Apple" → excluido
- "Continue with Google" → excluido (salvo que ya exista en el repo)
- Fingerprint/biométrico → excluido por ahora

### Mapeo Figma → real

| Figma | Real |
|---|---|
| Welcome Back + emoji | Título estático en `/login` |
| Email input | campo `email` del form de auth Supabase |
| Password input + toggle | campo `password` + estado show/hide |
| Login button (dark) | submit handler Supabase auth — NO modificar |
| Forgot password | link o modal — Codex debe validar si existe en repo |
| Social login buttons | **excluidos** |

**Datos reales usados:** Supabase auth session — no modificar handlers.

---

## 2.3 Onboarding LifeFit adaptado a `ProfileForm`

**Ruta real:** `/onboarding`

### Estructura general

- Flujo multi-paso tipo wizard vertical
- Cada paso ocupa pantalla completa del contenedor móvil
- Header: indicador de progreso (steps dots o barra) + botón "Skip" o "Back"
- Contenido central: pregunta grande + input/selector
- Footer: botón avanzar (arrow o "Next")

### Pasos del onboarding — mapeo exacto Figma → `ProfileForm`

| Paso | Figma | Campo real en ProfileForm | Componente UI sugerido |
|---|---|---|---|
| 1/8 | "What is your name?" | `name` o `display_name` | Input texto libre |
| 2/8 | "What is your goal?" | `goal` (enum: lose/gain/maintain) | Selector de tarjetas verticales |
| 3/8 | "What is your gender?" | `gender` (male/female/other) | Selector de tarjetas horizontales con avatar |
| 4/8 | "Your date of birth" | `birth_date` o `age` | Scroll picker numérico o input date |
| 5/8 | "How tall are you?" | `height_cm` | Scroll picker numérico (cm) |
| 6/8 | "Your current weight" | `weight_kg` | Scroll picker numérico (kg) |
| 7/8 | "Your target weight" | `target_weight_kg` | Input numérico + visualización `actual → meta` |
| 8/8 | "Choose the progress" | Derivado de `goal` + velocidad — **Codex debe validar si existe campo** | Tarjetas: Power Up / Steady / Relaxed |

### Nota paso 8 (Choose the progress)

- Si el repo tiene campo de velocidad/intensidad → mapear
- Si no existe → excluir este paso y saltar directo a "Preparing your plan"
- Codex debe validar en repo

### Pantalla de transición: "Preparing your plan"

- Pantalla intermedia con loader/animación circular (spinner o progress radial)
- Texto: "Preparing your plan" + subtexto "Analyzing your goals..."
- Sin interacción. Dura 1.5s–2s mientras se ejecuta `computeTargets` + `upsertProfile`
- Al terminar: push a pantalla "Program Ready"

### Estados visuales por paso

| Estado | Comportamiento |
|---|---|
| Campo vacío / sin selección | Botón avanzar deshabilitado |
| Campo válido | Botón avanzar activo, color primario |
| Error validación | Mensaje bajo el input, borde rojo |
| Cargando (submit final) | Spinner en pantalla "Preparing" |

### Campos Figma excluidos

| Figma | Decisión |
|---|---|
| Preferencias de dieta extras | Excluir si no existe campo real |
| Nivel de actividad física | Excluido (fuera de alcance) |
| Social/compartir | Excluido |

---

## 2.4 Personal Program Ready

**Ruta real:** `/onboarding` → paso final, o pantalla dedicada post-onboarding

### Estructura visual

```
[Header]
  Botón X (cerrar / ir a dashboard)
  Título: "Your personal program is ready"
  Subtexto: "To achieve your target weight we've tailored this plan for you"

[Bloque peso / gráfico]
  Card verde claro con gráfica de progreso de peso (línea curva)
  Badges: peso actual → peso objetivo
  Subtexto: "X weeks · +/-Y kg/week"

[Bloque Nutritional Recommendations]
  Calorías diarias target: valor grande + "Daily Calories · 100%"
  Macros en barras de progreso:
    - Carbs X%  → barra roja/salmón
    - Fat X%    → barra naranja
    - Protein X% → barra morada
  Agua diaria → EXCLUIR

[Bloque "How to reach your goal"]
  Fondo oscuro (--color-surface-dark)
  Grid 2×2 de tarjetas:
    - Track your food ✓
    - Balance your intake ✓
    - Stay hydrated → EXCLUIR o reemplazar por "Log your weight"
    - Update your weight ✓

[CTA]
  Botón: "Explore home" → push a /dashboard
```

### Datos reales usados

- `computeTargets()` → calorías objetivo, macros (carbs/fat/protein en %)
- `weight_kg` y `target_weight_kg` del perfil → para el gráfico proyectado
- Semanas estimadas → solo si `computeTargets` lo devuelve; si no, excluir ese dato
- **NO** inventar datos que no salgan del motor

### Mapeo Figma → decisiones

| Figma | Decisión |
|---|---|
| Gráfico curva de peso con proyección | Mostrar solo si hay `target_weight_kg` y datos suficientes |
| Daily water intake | Excluido |
| "Stay hydrated" tile | Reemplazar por "Log your weight" o excluir |
| Valores numéricos de macros | Deben salir de `computeTargets`, no ser hardcoded |
