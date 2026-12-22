import { escapeHtml, formatAmount, formatDuration } from '../core/dom.js';
import { ingredientFor } from '../core/catalog.js';
import { ingredientKey } from '../core/ingredient-checklist.js';

function introduction(catalog, recipe) {
  const category = catalog.categories.find(item => item.id === recipe.categoryId)?.name ?? 'Sin capítulo';
  const photo = recipe.image
    ? `<img src="${escapeHtml(recipe.image)}" alt="${escapeHtml(recipe.title)}" class="recipe-photo">`
    : `<div class="recipe-photo-placeholder"><span>${escapeHtml(ingredientFor(catalog, recipe.ingredients[0]?.ingredientId)?.icon ?? '✦')}</span><small>ILUSTRACIÓN PENDIENTE</small></div>`;
  return `
    <div class="page-running"><span>CODEX GASTRONOMICUS</span><span>CAP. ${escapeHtml(category.toLocaleUpperCase('es'))}</span></div>
    <p class="recipe-origin">✦ &nbsp; ${escapeHtml(recipe.origin)}</p>
    <h1>${escapeHtml(recipe.title)}</h1>
    <p class="recipe-story">${escapeHtml(recipe.story)}</p>
    <div class="recipe-image-wrap">${photo}<span class="photo-credit">✦ &nbsp; ARCHIVO DE LA COCINA</span></div>`;
}

function recipeFacts(recipe, showHeading) {
  const stats = Number.isFinite(recipe.times.total) ? [
    ['Tiempo total', formatDuration(recipe.times.total)],
    ['Tiempo activo', formatDuration(recipe.times.active)],
    ['Dificultad', recipe.difficulty],
    ['Ingredientes', recipe.ingredientDifficulty]
  ] : [
    ['Preparación', `${recipe.times.prepEstimated ? '≈ ' : ''}${formatDuration(recipe.times.prep)}`],
    ['Cocción', `${recipe.times.cookEstimated ? '≈ ' : ''}${formatDuration(recipe.times.cook)}`],
    ['Reposo', formatDuration(recipe.times.rest)],
    ['Dificultad', recipe.difficulty]
  ];
  return `
    ${showHeading ? '<h2 class="recipe-facts-title">Ficha de la receta</h2>' : ''}
    <p class="recipe-description">${escapeHtml(recipe.description)}</p>
    <div class="recipe-stats">${stats.map(([label, value]) => `<div><small>${label.toUpperCase()}</small><b>${escapeHtml(value)}</b></div>`).join('')}</div>
    <div class="rpg-reward"><span aria-hidden="true">✧</span><div><small>BOTÍN DE EXPERIENCIA</small><b>${escapeHtml(recipe.reward)}</b></div></div>`;
}

function inventory(catalog, recipe, { start, end, group }, servings, checked) {
  const total = recipe.ingredients.length;
  const range = start + 1 === end ? end : `${start + 1}–${end}`;
  const rows = recipe.ingredients.slice(start, end).map((entry, offset) => {
    const item = ingredientFor(catalog, entry.ingredientId);
    const index = start + offset;
    const name = escapeHtml(item?.name ?? entry.ingredientId);
    const available = checked.has(ingredientKey(recipe.ingredients, index));
    return `
      <li class="ingredient-row" data-ingredient-index="${index}">
        <button class="ingredient-info" type="button" aria-label="Consultar ${name}">
          <span class="pixel-icon" aria-hidden="true">${escapeHtml(item?.icon ?? '✦')}</span>
          <span class="item-name"><b>${name}</b><small>${escapeHtml(entry.note || item?.category)}</small></span>
        </button>
        <span class="item-amount">${escapeHtml(formatAmount(entry, servings, recipe.servings))}</span>
        <label class="ingredient-check" title="Ya tengo ${name}">
          <input type="checkbox" aria-label="Ya tengo ${name}"${available ? ' checked' : ''}>
        </label>
      </li>`;
  }).join('');
  return `
    <section class="recipe-block">
      <div class="inventory-heading">
        <h2>${group ? escapeHtml(group) : `Lo necesario${start ? ' · continuación' : ''}`}</h2>
        <span>${range} DE ${total}</span>
      </div>
      <ul class="inventory-list">${rows}</ul>
    </section>`;
}

