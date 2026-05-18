# Salida Claude — Fase 1: App Shell

---

## 1. Sección para UI_REDESIGN_SPEC.md

### 1.1 Dirección visual global — LifeFit

La app adopta el estilo visual **LifeFit** como sistema principal:
- Estética **premium nutricional**: limpia, moderna, médicamente confiable.
- Paleta dominante: blanco, verde LifeFit, verde oscuro/casi negro para nav.
- Fondo exterior web: gris azulado neutro — no interfiere con el contenedor.
- Jerarquía tipográfica clara: peso bold en métricas, regular en etiquetas.
- Cards redondeadas con sombra sutil. Sin bordes duros.
- Sin elementos decorativos sociales (likes, shares, ratings A-E).
- Sin agua, actividad, meal plan, suscripción, AI coach.

---

### 1.2 App móvil fija centrada

La app se renderiza como **un contenedor mobile fijo centrado** en el viewport web.

**Reglas de layout global:**
```
Viewport: 100vw × 100vh  
Contenedor app: 390px ancho fijo, 844px alto máximo (iPhone 14 base)  
Overflow Y: scroll interno — el scroll ocurre DENTRO del contenedor, no en el body  
Contenedor centrado: margin auto horizontal, position relative  
El fondo exterior (fuera del contenedor) es el color --color-exterior  
```

**Estructura DOM base:**
```
<body class="app-exterior">
  <div class="app-container">
    <main class="app-content" id="page-content">
      {/* Página activa */}
    </main>
    <nav class="bottom-nav" aria-label="Navegación principal">
      {/* 5 tabs */}
    </nav>
  </div>
</body>
```

- `.app-exterior` → fondo gris azulado, centra el contenedor.
- `.app-container` → caja blanca fija 390px, sombra exterior, overflow hidden.
- `.app-content` → scroll interno, padding-bottom suficiente para que el contenido no quede bajo el nav.
- `.bottom-nav` → pegado al bottom del contenedor, no sticky del viewport.

**No hay layout responsive.** No hay breakpoints. No hay sidebar. No hay ajuste a pantalla grande.  
En desktop, el contenedor se ve centrado con fondo exterior visible a ambos lados.

---

### 1.3 Fondo exterior

Del diseño LifeFit (páginas 1, 7, 8): el fondo exterior es un gris azulado suave, no blanco, no negro.

```
Color exterior: #8C95A3 (aproximación visual del diseño)
```

Puede implementarse como:
- Color sólido (mínimo viable).
- O gradiente muy sutil: `linear-gradient(160deg, #8C95A3 0%, #7A8494 100%)`.

No usar imagen, no usar blur, no usar patrón. Fondo plano, discreto.

---

### 1.4 Contenedor principal tipo iPhone

El contenedor replica visualmente el frame de un iPhone:
- Ancho fijo: `390px`
- Alto: `min-height: 100vh` dentro del contenedor, con `max-height: 844px` en desktop
- Border-radius: `44px` top y bottom (simula esquinas del teléfono)
- Sombra exterior: sombra grande difusa `0 32px 80px rgba(0,0,0,0.28)`
- Background: `#FFFFFF`
- Overflow: `hidden` para respetar el border-radius en scroll

En mobile real (viewport ≤ 430px): el contenedor ocupa el 100% del ancho, border-radius se reduce a 0. El fondo exterior no es visible.

---

### 1.5 Bottom Navigation

**Diseño extraído del LifeFit (página 9, 1):**
- Forma: píldora/rectángulo con `border-radius: 28px`
- Color de fondo: `#162920` (verde muy oscuro, casi negro con tinte verde)
- Iconos: blancos con opacidad reducida en inactivo
- Ítem activo: icono blanco full opacity + dot indicator verde primario debajo, o fondo de ítem ligeramente más claro
- Posición: pegado al bottom del `.app-container`, con margin horizontal `12px` y margin bottom `16px`
- Padding interno: `12px 0`
- Sombra del nav sobre el contenido: `0 -4px 20px rgba(0,0,0,0.08)`

**5 tabs — rutas reales:**

| Tab | Ícono (Lucide/Heroicons) | Ruta | Label |
|-----|--------------------------|------|-------|
| Home | `Home` | `/dashboard` | Inicio |
| Diary | `BookOpen` o `CalendarDays` | `/diary` | Diario |
| + (FAB central) | `Plus` | acción: abrir `AddMealLogModal` | Agregar |
| Recipes | `ChefHat` o `UtensilsCrossed` | `/recipes` | Recetas |
| Analytics | `BarChart2` | `/analytics` | Análisis |
| Profile | `User` | `/settings` | Perfil |

