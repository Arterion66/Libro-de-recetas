function openChecks() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('codex-gastronomicus', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('ingredient-checks', { keyPath: ['recipeId', 'key'] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      request.onsuccess = () => request.result.close();
      reject(new Error('La base de datos está ocupada'));
    };
  });
}

export async function loadIngredientChecklist() {
  const checks = new Map();
  let database;

  function forRecipe(recipeId) {
    if (!checks.has(recipeId)) checks.set(recipeId, new Set());
    return checks.get(recipeId);
  }

  try {
    database = await openChecks();
    const rows = await new Promise((resolve, reject) => {
      const request = database.transaction('ingredient-checks').objectStore('ingredient-checks').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    rows.forEach(({ recipeId, key }) => forRecipe(recipeId).add(key));
    database.onversionchange = () => {
      database.close();
      database = null;
    };
  } catch {
    database?.close();
    database = null;
  }

  function write(change) {
    if (!database) return Promise.resolve(false);

    return new Promise(resolve => {
      try {
        const transaction = database.transaction('ingredient-checks', 'readwrite');
        const store = transaction.objectStore('ingredient-checks');
        transaction.oncomplete = () => resolve(true);
        transaction.onabort = () => resolve(false);
        change(store);
      } catch {
        resolve(false);
      }
    });
  }

  function save(recipeId, key, checked) {
    const current = forRecipe(recipeId);
    if (checked) current.add(key);
    else current.delete(key);
    return write(store => {
      if (checked) store.put({ recipeId, key });
      else store.delete([recipeId, key]);
    });
  }

  function reset(recipeId) {
    forRecipe(recipeId).clear();
    return write(store => {
      // The second part of every stored key is a string, which sorts before an array.
      store.delete(IDBKeyRange.bound([recipeId], [recipeId, []]));
    });
  }

  return { forRecipe, save, reset };
}
export function ingredientKey(entries, index) {
  const { ingredientId } = entries[index];
  const occurrence = entries.slice(0, index).filter(entry => entry.ingredientId === ingredientId).length;
  return `${ingredientId}:${occurrence}`;
}

