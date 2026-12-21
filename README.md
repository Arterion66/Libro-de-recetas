# Codex Gastronomicus

Un grimorio culinario personal, estático y extensible. La primera entrega establece la identidad visual, carga contenido JSON y ofrece navegación entre portada, biblioteca, ficha de receta, herbario y laboratorio. Está hecha con HTML, CSS y JavaScript vanilla, sin compilación ni dependencias externas.

## Desarrollo local

Sirve la carpeta mediante cualquier servidor HTTP estático. Por ejemplo, con Python instalado se puede ejecutar `python -m http.server 8000` desde la raíz y abrir `http://localhost:8000`. Python solo actúa como servidor de archivos durante desarrollo. No abrir con `file://`.

El grimorio usa un lector de pliego único. Puedes cambiar de folio con las pestañas del canto, los botones de los bordes, o arrastrando horizontalmente sobre el libro. En recetas, el pliego de instrucciones se abre al avanzar. En móvil, ficha e inventario usan páginas sucesivas.

## Contenido

- `data/recipes.json` — catálogo distribuido, esquema v1.
- `data/ingredients.json` — catálogo reutilizable de ingredientes.
- `data/categories.json` — capítulos ampliables.
- `assets/images/` — recursos visuales locales.
- `docs/architecture.md` — arquitectura y evolución por fases.
- `docs/data-format.md` — contrato de recetas e ingredientes.
- `docs/development-plan.md` — plan de implementación.

El Ragù alla bolognese recoge una versión de casa. Las demás entradas son muestras pendientes de revisión.

## Añadir recetas y recursos

Añade una entrada con identificador estable a `data/recipes.json`, respetando el formato documentado en `docs/data-format.md`. Reutiliza IDs de ingredientes o agrega sus registros a `data/ingredients.json`. Los archivos visuales deben permanecer en `assets/` y las referencias deben ser rutas relativas al sitio. Actualiza el catálogo de categorías si corresponde.

## GitHub Pages

El proyecto incluye `index.html`, `.nojekyll`, rutas relativas y navegación hash. Para publicar cuando se autorice, registra y sube los cambios a un repositorio GitHub, habilita Pages desde la rama y carpeta elegidas en la configuración del repositorio y espera el despliegue. Al estar en un subdirectorio se conservan los recursos relativos. Este proyecto no se ha publicado.

## Alcance actual

Esta entrega cubre el núcleo visual y de consulta de la Fase 1. IndexedDB, editor, importación/exportación, temporizadores, despensa y progreso pertenecen a fases posteriores.
