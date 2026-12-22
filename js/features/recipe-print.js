import { ingredientFor } from '../core/catalog.js';
import { escapeHtml, formatAmount, formatDuration } from '../core/dom.js';
import { ingredientKey } from '../core/ingredient-checklist.js';
import { phaseTitle } from './recipe.js';

function printableIngredients(catalog, recipe, servings, checked, shopping) {
  const rows = recipe.ingredients.flatMap((entry, index) => {
    if (shopping && (entry.prepared || checked.has(ingredientKey(recipe.ingredients, index)))) return [];
    const item = ingredientFor(catalog, entry.ingredientId);
    return [`
      <li class="printed-ingredient">
        ${shopping ? '<span class="paper-checkbox" aria-hidden="true"></span>' : ''}
        <div><strong>${escapeHtml(item?.name ?? entry.ingredientId)}</strong>
          ${entry.group || entry.note ? `<small>${escapeHtml([entry.group, entry.note].filter(Boolean).join(' · '))}</small>` : ''}</div>
        <span class="printed-quantity">${escapeHtml(formatAmount(entry, servings, recipe.servings))}</span>
      </li>`];
  });
  if (!rows.length) return '<p>No quedan ingredientes por comprar.</p>';
  return `<ul class="printed-ingredients${shopping ? ' printed-shopping-list' : ''}">${rows.join('')}</ul>`;
}

function printableMethod(title, steps) {
  if (!steps.length) return '';
  return `
    <section>
      <h2>${escapeHtml(title)}</h2>
      <ol class="printed-steps">${steps.map(step => `
        <li><strong>${escapeHtml(step.title)}</strong>
          ${step.durationMinutes ? ` <small>· ${formatDuration(step.durationMinutes)}</small>` : ''}
          <p>${escapeHtml(step.text)}</p>
        </li>`).join('')}</ol>
    </section>`;
}

export function createRecipePrinter(catalog, getCurrentRecipe) {
  const sheet = document.getElementById('print-document');

  function prepare({ recipe, servings, checked }, shopping = false) {
    const portion = recipe.servingUnit === 'bol' ? `${servings} ${servings === 1 ? 'bol grande' : 'boles grandes'}` : servings === 1
      ? `1 ración${recipe.servingsEstimated ? ' orientativa' : ''}`
      : `${servings} raciones${recipe.servingsEstimated ? ' orientativas' : ''}`;
    sheet.innerHTML = `
      <article class="printed-recipe">
        <header class="printed-heading">
          <p class="printed-label">${shopping ? 'Lista de la compra' : 'Codex Gastronomicus'}</p>
          <h1>${escapeHtml(recipe.title)}</h1>
          <p>${escapeHtml(portion)}${shopping ? ' · Ingredientes pendientes' : ` · ${escapeHtml(recipe.origin)}`}</p>
          ${shopping ? '' : `<p>${escapeHtml(recipe.description)}</p>`}
        </header>
        ${shopping || !recipe.image ? '' : `<img class="printed-photo" src="${escapeHtml(recipe.image)}" alt="${escapeHtml(recipe.title)}">`}
        <section>
          ${shopping ? '' : '<h2>Ingredientes</h2>'}
          ${printableIngredients(catalog, recipe, servings, checked, shopping)}
        </section>
        ${shopping ? '' : `
          ${recipe.utensils.length ? `<section><h2>Utensilios</h2><p>${escapeHtml(recipe.utensils.join(' · '))}</p></section>` : ''}
          ${[...new Set(recipe.steps.map(step => step.phase))].map(phase =>
            printableMethod(phaseTitle(phase), recipe.steps.filter(step => step.phase === phase))
          ).join('')}
          ${recipe.sourceNote ? `<p class="printed-note">${escapeHtml(recipe.sourceNote)}</p>` : ''}
        `}
      </article>`;
    document.body.classList.add('printing-recipe');
  }

  window.addEventListener('beforeprint', () => {
    if (document.body.classList.contains('printing-recipe')) return;
    const context = getCurrentRecipe();
    if (context) prepare(context);
  });

  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-recipe');
    sheet.replaceChildren();
  });

  return async (context, shopping) => {
    prepare(context, shopping);
    const photo = sheet.querySelector('.printed-photo');
    if (photo && !photo.complete) await photo.decode().catch(() => {});
    window.print();
  };
}
