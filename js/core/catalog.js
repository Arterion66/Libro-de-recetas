export const ingredientFor = (catalog, id) => catalog.ingredients.find(item => item.id === id);

export async function loadCatalog() {
  const [recipeData, ingredientData, categoryData] = await Promise.all([
    fetch('data/recipes.json').then(checkedJson),
    fetch('data/ingredients.json').then(checkedJson),
    fetch('data/categories.json').then(checkedJson)
  ]);
  for (const [name, data, key] of [['recipes', recipeData, 'recipes'], ['ingredients', ingredientData, 'ingredients'], ['categories', categoryData, 'categories']]) {
    if (data.schemaVersion !== 1 || !Array.isArray(data[key])) throw new Error(`Catálogo ${name} incompatible`);
    const ids = data[key].map(item => item.id);
    if (new Set(ids).size !== ids.length) throw new Error(`Identificadores repetidos en ${name}`);
  }
  return { recipes: recipeData.recipes, ingredients: ingredientData.ingredients, categories: categoryData.categories };
}
async function checkedJson(response) {
  if (!response.ok) throw new Error(`No se pudo cargar el catálogo (${response.status})`);
  return response.json();
}
