# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Reclutadores y empresas que evalúan el perfil de Daniel Lizarte Cáceres para un puesto en ciberseguridad, protección de datos o desarrollo. Llegan con poco tiempo: quieren saber quién es, qué ha hecho y dónde trabajó, y llevarse el CV.

## Product Purpose
Portfolio personal que presenta la trayectoria del propietario sección por sección: experiencia, formación (Learning), proyectos, CV y contacto. Una visita tiene éxito cuando el visitante ve o descarga el CV (Resume).

## Positioning
Une normativa y técnica. Por un lado, cumplimiento: RGPD, ISO 27002, ENS y análisis de riesgos MAGERIT, aplicados en PRODAT. Por otro, práctica técnica: auditorías, escaneos de vulnerabilidades, 28 write-ups de máquinas DockerLabs y desarrollo de herramientas propias, como el cuadro de mando del TFG.

## Operating Context
- Se navega como un sistema operativo original: escritorio con ventanas en pantallas grandes y lanzador con apps a pantalla completa en móvil. Es el modelo de navegación y la identidad del sitio, no un disfraz.
- Rutas fijas: `/`, `/desktop/{aboutme,contact,experience,learning,projects,resume,logged,index_logged}.html`, `/lectura.html` (vista de lectura lineal) y `/404.html`. El detalle se enlaza con fragmentos (`learning.html#cripto`).
- El contacto va por un formulario de Formspree. El CV está en PDF (`resources/DanielLizarteCaceres_Curriculum2025.pdf`).

## Capabilities and Constraints
- Sitio estático en GitHub Pages con dominio `danielizartech.com`. El HTML se genera con `node tools/build.mjs` desde `_content/`; los estilos están en `assets/css/site.css` y el comportamiento en `assets/js/site.js`.
- **Contenido congelado**: no se añade, quita, reescribe ni corrige ningún texto. Las incidencias se documentan y no se arreglan. Los rótulos de interfaz viven solo en `_content/ui-strings.json`.
- Todo el contenido debe funcionar y leerse sin JavaScript. Un clic abre cualquier sección. Hay un tope de 3 ventanas, y Esc cierra la ventana y devuelve el foco.
- **Privacidad**: ninguna petición a terceros al cargar, sin analítica ni cookies, fuentes autoalojadas con licencia OFL, y CSP estricta (sin estilos ni scripts inline salvo el que va con hash).
- El boot de arranque se conserva por decisión del propietario: menos de 1 s, se puede saltar, una vez por sesión, y no aparece con movimiento reducido. También se conserva el GIF «Online Now».

## Brand Commitments
- Nombre: Daniel Lizarte Cáceres. Marca del sitio: «DanieLizarTech». Usuario de GitHub: xDaliK.
- Rol en portada: «Graduado en Ingeniería Informática». CTA principal: Resume.
- Interfaz en español con `lang="es"`; los rótulos de sección originales en inglés (Learning, Projects…) se mantienen y se marcan con `lang="en"`.
- Restricción visual fijada por el propietario: estilo tecnológico con **azul eléctrico predominante**.
- Fuera de lugar: clichés de ciberseguridad (lluvia de código, hacker con capucha, candados, escudos o llaves decorativos, fondos binarios o hexadecimales, terminal verde sobre negro, glitch, falsos «access granted» o escaneos) e imitar Windows, macOS, iOS, Android u otro SO real.

## Evidence on Hand
- Contenido real en `_content/`: 3 empleos (PRODAT, APPIA Group, FISCOGESTIÓ), 47 elementos de formación, 41 elementos de proyectos (12 universitarios, DockerLabs y 28 write-ups en PDF en `resources/writeups/`), About me, Contact y Resume.
- Imágenes: foto del CV (`resources/fotocv.png`) e imágenes de asignaturas y logos optimizadas en `assets/img/`.
- **No existen** testimonios, clientes, cifras de negocio, prensa ni certificaciones aparte de las del contenido. No se pueden inventar.

## Product Principles
1. El CV es el destino: cada pantalla deja Resume a un paso.
2. La claridad para quien evalúa rápido manda sobre el efecto visual.
3. La metáfora de SO sirve para navegar; nunca cuesta espacio de contenido ni comunica información falsa.
4. Un profesional de la privacidad no puede incumplir sus propios estándares: sin rastreo, sin terceros, accesible.

## Accessibility & Inclusion
WCAG 2.2 AA en tema claro y oscuro, objetivos táctiles de al menos 24×24 px, operable por completo con teclado, soporte completo de `prefers-reduced-motion` y sitio funcional sin JavaScript.