> **Nota de diseño**: El diseño LifeFit original muestra 4 tabs. Las rutas reales son 5 (`/dashboard`, `/diary`, `/recipes`, `/analytics`, `/settings`). Se adopta **layout de 5 tabs planos** sin botón FAB central para respetar el nav oscuro estético original. Si Codex prefiere el FAB central (como en plantilla kcal), que lo valide contra el flujo real de `AddMealLogModal`.

**Estados:**
- **Activo**: icono blanco opacidad 100%, punto verde `#3DBB6E` de 4px debajo del icono, label visible (10px, blanco).
- **Inactivo**: icono blanco opacidad 45%, sin punto, label oculto o grisáceo muy sutil.
- **Hover/tap**: feedback de opacidad rápido (transition 100ms).
- **Sin badge numérico** en ningún tab (no hay notificaciones en el alcance).

---

### 1.6 Jerarquía visual global

```
Nivel 1 — Título de pantalla:  font-size 22–24px, font-weight 700, color --color-text-primary
Nivel 2 — Subtítulo de sección: font-size 16–17px, font-weight 600, color --color-text-primary
Nivel 3 — Label de card:  font-size 14–15px, font-weight 500, color --color-text-primary
Nivel 4 — Meta / etiqueta:  font-size 12–13px, font-weight 400, color --color-text-secondary
Nivel 5 — Dato numérico grande: font-size 36–48px, font-weight 700, color --color-text-primary
```

Métrica nutricional (kcal, gramos): siempre en peso bold. Etiqueta de la métrica: regular o medium.

---

### 1.7 Qué se toma de LifeFit / qué se ignora

**Se toma de LifeFit:**
- Paleta verde + fondo blanco + nav oscuro
- Cards con rounded corners y sombra sutil
- Bottom nav píldora oscuro
- Tipografía bold en métricas
- Layout limpio sin decoración excesiva
- Indicadores circulares para calorías (gauge)
- Items de comida con icono, nombre, kcal y flecha

**Se ignora de LifeFit (fuera de alcance):**
- Suscripción / upgrade plan (pantallas de pago)
- Water tracker (sección agua en dashboard)
- Activity log (sección actividad física)
- Food rating A-E
- Fingerprint / Quick Login biométrico
- Reminder "link your account to email"
- Social tabs (como en plantilla kcal: búsqueda social, favoritos sociales)
- Artículos / articles section

**Se ignora de plantilla kcal:**
- Bottom nav de 5 tabs con cámara central social
- Trending searches
- "Hot Now" artículos
- Favorites sociales
- Sistema de rating de comidas

---

## 2. Sección para UI_PHASE_PLAN.md

### Fase 1 — App Shell

**Objetivo:**
Establecer el contenedor móvil fijo centrado, el fondo exterior, el bottom navigation y los tokens globales que todas las demás fases usarán como base.

**Componentes y archivos afectados:**

| Archivo | Acción |
|---------|--------|
| `src/app/layout.tsx` | Envolver en `.app-exterior` + `.app-container` |
| `src/components/layout/AppShell.tsx` | Crear (o renombrar el existente) — contiene exterior + container + nav |
| `src/components/layout/BottomNav.tsx` | Crear componente de navegación inferior |
| `src/styles/globals.css` o `src/styles/tokens.css` | Añadir tokens globales LifeFit |
| `tailwind.config.ts` | Extender con colores/tokens LifeFit si se usa Tailwind |

**Orden interno recomendado:**
1. Definir tokens CSS (`lifeFit-tokens.css`) — base de todo.
2. Aplicar `.app-exterior` y `.app-container` en `layout.tsx`.
3. Crear `BottomNav.tsx` con las 5 rutas reales y estados activo/inactivo.
4. Verificar que el scroll interno funcione correctamente (sin scroll en `body`).
5. Validar en Chrome DevTools simulando iPhone 14 (390×844).
6. Validar en viewport desktop que el contenedor queda centrado.

**Riesgos:**
- El `layout.tsx` actual puede ya tener wrappers que entren en conflicto con el contenedor fijo.
- Tailwind puede tener clases de height/overflow que interfieran.
- El bottom nav debe no interferir con el routing real de Next.js App Router.