function utensils(recipe) {
  return `
    <section class="recipe-block recipe-utensils">
      <h2>Utensilios</h2>
      <ul>${recipe.utensils.map(tool => `<li>${escapeHtml(tool)}</li>`).join('')}</ul>
      ${recipe.sourceNote ? `<p class="source-note">${escapeHtml(recipe.sourceNote)}</p>` : ''}
    </section>`;
}

export const phaseTitle = phase => phase === 'plating' ? 'Emplatado' : phase || 'Elaboración';

function method(recipe, { start, end, phaseStart, phaseEnd, phase }, completed) {
  const title = phaseTitle(phase);
  const count = phaseEnd - phaseStart;
  const rows = recipe.steps.slice(start, end).map((step, offset) => {
    const index = start + offset;
    const number = index - phaseStart + 1;
    const done = completed.has(index);
    return `
      <article class="method-step${done ? ' completed' : ''}">
        <span class="step-number">${String(number).padStart(2, '0')}</span>
        <div>
          <h3>${escapeHtml(step.title)}</h3>
          <p>${escapeHtml(step.text)}</p>
          ${step.durationMinutes ? `<span class="step-time">◷ ${formatDuration(step.durationMinutes)}</span>` : ''}
        </div>
        <button class="step-toggle${done ? ' done' : ''}" type="button" data-step="${index}" aria-pressed="${done}" aria-label="Marcar paso ${number} · ${escapeHtml(title)}">${done ? '✓' : '○'}</button>
      </article>`;
  }).join('');
  return `
    <section class="recipe-block recipe-method">
      <header class="method-head">
        <h2>${escapeHtml(title)}${start > phaseStart ? ' · continuación' : ''}</h2>
        <span class="method-count">${count} ${count === 1 ? 'PASO' : 'PASOS'}</span>
      </header>
      <div class="steps-list">${rows}</div>
    </section>`;
}

function leafBody(catalog, recipe, blocks, servings, completed, checked) {
  if (!blocks.length) return '';
  const isIntro = blocks[0].kind === 'intro';
  return `
    ${isIntro ? '' : `<div class="page-running"><span>${escapeHtml(recipe.title.toLocaleUpperCase('es'))}</span></div>`}
    ${blocks.map(block => {
      if (block.kind === 'intro') return introduction(catalog, recipe);
      if (block.kind === 'facts') return recipeFacts(recipe, !isIntro);
      if (block.kind === 'inventory') return inventory(catalog, recipe, block, servings, checked);
      if (block.kind === 'utensils') return utensils(recipe);
      return method(recipe, block, completed);
    }).join('')}`;
}

function recipeLeaf(catalog, { recipe, blocks, number }, side, { servings, completed, checked }) {
  return `
    <section class="book-page ${side}-page" data-recipe-leaf="${escapeHtml(recipe.id)}">
      <div class="recipe-leaf-content${blocks[0]?.kind === 'intro' ? ' has-intro' : ''}">${leafBody(catalog, recipe, blocks, servings, completed, checked)}</div>
      ${blocks.length ? `<div class="page-number">— ${String(number).padStart(2, '0')} —</div>` : ''}
    </section>`;
}

