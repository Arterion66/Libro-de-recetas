import { byId, escapeHtml, formatDuration } from '../core/dom.js';

const ingredientFor = (catalog, id) => catalog.ingredients.find(item => item.id === id);
const categoryFor = (catalog, id) => catalog.categories.find(item => item.id === id)?.name || 'Sin capítulo';
function totalTime(recipe) {
  const { prep, cook, rest } = recipe.times;
  return [prep, cook, rest].every(Number.isFinite) ? prep + cook + rest : null;
}

export function renderRecent(catalog) {
  if (!byId('recent-list')) return;
  byId('recent-list').innerHTML = catalog.recipes.slice(1, 4).map((recipe, index) => `<a class="recent-entry" href="#recipe/${recipe.id}"><span class="recent-num">0${index + 2}</span><span class="recent-glyph">${ingredientFor(catalog, recipe.ingredients[0]?.ingredientId)?.icon || '✦'}</span><span class="recent-name"><b>${escapeHtml(recipe.title)}</b><small>${escapeHtml(categoryFor(catalog, recipe.categoryId))} · ${escapeHtml(recipe.difficulty)}</small></span><span class="recent-time">${formatDuration(totalTime(recipe))}</span><span class="recent-arrow">↗</span></a>`).join('');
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
  const entries = recipes.map((recipe, index) => `<a class="library-entry" href="#recipe/${recipe.id}"><span class="library-folio">${String(index + 1).padStart(2,'0')}</span><span class="library-emblem">${ingredientFor(catalog, recipe.ingredients[0]?.ingredientId)?.icon || '✦'}</span><span class="library-title"><small>${escapeHtml(categoryFor(catalog, recipe.categoryId))} · ${escapeHtml(recipe.origin)}</small><b>${escapeHtml(recipe.title)}</b><span>${escapeHtml(recipe.description)}</span></span><span class="library-facts"><b>${escapeHtml(recipe.difficulty)}</b><span>◷ ${formatDuration(totalTime(recipe))}</span><small></small></span><span class="library-open">↗</span></a>`);
  const split = Math.min(2, Math.ceil(entries.length / 2));
  byId('library-list').querySelector('[data-results="first"]').innerHTML = entries.slice(0, split).join('');
  byId('library-list').querySelector('[data-results="second"]').innerHTML = entries.slice(split).join('');
  byId('empty-state').hidden = recipes.length > 0;
}

