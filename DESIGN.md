---
name: DanieLizarTech — Escritorio nocturno, pintado
description: Portfolio que se navega como el escritorio propio del autor, de noche, iluminado en azul eléctrico, con sus iconos pintados a mano.
source: assets/css/site.css, tools/build.mjs, assets/js/site.js, assets/img/app-*.webp
sidecar: .impeccable/design.json
colors:
  light:
    wall: "#0B2380"
    wall-gradient: "linear-gradient(165deg, #06134A 0%, #0B2380 36%, #1636D6 74%, #2A52FF 100%)"
    chrome: "#050B2A"
    chrome-2: "#142164"
    on-chrome: "#FFFFFF"
    on-chrome-2: "#B9C4FF"
    title: "linear-gradient(90deg, #1F3DFF, #2672A8)"
    title-idle: "linear-gradient(90deg, #26327A, #24506F)"
    electric: "#1F3DFF"
    electric-deep: "#1430C8"
    teal: "#5FE0E6"
    surface: "#F4FBFD"
    surface-2: "#E2F5F8"
    surface-3: "#CDEDF2"
    ink: "#0B1440"
    ink-2: "#34427F"
    accent: "#1F3DFF"
    on-accent: "#FFFFFF"
    accent-soft: "#DCE3FF"
    line: "#C4E3EA"
    danger: "#D42A39"
  dark:
    wall: "#071640"
    wall-gradient: "linear-gradient(165deg, #040A26 0%, #071640 38%, #0C2A8C 78%, #1838D8 100%)"
    chrome: "#03081E"
    chrome-2: "#121C5E"
    surface: "#0B1640"
    surface-2: "#081030"
    surface-3: "#16255E"
    ink: "#EAF6FA"
    ink-2: "#A8C6DD"
    accent: "#9DB0FF"
    on-accent: "#0A0F2E"
    accent-soft: "#1B2668"
    line: "#213068"
typography:
  ui: { family: "DLT Grotesk", weights: "400–850", stretch: "100–120%" }
  text: { family: "DLT Serif", weights: "400–700", italic: true }
  code: { family: "ui-monospace, Cascadia Mono, Consolas" }
  scale: { xs: 0.8125rem, sm: 0.9375rem, ui: 1rem, md: 1.125rem, body: 1.125rem, lg: 1.375rem, h2: "clamp(2rem, 1.3rem + 1.8vw, 3.25rem)", display: "clamp(2.75rem, 1.4rem + 3.2vw, 5.25rem)" }
rounded: { s: 8px, base: 14px, l: 24px, pill: 999px }
spacing: [4, 8, 12, 16, 24, 32, 48, 64, 96]
motion: { dur-1: 120ms, dur-2: 200ms, dur-3: 320ms, ease-out: "cubic-bezier(.16, 1, .3, 1)", spring: "cubic-bezier(.3, 1.6, .5, 1)" }
---

# DESIGN.md — DanieLizarTech

Registro del sistema tal como se ha construido (dirección C, «Escritorio nocturno, pintado», elegida por el propietario el 2026-11-28). Todo lo que figura aquí sale del código publicado; si este documento y `assets/css/site.css` discrepan, manda el CSS y este documento se corrige.

## 1. Visión general

Un ordenador propio, de noche. El fondo es un cielo azul profundo que se aclara hacia el azul eléctrico, con dos haces de luz (azul y turquesa) y dos capas de motas que derivan despacio. Encima, los seis iconos pintados a mano por el propietario (estilo maffhu, turquesa), una tarjeta-ventana que adelanta About me y una barra de tareas nocturna. Las ventanas son papel turquesa pálido (marino profundo en oscuro) bajo una barra de título en degradado azul eléctrico → turquesa, con el título en cursiva gruesa.

La metáfora de sistema operativo es la navegación, no un disfraz: es original, no imita Windows, macOS ni ningún otro SO, y nunca quita espacio al contenido. El CV (Resume) queda siempre a un paso.

## 2. Color

Dos mundos de color que conviven en la misma pantalla:

- **La noche (escritorio, barra de tareas, menú de inicio, barra de lectura).** `--wall-grad` en 165°: en claro va de `#06134A` a `#2A52FF`; en oscuro de `#040A26` a `#1838D8`. Cromo nocturno `--chrome` (`#050B2A` / `#03081E`) y `--chrome-2` para hover y separadores. Texto `--on-chrome` blanco, secundario `--on-chrome-2` `#B9C4FF`. La barra de tareas es `--bar` (`rgb(3 8 30 / .8)`) con filo superior turquesa al 55 %.
- **El papel (ventanas, tarjeta, vista de lectura).** `--surface` `#F4FBFD`, `--surface-2` `#E2F5F8` (navegación lateral, campos, enlaces de contacto), `--surface-3` `#CDEDF2` (hover). En oscuro, marino: `#0B1640` / `#081030` / `#16255E`. Tinta `--ink` `#0B1440` y `--ink-2` `#34427F`; en oscuro `#EAF6FA` y `#A8C6DD`.
- **Azul eléctrico, el color de marca.** `--electric` `#1F3DFF` es el acento en claro (selección en la navegación, títulos de área, enlaces, botones) y el botón Resume de la tarjeta en ambos temas. En oscuro, el acento sobre papel pasa a `#9DB0FF` con `--on-accent` `#0A0F2E` para mantener AA; el botón Resume de la tarjeta sigue en `#1F3DFF` con texto blanco.
- **Turquesa, el color de la luz.** `--teal` `#5FE0E6` solo en señales pequeñas sobre la noche: indicador de app abierta, filo de la barra de tareas, flecha de las filas móviles, hover de cerrar ventana. `--teal-line` (`rgb(120 220 230 / .25)`) para filos interiores sobre cromo.
- **Barra de título.** Activa: `--title` `#1F3DFF → #2672A8`, texto blanco. Inactiva: `--title-idle` `#26327A → #24506F`, texto `#C9D6F5`.
- **Rótulos de icono.** Placa nocturna `--label` (`rgb(4 10 38 / .72)`, `.8` en oscuro) con texto blanco; en hover la placa se vuelve `--electric`.
- **Foco.** Sobre la noche, anillo blanco de 3 px (`--focus-on-blue`); dentro de ventanas y lectura, `--focus` (`#1F3DFF` / `#9DB0FF`).

El tema se elige con `prefers-color-scheme` y se fuerza con `data-theme` desde el botón de la barra de tareas. Los dos temas comparten el mismo mundo: la noche nunca se vuelve de día; el claro solo es más eléctrico y el papel más pálido.

## 3. Tipografía

- **DLT Grotesk** (variable, 400–850, anchura 100–120 %, autoalojada, OFL) para toda la interfaz y los titulares.
- **DLT Serif** (400–700, con cursiva) para la lectura larga (`.prose`, biografía, campos del formulario) y para los subtítulos en cursiva bajo los titulares de panel.
- **Mono del sistema** solo para `code`.

Escala en uso:

| Papel | Tamaño | Peso / anchura | Interlineado / tracking |
|---|---|---|---|
| Nombre en la tarjeta | `clamp(2.5rem, 1.2rem + 2.4vw, 3.75rem)` | 850, 118 % | .92, −.03em |
| Display (lectura) | `--text-display` | 820, 118 % | .94, −.035em |
| Título de área | `clamp(2.75rem, …, 5rem)`, acento | 820, 118 % | .95, −.03em |
| H2 de panel | `--text-h2` | 800, 108 % | 1, −.025em |
| Título de ventana | `--text-lg` 1.375rem, **cursiva** | 850 | −.01em |
| Barra de la tarjeta | 1.5rem, **cursiva** | 850 | −.01em |
| Rótulo de icono | `--text-md` 1.125rem | 700, 104 % | — |
| Cuerpo de lectura | `--text-body` 1.125rem, Serif | 400 | 1.62, a todo el ancho de la ventana (decisión del propietario, 2026-11-28) |
| Interfaz | `--text-ui` 1rem | 400–650 | 1.3 |
| Secundario / reloj | `--text-sm` .9375rem / `--text-xs` .8125rem | 600 | cifras tabulares |