**Validaciones para Codex:**
- Confirmar si ya existe un layout wrapper global y si puede ser reemplazado o extendido.
- Confirmar si el `BottomNav` actual (si existe) puede ser eliminado/reemplazado sin romper rutas.
- Confirmar que `AddMealLogModal` puede ser abierto desde el tab central si se decide usar FAB.

---

## 3. Sección para CODEX_IMPLEMENTATION_RULES.md

### Reglas de App Shell

**Puede tocar:**
- `src/app/layout.tsx` → solo la estructura de wrappers CSS, no la lógica de auth/providers.
- `src/styles/globals.css` → añadir tokens y clases base al final del archivo.
- `src/components/layout/BottomNav.tsx` → crear o modificar solo la capa visual.
- `tailwind.config.ts` → solo `extend.colors` y `extend.spacing` para añadir tokens.

**NO debe tocar:**
- Supabase client (`src/lib/supabase/`)
- Providers de auth o sesión
- Hooks (`useUser`, `useSession`, etc.)
- Rutas de API
- Archivos `.env`
- Configuración de Vercel / Next.js (`next.config.js`)
- Lógica de componentes internos (DayView, AddMealLogModal, FoodSearch, etc.)
- Tipos/interfaces TypeScript de datos

**Reglas específicas del App Shell:**

1. **El scroll debe ocurrir SOLO dentro de `.app-content`**, nunca en `body` o `html`.
   ```css
   html, body { overflow: hidden; height: 100%; }
   .app-container { overflow: hidden; }
   .app-content { overflow-y: auto; height: 100%; }
   ```

2. **El `.app-container` es position relative**, el `.bottom-nav` es `position: absolute; bottom: 0; left: 0; right: 0`.

3. **El bottom nav tiene altura fija declarada como token**: `--bottom-nav-height: 72px`. El `.app-content` debe tener `padding-bottom: var(--bottom-nav-height)` para que el contenido no quede oculto.

4. **No usar `position: fixed` para el nav** — debe estar contenido dentro del `.app-container`, no del viewport.

5. **Links del bottom nav**: usar `<Link href="...">` de Next.js, no `<a>` ni router.push en el nav base.

6. **Estado activo del bottom nav**: usar `usePathname()` de `next/navigation` para comparar con la ruta actual.

7. **No implementar lógica de auth guard en este componente**. Si el layout ya tiene guard, respetarlo.

8. **Z-index del nav**: `z-index: 100` dentro del contenedor. No afectar z-index global.

9. **Los iconos** deben venir de la librería ya usada en el proyecto (verificar si es Lucide, Heroicons, u otra). No instalar nueva librería de iconos sin validar.

10. **Mobile real (viewport ≤ 430px)**: el contenedor ocupa 100% del ancho. Aplicar media query:
    ```css
    @media (max-width: 430px) {
      .app-exterior { background: var(--color-surface); }
      .app-container { border-radius: 0; box-shadow: none; max-height: 100dvh; }
    }
    ```

---

## 4. Sección para lifeFit-tokens.css / design-tokens.json