function recipeLeaves(catalog, recipe, measurement, singleLeaf) {
  const leaves = [[{ kind: 'intro' }]];
  const completed = new Set();
  const content = measurement.querySelector('.recipe-leaf-content');
  const available = content.clientHeight;
  // Measure the actual typeset blocks at the same width as a visible leaf.
  function fits(blocks) {
    content.classList.toggle('has-intro', blocks[0]?.kind === 'intro');
    content.innerHTML = leafBody(catalog, recipe, blocks, recipe.servings, completed, completed);
    return content.scrollHeight <= available;
  }

  const facts = { kind: 'facts' };
  const factsInIntro = fits([...leaves[0], facts]);
  if (factsInIntro) leaves[0].push(facts);
  const tools = { kind: 'utensils' };
  const hasTools = recipe.utensils.length > 0 || Boolean(recipe.sourceNote);
  const toolsInIntro = hasTools && factsInIntro && !singleLeaf && fits([...leaves[0], tools]);
  if (toolsInIntro) leaves[0].push(tools);

  let blocks = [];
  function append(block) {
    const previous = blocks.at(-1);
    const extend = previous?.kind === block.kind && previous.phase === block.phase && previous.group === block.group;
    const candidate = extend ? [...blocks.slice(0, -1), { ...previous, end: block.end }] : [...blocks, block];
    if (blocks.length && !fits(candidate)) {
      leaves.push(blocks);
      blocks = [block];
    } else {
      blocks = candidate;
    }
  }

  if (!factsInIntro) append(facts);
  recipe.ingredients.forEach(({ group }, start) => append({ kind: 'inventory', group, start, end: start + 1 }));
  if (hasTools && !toolsInIntro) append(tools);
  for (let phaseStart = 0; phaseStart < recipe.steps.length;) {
    const phase = recipe.steps[phaseStart].phase;
    let phaseEnd = phaseStart + 1;
    while (phaseEnd < recipe.steps.length && recipe.steps[phaseEnd].phase === phase) phaseEnd++;
    const block = { kind: 'method', phase, start: phaseStart, end: phaseEnd, phaseStart, phaseEnd };
    if (phase === 'plating' && fits([...blocks, block])) {
      blocks.push(block);
    } else if (phase === 'plating' && fits([block])) {
      if (blocks.length) leaves.push(blocks);
      blocks = [block];
    } else {
      for (let start = phaseStart; start < phaseEnd; start++) {
        append({ ...block, start, end: start + 1 });
      }
    }
    phaseStart = phaseEnd;
  }
  if (blocks.length) leaves.push(blocks);

  const path = `#recipe/${recipe.id}`;
  let inventoryPage = 0;
  let methodPage = 0;
  return leaves.map((blocks, index) => {
    const routes = index === 0 ? [{ view: 'recipe', hash: path }] : [];
    if (blocks.some(block => block.kind === 'inventory' || block.kind === 'facts' && index > 0) ||
        blocks.every(block => block.kind === 'utensils')) {
      const page = ++inventoryPage;
      routes.push({ view: 'recipe-inventory', page, hash: `${path}/inventory/${page}` });
    }
    if (blocks.some(block => block.kind === 'method')) {
      const page = ++methodPage;
      routes.push({ view: 'recipe-steps', page, hash: `${path}/steps${page > 1 ? `/${page}` : ''}` });
    }
    return { recipe, blocks, number: index + 1, routes: routes.map(route => ({ ...route, id: recipe.id })) };
  });
}

export function recipeFolios(catalog, measurement, singleLeaf) {
  const leaves = catalog.recipes.flatMap(recipe => recipeLeaves(catalog, recipe, measurement, singleLeaf));
  const folios = [];
  const stride = singleLeaf ? 1 : 2;
  for (let start = 0; start < leaves.length; start += stride) {
    const spread = leaves.slice(start, start + stride);
    const routes = spread.flatMap(leaf => leaf.routes);
    const nextLeaf = leaves[start + stride];
    const labels = { inventory: 'Lo necesario', facts: 'Ficha', utensils: 'Utensilios', method: 'Elaboración' };
    const next = nextLeaf?.recipe === spread[0].recipe
      ? { hash: nextLeaf.routes[0].hash, label: labels[nextLeaf.blocks[0].kind] }
      : null;
    folios.push({ ...routes[0], routes, leaves: spread, next });
  }
  return folios;
}

function recipeActions(recipe, mixed) {
  const title = escapeHtml(recipe.title);
  const qualifier = mixed ? ` · ${title}` : '';
  return `
    <details class="recipe-print-menu">
      <summary class="print-button" aria-label="Imprimir${qualifier}">Imprimir</summary>
      <div class="recipe-print-options">
        <button type="button" data-print="recipe">Receta completa</button>
        ${recipe.ingredients.length ? '<button type="button" data-print="shopping">Lista de la compra <span class="shopping-count"></span></button>' : ''}
      </div>
    </details>
    <button class="print-button recipe-reset" type="button" aria-label="Reiniciar pasos e ingredientes${qualifier}">Reiniciar</button>`;
}

