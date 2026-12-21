# Plan de desarrollo

## Preparación
Directorio inspeccionado y encontrado vacío. Las referencias aportadas se usaron como dirección conceptual; no se recibieron capturas o URLs de interfaces para estudiar. Identidad propia basada en cuero, pergamino, bronce y tipografía editorial, con fotografía gastronómica y detalles de inventario pixelado construidos en CSS.

## Fase 1 — El núcleo del Grimorio
1. Identidad y estructura estática.
2. Esquemas JSON e identificadores estables.
3. Navegación hash y carga del catálogo.
4. Biblioteca, ficha de dos páginas y detalle de ingredientes.
5. Diseño adaptable y verificación de servidor local/ruta base.

## Fase 2 — El grimorio editable
IndexedDB, editor, borradores, favoritos persistentes, importación/exportación, escalado completo y copias portables.

## Fase 3 — La misión culinaria
Modo cocina, estados de pasos, temporizadores con marcas de tiempo, subrecetas, diario y despensa.

## Fase 4 — La experiencia RPG
Experiencia, logros, habilidades y recursos gráficos ampliados. La progresión seguirá siendo opcional.

## Fase 5 — Libro físico y publicación
Composición CSS de impresión, selecciones de capítulo, índice, accesibilidad y rendimiento. Service Worker solo si se justifica. La publicación requiere petición explícita.

## Formatos y arquitectura fijados
Contenido distribuido en JSON UTF-8 con `schemaVersion: 1`; datos personales en IndexedDB en fases futuras; ajustes pequeños en LocalStorage. Módulos ES nativos en `js/`, estilos en capas y rutas relativas. Ver `architecture.md` y `data-format.md`.