export function renderRecipe(catalog, id, section = 'recipe', requestedInventoryPage = 1, root = byId('view-recipe'), servingsByRecipe) {
  const recipe = catalog.recipes.find(item => item.id === id);
  if (!recipe) { root.innerHTML = '<div class="not-found"><h1>Esta página no aparece en el índice.</h1><a href="#library">Volver al recetario →</a></div>'; return; }
  const photo = recipe.image ? `<img src="${escapeHtml(recipe.image)}" alt="${escapeHtml(recipe.title)}" class="recipe-photo">` : `<div class="recipe-photo-placeholder"><span>${ingredientFor(catalog, recipe.ingredients[0]?.ingredientId)?.icon || '✦'}</span><small>ILUSTRACIÓN PENDIENTE</small></div>`;
  const isMobile = matchMedia('(max-width: 760px)').matches;
  const ingredientPages = Math.max(1, Math.ceil(recipe.ingredients.length / 6));
  const inventoryPage = Math.min(ingredientPages, Math.max(1, Number(requestedInventoryPage) || 1));
  const visibleIngredients = section === 'recipe' ? recipe.ingredients.slice(0, 6) : recipe.ingredients.slice((inventoryPage - 1) * 6, inventoryPage * 6);
  const nextHref = section === 'recipe' ? (isMobile ? `#recipe/${recipe.id}/inventory/1` : ingredientPages > 1 ? `#recipe/${recipe.id}/inventory/2` : `#recipe/${recipe.id}/steps`) : section === 'recipe-inventory' && inventoryPage < ingredientPages ? `#recipe/${recipe.id}/inventory/${inventoryPage + 1}` : `#recipe/${recipe.id}/steps`;
  const nextLabel = section === 'recipe' && isMobile ? 'Inventario →' : section === 'recipe-inventory' && inventoryPage < ingredientPages ? 'Más materia →' : 'Elaboración →';
  const servings = servingsByRecipe?.get(id) ?? recipe.servings;
  const baseLabel = recipe.servingsEstimated ? 'BASE ORIENTATIVA' : 'BASE';
  const statusLabel = recipe.status === 'personal' ? 'RECETA DE CASA' : 'MUESTRA · PENDIENTE DE REVISIÓN';
  root.innerHTML = `<div class="recipe-toolbar"><a class="text-link" href="#home">← Índice</a><span class="review-note"><i></i> ${statusLabel}</span><a class="text-link recipe-next-link" href="${nextHref}">${nextLabel}</a><button class="print-button" type="button" onclick="window.print()">Imprimir folio</button></div><article class="open-book"><section class="book-page left-page"><div class="page-running"><span>CODEX GASTRONOMICUS</span><span>CAP. ${escapeHtml(categoryFor(catalog,recipe.categoryId).toLocaleUpperCase('es'))}</span></div><p class="recipe-origin">✦ &nbsp; ${escapeHtml(recipe.origin)}</p><h1 id="recipe-title">${escapeHtml(recipe.title)}</h1><p class="recipe-story">${escapeHtml(recipe.story)}</p><div class="recipe-image-wrap">${photo}<span class="photo-credit">✦ &nbsp; ARCHIVO DE LA COCINA</span></div><p class="recipe-description">${escapeHtml(recipe.description)}</p><div class="recipe-stats"><div><small>PREPARACIÓN</small><b>${formatDuration(recipe.times.prep)}</b></div><div><small>COCCIÓN</small><b>${formatDuration(recipe.times.cook)}</b></div><div><small>REPOSO</small><b>${formatDuration(recipe.times.rest)}</b></div><div><small>DIFICULTAD</small><b>${escapeHtml(recipe.difficulty)}</b></div></div><div class="rpg-reward"><span>✧</span><div><small>BOTÍN DE EXPERIENCIA</small><b>${escapeHtml(recipe.reward)}</b></div></div><div class="page-number">— ${String(catalog.recipes.indexOf(recipe)+1).padStart(2,'0')} —</div></section><section class="book-page right-page"><div class="page-running"><span>INVENTARIO DE MATERIA</span><span>${ingredientPages > 1 ? `${inventoryPage} / ${ingredientPages}` : '✦'}</span></div><div class="servings-control"><span>RACIONES</span><button type="button" data-serving="-1" aria-label="Reducir raciones">−</button><b id="serving-count" aria-live="polite">${servings}</b><button type="button" data-serving="1" aria-label="Aumentar raciones">+</button><small>${baseLabel} ${recipe.servings}</small></div><div class="inventory-heading"><h2>${section === 'recipe-inventory' ? 'Lo necesario · continuación' : 'Lo necesario'}</h2><span>${visibleIngredients.length} ELEMENTOS</span></div><ul class="inventory-list">${visibleIngredients.map(entry => {const item=ingredientFor(catalog,entry.ingredientId);return `<li><button class="ingredient-row" type="button" data-ingredient="${escapeHtml(entry.ingredientId)}"><span class="pixel-icon" aria-hidden="true">${item?.icon || '✦'}</span><span class="item-name"><b>${escapeHtml(item?.name || entry.ingredientId)}</b><small>${escapeHtml(entry.note || item?.category || '')}</small></span><span class="item-amount">${escapeHtml(amountText(entry,servings,recipe.servings))}</span><span class="item-check" aria-hidden="true">□</span></button></li>`;}).join('')}</ul><div class="inventory-detail is-empty" id="inventory-detail"><span class="detail-mark">✧</span><p>Selecciona una materia para abrir su nota de herbario.</p></div><div class="utensil-block"><h3>Instrumentos</h3><div>${recipe.utensils.map(tool=>`<span>◈ ${escapeHtml(tool)}</span>`).join('')}</div></div><div class="page-number">— ${String(catalog.recipes.indexOf(recipe)+2).padStart(2,'0')} —</div></section></article>`;
  root.querySelectorAll('.ingredient-row').forEach(button => button.addEventListener('click', () => {
    const item = ingredientFor(catalog, button.dataset.ingredient);
    root.querySelectorAll('.ingredient-row').forEach(row => row.classList.toggle('selected', row === button));
    byId('inventory-detail').classList.remove('is-empty');
    root.querySelector('.right-page').classList.add('showing-detail');
    byId('inventory-detail').innerHTML = `<span class="detail-mark">${escapeHtml(item?.icon || '✧')}</span><div><b>${escapeHtml(item?.name || '')}</b><p>${escapeHtml(item?.description || '')}</p><small>${escapeHtml(item?.flavor || '')} · ${escapeHtml(item?.storage || '')}</small></div>`;
  }));
  root.querySelectorAll('.step-toggle').forEach(button => button.addEventListener('click', () => {const done=button.classList.toggle('done');button.textContent=done?'✓':'○';button.closest('.method-step').classList.toggle('completed',done);}));
  root.querySelectorAll('[data-serving]').forEach(button => button.addEventListener('click', () => {
    const count = root.querySelector('#serving-count');
    const newServings = Math.min(24, Math.max(1, Number(count.textContent) + Number(button.dataset.serving)));
    count.textContent = newServings;
    servingsByRecipe?.set(id, newServings);
    root.querySelectorAll('.item-amount').forEach((node, index) => {
      node.textContent = amountText(visibleIngredients[index], newServings, recipe.servings);
    });
  }));
}