function servingControls({ recipe, servings }, mixed) {
  if (!recipe.ingredients.length) return '';
  const base = `Base ${recipe.servingsEstimated ? 'orientativa ' : ''}${recipe.servings}`;
  const label = recipe.servingUnit === 'bol' ? 'Boles' : 'Raciones';
  const qualifier = mixed ? ` · ${escapeHtml(recipe.title)}` : '';
  return `
    <div class="servings-control" role="group" aria-label="${label}. ${base}${qualifier}">
      <span title="${base}">${label.toUpperCase()}</span>
      <button type="button" data-serving="-1" aria-label="Reducir ${label.toLowerCase()}${qualifier}">−</button>
      <b class="serving-count" aria-live="polite">${servings}</b>
      <button type="button" data-serving="1" aria-label="Aumentar ${label.toLowerCase()}${qualifier}">+</button>
      <small>${base}</small>
    </div>`;
}

export function renderRecipeFolio(catalog, folio, root, { servingsByRecipe, completed, checklist, print, singleLeaf }) {
  const first = folio.leaves[0];
  const second = folio.leaves[1];
  const mixed = Boolean(second && second.recipe !== first.recipe);
  const states = (mixed ? [first, second] : [first]).map(({ recipe }) => ({
    recipe,
    servings: servingsByRecipe.get(recipe.id) ?? recipe.servings,
    completed: completed.get(recipe.id),
    checked: checklist.forRecipe(recipe.id)
  }));
  const [left, right = left] = states;
  const status = left.recipe.status === 'personal' ? 'RECETA DE CASA' : 'MUESTRA · PENDIENTE DE REVISIÓN';
  const hasInventory = folio.leaves.some(leaf => leaf.blocks.some(block => block.kind === 'inventory'));
  const index = '<a class="text-link" href="#home">← Índice</a>';
  const toolbar = mixed ? states.map((state, indexOfSide) => `
    <div class="recipe-toolbar-group" data-recipe-controls>
      ${indexOfSide === 0 ? index : ''}
      ${recipeActions(state.recipe, true)}
      ${servingControls(state, true)}
    </div>`).join('') : `
    <div class="recipe-toolbar-group">
      ${index}
      ${folio.view === 'recipe' ? `<span class="review-note"><i></i> ${status}</span>` : ''}
      ${recipeActions(left.recipe, false)}
    </div>
    <div class="recipe-toolbar-group recipe-toolbar-actions">
      ${servingControls(left, false)}
      ${folio.next ? `<a class="text-link recipe-next-link" href="${escapeHtml(folio.next.hash)}">${escapeHtml(folio.next.label)} →</a>` : ''}
    </div>`;

  root.innerHTML = `
    <div class="recipe-toolbar${mixed ? ' recipe-toolbar-mixed' : ''}">${toolbar}</div>
    <article class="open-book">
      ${recipeLeaf(catalog, first, 'left', left)}
      ${second ? recipeLeaf(catalog, second, 'right', right) : singleLeaf ? '' : `
        <section class="book-page right-page recipe-chapter-end">
          <div class="page-running"><span>CODEX GASTRONOMICUS</span></div>
          <a class="recipe-chapter-link" href="#ingredients"><span aria-hidden="true">❦</span> El herbario →</a>
        </section>`}
    </article>
    <output class="recipe-check-status" role="status"></output>
    ${hasInventory ? `
      <dialog class="ingredient-dialog" aria-labelledby="ingredient-dialog-title">
        <form method="dialog"><button class="print-button" type="submit">Cerrar</button></form>
        <h2 id="ingredient-dialog-title"></h2><p></p><small></small>
      </dialog>` : ''}`;

  root.querySelector('.book-page h1, .book-page h2').id = 'recipe-title';
  const checkStatus = root.querySelector('.recipe-check-status');
  const controls = mixed ? root.querySelectorAll('[data-recipe-controls]') : [root.querySelector('.recipe-toolbar')];
  const pages = mixed ? root.querySelectorAll('[data-recipe-leaf]') : [root.querySelector('.open-book')];
  states.forEach((state, indexOfState) => {
    bindRecipeControls(catalog, root, controls[indexOfState], pages[indexOfState], checkStatus, state, { servingsByRecipe, checklist, print });
  });
}

