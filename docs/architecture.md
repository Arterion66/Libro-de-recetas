# Arquitectura

La aplicación se sirve como archivos estáticos. `index.html` es el punto de entrada, el hash identifica la vista y los módulos cargan JSON con `fetch`. Las rutas de recursos y datos son relativas al documento, con lo que se admite una base de despliegue en subdirectorio.

```text
index.html
css/                 tokens, base, componentes, páginas, responsive
js/app.js            arranque y composición
js/core/             navegación, datos y formato
js/features/         biblioteca, ficha, herbario, laboratorio
data/                catálogo versionado con Git
assets/images/       imágenes locales
docs/                decisiones y formatos
```

No se introducen bibliotecas ni compilación. En fases siguientes, `js/services/` separará IndexedDB, importación/exportación, temporizadores y copias de seguridad. IndexedDB almacenará entidades personales y blobs de imagen. El contenido base JSON permanecerá inmutable y se distinguirá visualmente de las revisiones locales. LocalStorage solo contendrá preferencias pequeñas.

Las preparaciones pueden referenciar subrecetas por ID. Al incorporar edición, se validará el grafo para rechazar ciclos antes del guardado. Un importador tratará todos los campos como datos, validará el esquema y nunca ejecutará HTML o código importado.

## Navegación como libro

El lector mantiene un único marco con proporción constante y un orden lineal. Portada, índice, catálogo, recetas, herbario y alquimia ocupan la misma caja exterior. En escritorio el pliego usa una proporción de 1.56 a 1. En móvil el marco adopta proporción de página individual y muestra una cara por folio. La navegación avanza desde el índice al catálogo, atraviesa cada receta y sus instrucciones, continúa por el herbario y acaba en alquimia. El último folio no vuelve al inicio. Si una receta supera seis ingredientes, la lista continúa en folios de inventario sucesivos.

El avance y retroceso están disponibles con los controles en los cantos, clic en los márgenes del libro y gesto horizontal de arrastre. Durante el arrastre, la hoja sigue el puntero y se completa el giro al soltar. Las listas del catálogo y el herbario se distribuyen en folios, sin scroll interior. El lector conserva los enlaces de hash para el índice y el catálogo, y todas las rutas de recursos siguen siendo relativas.

Se revisó [AnyFlip](https://online.anyflip.com/ixltd/frwx/mobile/index.html) como referencia visual y [StPageFlip](https://github.com/Nodlik/StPageFlip), una biblioteca que admite páginas HTML, ratón y tacto con licencia MIT ([licencia](https://github.com/Nodlik/StPageFlip/blob/master/LICENSE)). El entorno de trabajo no pudo resolver `raw.githubusercontent.com` para obtener su distribución. La implementación actual usa CSS 3D y APIs nativas para evitar una dependencia externa. El gesto reconoce el arrastre y ejecuta el giro al soltar, aunque el pliegue no sigue continuamente el puntero como lo hace un motor de libro dedicado.

Se revisaron índice, recetas, elaboración, herbario y alquimia en el navegador de inspección con el servidor local. Se confirmó la secuencia lineal hasta el último folio y que el control de avance se desactiva allí. Opera GX no pudo inspeccionarse: el puente de control no pudo capturar su estado de accesibilidad. La validación visual se hizo en el navegador de inspección integrado; quedan pendientes Opera GX y anchos móviles con el viewport del equipo del usuario.