export function renderRecipeSteps(recipe, root, numbers, page = 1, completed = new Set()) {
  const platingStart = recipe.steps.findIndex(step => step.phase === 'plating');
  const plating = platingStart >= 0 && numbers[0] >= platingStart;
  const phaseTitle = plating ? 'Emplatado' : 'Elaboración';
  const continued = plating ? numbers[0] !== platingStart : page > 1;
  const count = plating ? recipe.steps.length - platingStart : platingStart >= 0 ? platingStart : recipe.steps.length;
  root.innerHTML = `<article class="method-section">
    <section class="method-leaf">
      <header class="method-head">
        <div><span class="section-index">RECETA · ${escapeHtml(recipe.title.toLocaleUpperCase('es'))}</span>
          <h2 id="steps-title">${phaseTitle}${continued ? ' · continuación' : ''}</h2></div>
        <span class="method-count">${count} ${count === 1 ? 'PASO' : 'PASOS'}</span>
      </header>
      <div class="steps-list">${numbers.map(index => {
        const step = recipe.steps[index];
        const done = completed.has(index);
        const number = step.phase === 'plating' ? index - platingStart + 1 : index + 1;
        return `<article class="method-step${done ? ' completed' : ''}">
          <span class="step-number">${String(number).padStart(2, '0')}</span>
          <div><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.text)}</p>
          ${step.durationMinutes ? `<span class="step-time">◷ ${formatDuration(step.durationMinutes)}</span>` : ''}</div>
          <button class="step-toggle${done ? ' done' : ''}" type="button" data-step="${index}" aria-pressed="${done}" aria-label="Marcar paso ${number}${step.phase === 'plating' ? ' de emplatado' : ''}">${done ? '✓' : '○'}</button>
        </article>`;
      }).join('')}</div>
    </section>
    <aside class="method-companion method-leaf">
      <span class="section-index">MATERIA Y UTENSILIOS</span>
      <h3>${escapeHtml(recipe.title)}</h3><p>${escapeHtml(recipe.description)}</p>
      <ul>${recipe.utensils.map(tool => `<li>◈ ${escapeHtml(tool)}</li>`).join('')}</ul>
      <p class="source-note">${escapeHtml(recipe.sourceNote)}</p>
    </aside>
  </article>`;
  root.querySelectorAll('.step-toggle').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.step);
    const done = !completed.has(index);
    if (done) completed.add(index);
    else completed.delete(index);
    button.classList.toggle('done', done);
    button.closest('.method-step').classList.toggle('completed', done);
    button.setAttribute('aria-pressed', String(done));
    button.textContent = done ? '✓' : '○';
  }));
}
function amountText(entry, servings, baseServings) {
  if (entry.scaling === 'to-taste') return 'al gusto';
  if (entry.amount === null) return 'sin medir';
  const value = entry.scaling === 'proportional' ? entry.amount * servings / baseServings : entry.amount;
  const unit = entry.unit === 'unidad' || entry.unit === 'unidades'
    ? value === 1 ? 'unidad' : 'unidades'
    : entry.unit;
  return `${value.toLocaleString('es', { maximumFractionDigits: 2 })} ${unit}`.trim();
}

export function renderIngredients(items, start, root) {
  root.querySelector('.ingredient-encyclopedia').innerHTML = items.map((item, index) => `
    <article class="herb-entry">
      <span class="herb-number">${String(start + index + 1).padStart(2, '0')}</span>
      <span class="herb-icon" aria-hidden="true">${escapeHtml(item.icon)}</span>
      <div>
        <small>${escapeHtml(item.category)} · ${escapeHtml(item.flavor)}</small>
        <h2>${escapeHtml(item.name)}</h2>
        <p>${escapeHtml(item.description)}</p>
        <p><b>Usos</b> ${escapeHtml(item.uses.join(' · '))}</p>
        <p><b>Conservación</b> ${escapeHtml(item.storage)}</p>
      </div>
    </article>`).join('');
}
export function renderAlchemy(catalog, root = byId('view-laboratory')) {
  const items = catalog.recipes.filter(recipe => recipe.categoryId === 'salsas-condimentos' || recipe.subrecipeIds.length);
  root.querySelector('.alchemy-list').innerHTML = items.map(recipe=>`<a class="alchemy-entry" href="#recipe/${recipe.id}"><span>⚗</span><div><small>PREPARACIÓN VINCULABLE · EN REVISIÓN</small><h2>${escapeHtml(recipe.title)}</h2><p>${escapeHtml(recipe.description)}</p></div><b>↗</b></a>`).join('');
}
