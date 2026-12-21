# Codex Gastronomicus

## Principios del proyecto
- Aplicación estática sin build. Solo HTML, CSS, módulos JavaScript, JSON y APIs nativas.
- Mantener rutas relativas para funcionar en una subruta de GitHub Pages.
- El sitio completo se consulta dentro de un único libro de pliegos enfrentados. Las secciones y los pasos avanzan como folios sucesivos, nunca como spreads apilados verticalmente.
- Conservar navegación por controles en los cantos, clic en márgenes y gesto horizontal, además de enlaces de índice y búsqueda.
- En escritorio, cada spread ocupa el lector de altura fija. En móvil se muestra una página por folio.
- No añadir frameworks, backend, CDN ni dependencias obligatorias.
- El contenido de `data/` es versionado y distribuible. Los datos personales futuros vivirán en IndexedDB. LocalStorage se reserva a preferencias pequeñas.
- Las recetas de demostración se identifican como pendientes de revisión. No describir tradiciones culinarias como verificadas sin fuentes.
- Mantener accesibilidad, navegación por teclado, responsive y `prefers-reduced-motion`.
- Nunca publicar ni conectar automáticamente el repositorio a GitHub.

## Arquitectura
- `index.html` proporciona el shell y vistas de navegación por hash.
- `js/app.js` inicia módulos. `js/core/` contiene navegación y utilidades. `js/features/` contiene biblioteca, receta e ingredientes.
- `data/` incluye JSON con `schemaVersion` y relaciones mediante identificadores estables.
- CSS se divide en tokens, base, componentes, página y responsive.
- `assets/` contiene recursos locales originales, con subdirectorios por tipo.

## Validación
- Probar en servidor HTTP estático, también bajo una ruta de subdirectorio.
- Revisar consola, enlaces, escalado y anchos móvil/tablet/escritorio antes de cerrar una fase.
- No confiar en `file://` para módulos ES o carga JSON.
