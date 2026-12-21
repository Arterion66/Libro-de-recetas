# Formato de datos v1

Todos los catálogos incluyen un `schemaVersion` entero. Los IDs son cadenas únicas y estables en minúsculas con guiones. Los vínculos se realizan por ID. Las cantidades numéricas admiten escalado cuando `scaling` vale `proportional`; `fixed`, `to-taste` y `range` conservan su semántica. Los tiempos se expresan en minutos.

Una receta contiene `id`, `title`, `categoryId`, `status`, `origin`, `description`, `story`, `image`, `difficulty`, `times`, `servings`, `rating`, `ingredients`, `utensils`, `steps`, `tags` y `subrecipeIds`. Cada ingrediente de receta contiene `ingredientId`, `amount`, `unit`, `scaling`, `note` y `optional`. Un `amount` de rango tiene `min` y `max`. Un paso tiene `id`, `title`, `text`, `durationMinutes` opcional y `temperature` opcional.

Un ingrediente contiene `id`, `name`, `aliases`, `category`, `icon`, `description`, `flavor`, `uses`, `substitutions`, `techniques`, `storage`, `allergens` y `notes`. Los campos opcionales pueden omitirse, no deben cambiar silenciosamente de tipo.

Las recetas de demostración usan el estado `needs-review`. El estado `personal` identifica una versión de casa. Si la cantidad o el tiempo son desconocidos, se guardan como `null`. `servingsEstimated` indica que las raciones base son orientativas. Los pasos de emplatado llevan `phase: "plating"` al final de la receta y se muestran en un folio propio.