```css
/* ============================================
   lifeFit-tokens.css
   Fase 1 — App Shell
   Nutriapp / LifeFit Design System
   ============================================ */

:root {

  /* --- COLORES PRIMARIOS --- */
  --color-primary:          #3DBB6E;   /* Verde LifeFit principal — botones, activos, gauge */
  --color-primary-light:    #EBF8F0;   /* Verde muy pálido — background de cards activas */
  --color-primary-dark:     #2E9959;   /* Verde oscuro — hover, pressed */

  /* --- SUPERFICIE Y CONTENEDOR --- */
  --color-surface:          #FFFFFF;   /* Fondo del contenedor app */
  --color-surface-2:        #F7F8F7;   /* Surface secundaria — cards, inputs background */
  --color-surface-3:        #EDEEED;   /* Surface terciaria — separadores, items inactivos */
  --color-exterior:         #8C95A3;   /* Fondo exterior web (fuera del contenedor) */

  /* --- BOTTOM NAVIGATION --- */
  --color-nav-bg:           #162920;   /* Fondo bottom nav — verde muy oscuro */
  --color-nav-icon-active:  #FFFFFF;   /* Icono activo */
  --color-nav-icon-inactive:#FFFFFF;   /* Icono inactivo */
  --opacity-nav-inactive:   0.4;       /* Opacidad icono inactivo */
  --color-nav-dot:          #3DBB6E;   /* Punto indicador tab activo */

  /* --- TEXTO --- */
  --color-text-primary:     #1A1F1C;   /* Texto principal — títulos, valores */
  --color-text-secondary:   #8A9088;   /* Texto secundario — etiquetas, subtítulos */
  --color-text-tertiary:    #B8BDB9;   /* Texto terciario — placeholders, hints */
  --color-text-on-primary:  #FFFFFF;   /* Texto sobre fondo verde */

  /* --- SEMÁNTICOS --- */
  --color-carbs:            #E85555;   /* Línea carbohidratos — rojo */
  --color-fat:              #F5A623;   /* Línea grasas — naranja */
  --color-protein:          #9B59B6;   /* Línea proteína — púrpura */
  --color-success:          #3DBB6E;
  --color-warning:          #F5A623;
  --color-error:            #E85555;

  /* --- DIMENSIONES DEL CONTENEDOR --- */
  --app-width:              390px;
  --app-max-height:         844px;
  --app-border-radius:      44px;

  /* --- BOTTOM NAV --- */
  --bottom-nav-height:      72px;
  --bottom-nav-margin-h:    12px;
  --bottom-nav-margin-b:    16px;
  --bottom-nav-radius:      28px;
  --bottom-nav-padding-v:   12px;

  /* --- BORDES / RADIOS --- */
  --radius-xs:              6px;
  --radius-sm:              10px;
  --radius-md:              16px;    /* Cards estándar */
  --radius-lg:              20px;    /* Cards grandes, modales */
  --radius-xl:              28px;    /* Pills, bottom nav */
  --radius-full:            9999px;  /* Botones redondos, avatares */

  /* --- SOMBRAS --- */
  --shadow-card:            0 2px 12px rgba(0, 0, 0, 0.06);
  --shadow-card-hover:      0 4px 20px rgba(0, 0, 0, 0.10);
  --shadow-modal:           0 8px 40px rgba(0, 0, 0, 0.16);
  --shadow-app-container:   0 32px 80px rgba(0, 0, 0, 0.28);
  --shadow-nav-top:         0 -4px 20px rgba(0, 0, 0, 0.08);

  /* --- TIPOGRAFÍA --- */
  --font-family-base:       'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  /* Alternativa si DM Sans no está disponible: 'Plus Jakarta Sans' o 'Nunito' */

  --font-size-xs:           11px;
  --font-size-sm:           13px;
  --font-size-base:         15px;
  --font-size-md:           17px;
  --font-size-lg:           20px;
  --font-size-xl:           24px;
  --font-size-2xl:          32px;
  --font-size-3xl:          44px;   /* Métricas grandes (kcal total) */

  --font-weight-regular:    400;
  --font-weight-medium:     500;
  --font-weight-semibold:   600;
  --font-weight-bold:       700;

  --line-height-tight:      1.2;
  --line-height-base:       1.5;
  --line-height-relaxed:    1.7;

  /* --- SPACING --- */
  --space-1:                4px;
  --space-2:                8px;
  --space-3:                12px;
  --space-4:                16px;
  --space-5:                20px;
  --space-6:                24px;
  --space-8:                32px;
  --space-10:               40px;

  --page-padding-h:         20px;   /* Padding horizontal de páginas */
  --page-padding-top:       20px;   /* Padding top de páginas (bajo status bar) */

  /* --- TRANSICIONES --- */
  --transition-fast:        100ms ease;
  --transition-base:        200ms ease;
  --transition-slow:        350ms ease;

  /* --- Z-INDEX --- */
  --z-base:                 1;
  --z-card:                 10;
  --z-modal-backdrop:       50;
  --z-modal:                60;
  --z-nav:                  100;
  --z-toast:                200;
}
```

