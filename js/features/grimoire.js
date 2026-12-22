import { byId, escapeHtml, formatDuration } from '../core/dom.js';

const ingredientFor = (catalog, id) => catalog.ingredients.find(item => item.id === id);
const categoryFor = (catalog, id) => catalog.categories.find(item => item.id === id)?.name || 'Sin capítulo';
function totalTimeLabel(recipe) {
  if (Number.isFinite(recipe.times.total)) return formatDuration(recipe.times.total);
  const { prep, cook, rest } = recipe.times;
  const total = [prep, cook, rest].every(Number.isFinite) ? prep + cook + rest : null;
  const approximate = Number.isFinite(total) && (recipe.times.prepEstimated || recipe.times.cookEstimated);
  return `${approximate ? "≈ " : ""}${formatDuration(total)}`;
}

export function renderRecent(catalog) {
  if (!byId('recent-list')) return;
  byId('recent-list').innerHTML = catalog.recipes.slice(1, 4).map((recipe, index) => `<a class="recent-entry" href="#recipe/${recipe.id}"><span class="recent-num">0${index + 2}</span><span class="recent-glyph">${ingredientFor(catalog, recipe.ingredients[0]?.ingredientId)?.icon || '✦'}</span><span class="recent-name"><b>${escapeHtml(recipe.title)}</b><small>${escapeHtml(categoryFor(catalog, recipe.categoryId))} · ${escapeHtml(recipe.difficulty)}</small></span><span class="recent-time">${totalTimeLabel(recipe)}</span><span class="recent-arrow">↗</span></a>`).join('');
}

export function renderIndex(catalog) {
  const grouped = catalog.categories.map(category => ({category, recipes: catalog.recipes.filter(recipe => recipe.categoryId === category.id)})).filter(group => group.recipes.length);
  byId('toc-list').innerHTML = grouped.map((group, index) => `<section class="toc-chapter"><div class="toc-chapter-heading"><span>CAPÍTULO ${String(index + 1).padStart(2,'0')}</span><b>${escapeHtml(group.category.name)}</b></div>${group.recipes.map(recipe => `<a class="toc-entry" href="#recipe/${recipe.id}"><span class="toc-icon" aria-hidden="true">${ingredientFor(catalog,recipe.ingredients[0]?.ingredientId)?.icon || '✦'}</span><span class="toc-title"><b>${escapeHtml(recipe.title)}</b><small>${escapeHtml(recipe.origin)}</small></span><span class="toc-leader"></span><span class="toc-folio">${String(catalog.recipes.indexOf(recipe) + 1).padStart(2,'0')}</span><span class="toc-arrow" aria-hidden="true">↗</span></a>`).join('')}</section>`).join('');
}

export function renderLibrary(catalog) {
  const query = byId('recipe-search').value.trim().toLocaleLowerCase('es');
  const category = byId('category-filter').value;
  const recipes = catalog.recipes.filter(recipe => {
    const ingredientText = recipe.ingredients.map(entry => {
      const item = ingredientFor(catalog, entry.ingredientId);
      return item ? [item.name, ...item.aliases].join(' ') : '';
    }).join(' ');
    return (category === 'all' || recipe.categoryId === category) && `${recipe.title} ${recipe.description} ${ingredientText} ${recipe.tags.join(' ')}`.toLocaleLowerCase('es').includes(query);
  });
  const entries = recipes.map((recipe, index) => `<a class="library-entry" href="#recipe/${recipe.id}"><span class="library-folio">${String(index + 1).padStart(2,'0')}</span><span class="library-emblem">${ingredientFor(catalog, recipe.ingredients[0]?.ingredientId)?.icon || '✦'}</span><span class="library-title"><small>${escapeHtml(categoryFor(catalog, recipe.categoryId))} · ${escapeHtml(recipe.origin)}</small><b>${escapeHtml(recipe.title)}</b><span>${escapeHtml(recipe.description)}</span></span><span class="library-facts"><b>${escapeHtml(recipe.difficulty)}</b><span>◷ ${totalTimeLabel(recipe)}</span><small></small></span><span class="library-open">↗</span></a>`);
  const split = Math.min(2, Math.ceil(entries.length / 2));
  byId('library-list').querySelector('[data-results="first"]').innerHTML = entries.slice(0, split).join('');
  byId('library-list').querySelector('[data-results="second"]').innerHTML = entries.slice(split).join('');
  byId('empty-state').hidden = recipes.length > 0;
}

export function renderIngredients(items, start, root) {
  root.querySelector('.ingredient-encyclopedia').innerHTML = items.map((item, index) => `
    <article class="herb-entry">
      <span class="herb-number">${String(start + index + 1).padStart(2, '0')}</span>
      <span class="herb-icon" aria-hidden="true">${escapeHtml(item.icon)}</span>
      <div>
        <small>${escapeHtml([item.category, item.flavor].filter(Boolean).join(' · '))}</small>
        <h2>${escapeHtml(item.name)}</h2>
        <p>${escapeHtml(item.description)}</p>
        ${item.uses.length ? `<p><b>Usos</b> ${escapeHtml(item.uses.join(' · '))}</p>` : ''}
        ${item.storage ? `<p><b>Conservación</b> ${escapeHtml(item.storage)}</p>` : ''}
      </div>
    </article>`).join('');
}
export function renderAlchemy(catalog, root = byId('view-laboratory')) {
  const items = catalog.recipes.filter(recipe => recipe.categoryId === 'salsas-condimentos' || recipe.subrecipeIds.length);
  root.querySelector('.alchemy-list').innerHTML = items.map(recipe=>`<a class="alchemy-entry" href="#recipe/${recipe.id}"><span>⚗</span><div><small>PREPARACIÓN VINCULABLE · EN REVISIÓN</small><h2>${escapeHtml(recipe.title)}</h2><p>${escapeHtml(recipe.description)}</p></div><b>↗</b></a>`).join('');
}