Regla: la anchura (`font-stretch`) marca la jerarquía de los titulares; los títulos de ventana y de la tarjeta van en cursiva gruesa sin ensanchar. `<b>` es 650.

## 4. Espacio, forma y elevación

- Escala de 4 px: 4, 8, 12, 16, 24, 32, 48, 64, 96 (`--space-1` … `--space-9`).
- Radios: 8 px (`--radius-s`: botones de barra, placas, imágenes), 14 px (`--radius`: ventanas, tarjeta, CTA, campos), 24 px (`--radius-l`: menú de inicio, hoja de lectura), 999 px para el grupo de controles de ventana y los chips del índice de lectura.
- Medidas fijas: barra de tareas 66 px, barra de título 52 px, objetivo táctil 44 px, navegación lateral 272 px (224 px entre 1024 y 1279 px). Icono de escritorio `clamp(100px, min(9.4vw, 17vh), 156px)` en una rejilla 2×3 que fluye por columnas.
- Anchos máximos de ventana: exploradores 1240 px, About me 1080 px, formulario y 404 760 px, CV 1100 px.
- Elevación: una sombra de ventana (`--shadow-win`: contacto corto + caída larga y blanda) compartida por ventanas, tarjeta, menú de inicio y hoja de lectura. Los iconos pintados llevan `drop-shadow` sobre su silueta (`--shadow-icon`), más corta en la barra de tareas y el menú. No hay bordes de ventana: la separación la da la sombra.

## 5. Iconografía

- **Iconos de app: solo los pintados del propietario.** `assets/img/app-{aboutme,contact,experience,learning,projects,resume}.webp`, 256×256 RGBA, exportados sin metadatos desde `resources/<app>.png` con `tools/optimize_images.py --apps`. El mismo raster sirve en escritorio (100–156 px), barra de tareas (36 px), menú de inicio (64 px), barra de título (32 px) y portada de área (140 px). Nunca se redibujan ni se sustituyen por vectores.
- **Iconos de interfaz:** trazo de 2 px, 24×24, `currentColor`, extremos redondeados (`UI_ICON` en `tools/build.mjs`), a 16–22 px. Solo para acciones (flecha, descargar, buscar, ventana, tema, lectura).
- **Monograma DL** vectorial en el botón de inicio y el arranque.

## 6. Componentes

- **Escritorio.** Iconos con rótulo sobre placa nocturna. Hover: el icono se balancea −6° y sube 6 px con muelle; la placa pasa a azul eléctrico. Activo: escala .94. Cargando: pulso.
- **Tarjeta About me.** Una ventana más: barra de título en degradado con «/About me» y flecha, foto 3:5 con radio pequeño, GIF «Online Now» sobre placa `#0B1440`, nombre en grotesca ancha, rol en `--ink-2` y botón Resume azul eléctrico (58 px, 1.5rem, 850). En escritorio ancho se oculta cuando hay una ventana abierta.
- **Barra de tareas.** Inicio (50 px, degradado de título, monograma; abierto = blanco con monograma azul), seis apps con icono pintado y un indicador turquesa bajo cada una (0 → 10 px abierta, 22 px página actual), y a la derecha Vista de lectura, tema y reloj real con fecha (`es-ES`, cifras tabulares).
- **Menú de inicio.** Panel nocturno de radio 24 px con filo interior turquesa, nombre ancho, rol, rejilla 3×2 de apps pintadas y pie con enlaces.
- **Ventana.** Barra de título en degradado (icono pintado, título en cursiva, enlace secundario, grupo de controles en píldora oscura translúcida; cerrar se vuelve turquesa en hover). Cuerpo en `--surface`. Hasta 3 ventanas, escalonadas 30 px; la cuarta cierra la menos usada. Arrastrables con puntero fino; maximizada ocupa todo menos la barra de tareas; Esc cierra y devuelve el foco.
- **Explorador (Learning, Projects, Experience).** Navegación lateral en `--surface-2` con buscador, árbol `<details>` con chevron dibujado en CSS y selección en relleno de acento. Paneles por fragmento (`:target`), sin JS necesario; portada de área centrada con icono pintado grande y título de dos líneas (acento + tinta). Cabecera de panel con H2 ancho, subtítulo serif en cursiva y metadatos a la derecha.
- **Botones.** Base 54 px, radio 14 px, 750. Dentro de ventanas: relleno de acento; hover a cromo nocturno. Flecha que se desplaza 3 px en hover; activo baja 1 px.
- **Campos.** 52 px mínimo, `--surface-2`, filo `--line`, texto en Serif, hover del filo a `#8FA2FF`.
- **Vista de lectura.** Barra nocturna fija; una hoja de papel de 920 px con radio 24 px sobre el escritorio; índice en chips de píldora `--accent-soft`; títulos de sección anchos en acento.
- **Móvil (< 64em).** Pantalla de inicio: la tarjeta arriba y las apps como filas nocturnas (`rgb(4 10 38 / .62)`, filo turquesa interior) con icono de 48 px y flecha turquesa. Las apps abren a pantalla completa con barra de título fija y botón de volver; sin barra de tareas ni controles de ventana.

