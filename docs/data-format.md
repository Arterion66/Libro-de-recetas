# Formato de datos v1

Todos los catálogos incluyen un `schemaVersion` entero. Los IDs son cadenas únicas y estables en minúsculas con guiones. Los vínculos se realizan por ID. Las cantidades numéricas admiten escalado cuando `scaling` vale `proportional`; `fixed`, `to-taste` y `range` conservan su semántica. Los tiempos se expresan en minutos.

Una receta contiene `id`, `title`, `categoryId`, `status`, `origin`, `description`, `story`, `image`, `difficulty`, `times`, `servings`, `rating`, `ingredients`, `utensils`, `steps`, `tags` y `subrecipeIds`. Cada ingrediente de receta contiene `ingredientId`, `amount`, `unit`, `scaling`, `note` y `optional`. Un `amount` de rango tiene `min` y `max`. Un paso tiene `id`, `title`, `text`, `durationMinutes` opcional y `temperature` opcional.

Un ingrediente contiene `id`, `name`, `aliases`, `category`, `icon`, `description`, `flavor`, `uses`, `substitutions`, `techniques`, `storage`, `allergens` y `notes`. Los campos opcionales pueden omitirse, no deben cambiar silenciosamente de tipo.

Las recetas de demostración usan el estado `needs-review`. El estado `personal` identifica una versión de casa. Si la cantidad o el tiempo son desconocidos, se guardan como `null`. `servingsEstimated` indica que las raciones base son orientativas. Los pasos de emplatado llevan `phase: "plating"` al final de la receta y se agrupan bajo su propio encabezado.

`times.total` y `times.active` permiten indicar el tiempo total y el activo en minutos. `ingredientDifficulty` describe la facilidad de conseguir los ingredientes y `servingUnit: "bol"` cambia la unidad del selector. Una entrada con `group` aparece bajo el encabezado indicado. Las cantidades proporcionales se expresan para el lote base, salvo cuando `perServing` es verdadero, en cuyo caso se expresan por ración y se multiplican por el número seleccionado. Cada fase del método puede llevar un título en `phase` para agrupar sus pasos consecutivos.

`prepared: true` identifica un ingrediente que se obtiene en otro paso de la misma receta y se excluye de la lista de la compra.

`times.prepEstimated` y `times.cookEstimated` marcan los tiempos aproximados con «≈» en la ficha y en el total calculado del recetario.