function bindRecipeControls(catalog, root, controls, pageContent, checkStatus, state, { servingsByRecipe, checklist, print }) {
  const { recipe, completed, checked } = state;
  const shoppingButton = controls.querySelector('[data-print="shopping"]');
  function updateShoppingCount() {
    if (!shoppingButton) return;
    const missing = recipe.ingredients.filter((entry, index) => !entry.prepared && !checked.has(ingredientKey(recipe.ingredients, index))).length;
    shoppingButton.disabled = missing === 0;
    shoppingButton.querySelector('.shopping-count').textContent = missing ? `(${missing})` : '· Completa';
  }
  updateShoppingCount();
  function showStepState(button, done) {
    button.classList.toggle('done', done);
    button.closest('.method-step').classList.toggle('completed', done);
    button.setAttribute('aria-pressed', String(done));
    button.textContent = done ? '✓' : '○';
  }

  controls.querySelector('.recipe-reset').addEventListener('click', async () => {
    const saving = checklist.reset(recipe.id);
    completed.clear();
    pageContent.querySelectorAll('[data-ingredient-index] input:checked').forEach(input => { input.checked = false; });
    pageContent.querySelectorAll('[data-step][aria-pressed="true"]').forEach(button => showStepState(button, false));
    updateShoppingCount();
    checkStatus.textContent = 'Pasos e ingredientes desmarcados.';
    if (!await saving && checkStatus.isConnected) {
      checkStatus.textContent = 'Marcas borradas en esta sesión. El navegador no pudo guardar el cambio.';
    }
  });
  controls.querySelectorAll('[data-print]').forEach(button => button.addEventListener('click', () => {
    controls.querySelector('.recipe-print-menu').open = false;
    print({ recipe, servings: state.servings, checked }, button.dataset.print === 'shopping');
  }));
  controls.querySelectorAll('[data-serving]').forEach(button => button.addEventListener('click', () => {
    state.servings = Math.min(24, Math.max(1, state.servings + Number(button.dataset.serving)));
    servingsByRecipe.set(recipe.id, state.servings);
    controls.querySelector('.serving-count').textContent = state.servings;
    pageContent.querySelectorAll('[data-ingredient-index]').forEach(row => {
      const entry = recipe.ingredients[Number(row.dataset.ingredientIndex)];
      row.querySelector('.item-amount').textContent = formatAmount(entry, state.servings, recipe.servings);
    });
  }));
  pageContent.querySelectorAll('[data-ingredient-index]').forEach(row => {
    const index = Number(row.dataset.ingredientIndex);
    const entry = recipe.ingredients[index];
    const key = ingredientKey(recipe.ingredients, index);
    const check = row.querySelector('input');
    check.addEventListener('change', async () => {
      const saved = checklist.save(recipe.id, key, check.checked);
      updateShoppingCount();
      if (!await saved && row.isConnected) {
        checkStatus.textContent = 'Las marcas se mantienen en esta sesión. El navegador no pudo guardarlas.';
      }
    });
    row.querySelector('.ingredient-info').addEventListener('click', () => {
      const item = ingredientFor(catalog, entry.ingredientId);
      if (!item) return;
      const dialog = root.querySelector('.ingredient-dialog');
      dialog.querySelector('h2').textContent = item.name;
      dialog.querySelector('p').textContent = item.description;
      dialog.querySelector('small').textContent = [item.flavor, item.storage].filter(Boolean).join(' · ');
      dialog.showModal();
    });
  });
  pageContent.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.step);
    const done = !completed.has(index);
    if (done) completed.add(index);
    else completed.delete(index);
    showStepState(button, done);
  }));
}