## 7. Movimiento

Un momento propio: **la ventana crece desde el icono que la abre** (`transform-origin` calculado en `site.js`, escala .18 → 1 en 320 ms `--ease-out`; cierra en 200 ms `--ease-in`). Alrededor, sin competir: balanceo con muelle del icono, subida de 3 px en la barra de tareas, indicador turquesa que crece, paneles que entran desplazándose 18 px, escalonado de 40 ms al arrancar, y el fondo que deriva (haces de 14 y 19 s, motas de 34 y 60 s). Todo el desplazamiento se multiplica por `--move`; con `prefers-reduced-motion` vale 0, el fondo queda quieto y las ventanas solo funden en 120 ms. El arranque (menos de 1 s, saltable, una vez por sesión) no aparece con movimiento reducido.

## 8. Reglas

**Hacer**
- Sacar todo valor nuevo de los tokens de `:root`; los dos temas se definen solo cambiando tokens.
- Mantener la noche fuera y el papel dentro: cromo, escritorio y barras en azul nocturno; contenido sobre `--surface`.
- Usar el degradado de título para lo que es «una ventana» (ventanas, tarjeta, botón de inicio) y nada más.
- Reservar el turquesa para señales pequeñas de luz sobre la noche.
- Usar los iconos pintados del propietario como única imagen de app, con su `drop-shadow`.
- Comprobar AA en claro y oscuro; en oscuro el acento sobre papel es `#9DB0FF`.
- Que todo funcione sin JS: paneles por fragmento, enlaces reales.

**No hacer**
- No imitar Windows, macOS ni otro SO (ni semáforos, ni menú de inicio calcado).
- No dibujar iconos de app por máquina (losas, glifos genéricos) ni mezclarlos con los pintados.
- No usar clichés de ciberseguridad: lluvia de código, candados, escudos, terminal verde, glitch, fondos binarios.
- No añadir terceros, fuentes externas, estilos o scripts inline fuera del hash permitido.
- No añadir antetítulos ni etiquetas sobre los titulares; la jerarquía la llevan la anchura y el tamaño.
- No tocar el contenido de `_content/` para resolver un problema visual.

## 9. Divergencias conocidas (no canonizadas)

- Algunos colores van escritos a mano fuera de los tokens: placa del GIF `#0B1440`, barra de desplazamiento `#7FA8D8`, botón de inicio abierto `#FFFFFF`/`#1F3DFF`, texto de barras `#FFFFFF`, filo de la barra de tareas `rgb(95 224 230 / .55)`, fondo de filas móviles y hovers translúcidos. Funcionan, pero no son parte del sistema: si se tocan, pasarlos a tokens.
- La lista de contacto de About me usa dos pictogramas vectoriales bicolor (`.ci`, de `APP_ICON` en `tools/build.mjs`), no los iconos pintados. Es una excepción heredada a 26 px, no un patrón para iconos de app nuevos.
- Los botones de descarga muestran «⬇» porque viene del contenido congelado (`.dl-emoji`, oculto a lectores de pantalla). No es un recurso de diseño.