```json
{
  "tokens": {
    "color": {
      "primary":           "#3DBB6E",
      "primaryLight":      "#EBF8F0",
      "primaryDark":       "#2E9959",
      "surface":           "#FFFFFF",
      "surface2":          "#F7F8F7",
      "surface3":          "#EDEEED",
      "exterior":          "#8C95A3",
      "navBg":             "#162920",
      "navIconActive":     "#FFFFFF",
      "navDot":            "#3DBB6E",
      "textPrimary":       "#1A1F1C",
      "textSecondary":     "#8A9088",
      "textTertiary":      "#B8BDB9",
      "textOnPrimary":     "#FFFFFF",
      "carbs":             "#E85555",
      "fat":               "#F5A623",
      "protein":           "#9B59B6"
    },
    "dimension": {
      "appWidth":          "390px",
      "appMaxHeight":      "844px",
      "appBorderRadius":   "44px",
      "bottomNavHeight":   "72px",
      "bottomNavRadius":   "28px",
      "bottomNavMarginH":  "12px",
      "bottomNavMarginB":  "16px"
    },
    "radius": {
      "xs":   "6px",
      "sm":   "10px",
      "md":   "16px",
      "lg":   "20px",
      "xl":   "28px",
      "full": "9999px"
    },
    "shadow": {
      "card":          "0 2px 12px rgba(0,0,0,0.06)",
      "cardHover":     "0 4px 20px rgba(0,0,0,0.10)",
      "modal":         "0 8px 40px rgba(0,0,0,0.16)",
      "appContainer":  "0 32px 80px rgba(0,0,0,0.28)",
      "navTop":        "0 -4px 20px rgba(0,0,0,0.08)"
    },
    "typography": {
      "fontFamily":    "DM Sans, -apple-system, BlinkMacSystemFont, sans-serif",
      "fontSizeXs":    "11px",
      "fontSizeSm":    "13px",
      "fontSizeBase":  "15px",
      "fontSizeMd":    "17px",
      "fontSizeLg":    "20px",
      "fontSizeXl":    "24px",
      "fontSize2xl":   "32px",
      "fontSize3xl":   "44px"
    },
    "spacing": {
      "pagePaddingH":  "20px",
      "pagePaddingTop":"20px",
      "space1":        "4px",
      "space2":        "8px",
      "space3":        "12px",
      "space4":        "16px",
      "space5":        "20px",
      "space6":        "24px",
      "space8":        "32px"
    }
  }
}
```

---

## 5. Riesgos / Validaciones para Codex

### 🔴 Crítico

| # | Riesgo | Acción requerida |
|---|--------|-----------------|
| R1 | `layout.tsx` puede ya tener un provider de auth que envuelve todo el árbol. Añadir `.app-exterior` / `.app-container` dentro del provider, no afuera, para no romper contexto. | Codex debe verificar la estructura actual de `layout.tsx` antes de modificar. |
| R2 | Si ya existe un `BottomNav` o layout con navegación, reemplazarlo puede romper rutas activas. | Verificar si existe y cuál es su implementación actual antes de crear uno nuevo. |
| R3 | `overflow: hidden` en el contenedor puede romper modales (`AddMealLogModal`) que usan portals o se renderizan fuera del contenedor. | Si el modal usa `createPortal` en `document.body`, funciona correctamente. Si se renderiza dentro del contenedor, revisar z-index y overflow. |

### 🟡 Medio

| # | Riesgo | Acción requerida |
|---|--------|-----------------|
| R4 | La fuente `DM Sans` puede no estar disponible. | Verificar si el proyecto ya importa alguna Google Font. Si no, añadir import en `layout.tsx`. Alternativa aceptable: `Plus Jakarta Sans` o `Nunito`. |
| R5 | Tailwind puede estar configurado con `content` estricto y purgar las clases CSS custom. | Los tokens deben estar en un archivo CSS importado globalmente, no solo en clases Tailwind. |
| R6 | `usePathname()` para el estado activo del bottom nav requiere que el componente sea Client Component (`'use client'`). | Marcar `BottomNav.tsx` como client component. |
| R7 | En mobile real (viewport < 430px), `max-height: 844px` no aplica bien — debe usarse `100dvh`. | Usar `100dvh` en mobile, `844px` solo en desktop via media query. |

### 🟢 Bajo / Cosmético

| # | Riesgo | Acción requerida |
|---|--------|-----------------|
| R8 | El color exacto del fondo exterior (`#8C95A3`) es una aproximación del diseño. | Ajuste visual mínimo aceptable. Si el cliente tiene el hex exacto de Figma, reemplazarlo. |
| R9 | Los iconos del bottom nav dependen de la librería instalada. | Verificar en `package.json`: Lucide React (`lucide-react`), Heroicons (`@heroicons/react`), u otra. Seleccionar iconos equivalentes según la librería disponible. |
| R10 | El tab de Recipes (`/recipes`) no aparece en el bottom nav del diseño LifeFit original (solo 4 tabs). | Decisión adoptada: usar 5 tabs planos. Si el equipo prefiere 4 tabs + FAB, Codex debe definir qué tab se elimina o cómo se estructura. |
