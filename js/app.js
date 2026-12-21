import { loadCatalog } from './core/catalog.js';
import { createRouter } from './core/router.js';
import { createPageTurn } from './core/page-turn.js';
import { byId } from './core/dom.js';
import { renderLibrary, renderIndex, renderRecipe, renderRecipeSteps, renderIngredients, renderAlchemy } from './features/grimoire.js';

const catalog = await loadCatalog();
const main = byId('main');
const previous = byId('reader-prev');
const next = byId('reader-next');
const mobile = matchMedia('(max-width: 760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const turn = createPageTurn(byId('page-turn'));
const completed = new Map(catalog.recipes.map(recipe => [recipe.id, new Set()]));
const servingsByRecipe = new Map();
let folios = [];
let current;
let gesture;
let pendingTurn;
let indexJump;
let dragClick = false;

const filter = byId('category-filter');
catalog.categories.forEach(category => filter.add(new Option(category.name, category.id)));
byId('recipe-search').addEventListener('input', () => renderLibrary(catalog));
filter.addEventListener('change', () => renderLibrary(catalog));
renderIndex(catalog);
renderLibrary(catalog);
renderAlchemy(catalog);

byId('mode-toggle').addEventListener('click', event => {
  const cooking = document.body.classList.toggle('kitchen-mode');
  event.currentTarget.setAttribute('aria-pressed', String(cooking));
  byId('mode-label').textContent = cooking ? 'Modo cocina' : 'Modo grimorio';
  resize();
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

function viewFor(folio) {
  return byId(`view-${folio.view === 'recipe-inventory' ? 'recipe' : folio.view}`);
}

function stepPages(recipe, measurement) {
  const indices = recipe.steps.map((_, index) => index);
  renderRecipeSteps(recipe, measurement, indices, 2);
  const leaf = measurement.querySelector('.method-leaf');
  const list = measurement.querySelector('.steps-list');
  const padding = parseFloat(getComputedStyle(leaf).paddingBottom);
  const available = leaf.getBoundingClientRect().bottom - list.getBoundingClientRect().top - padding;
  const pages = [[]];
  let used = 0;
  [...list.children].forEach((step, index) => {
    const height = step.getBoundingClientRect().height;
    const newPhase = index > 0 && recipe.steps[index].phase !== recipe.steps[index - 1].phase;
    if (used && (newPhase || used + height > available)) {
      pages.push([]);
      used = 0;
    }
    pages.at(-1).push(index);
    used += height;
  });
  return pages;
}

function herbariumFolios() {
  const measurement = snapshot({ view: 'ingredients' });
  measurement.style.visibility = 'hidden';
  renderIngredients(catalog.ingredients, 0, measurement);
  main.append(measurement);

  const list = measurement.querySelector('.ingredient-encyclopedia');
  const entries = [...list.children];
  const columns = mobile.matches ? 1 : 2;
  const padding = parseFloat(getComputedStyle(measurement).paddingBottom);
  const rowGap = parseFloat(getComputedStyle(list).rowGap) || 0;
  const available = measurement.getBoundingClientRect().bottom - padding - list.getBoundingClientRect().top;
  const starts = [0];
  let used = 0;

  for (let start = 0; start < entries.length; start += columns) {
    const height = Math.max(...entries.slice(start, start + columns).map(entry => entry.getBoundingClientRect().height));
    const pageFull = start - starts.at(-1) >= 3 * columns;
    if (used && (pageFull || used + rowGap + height > available)) {
      starts.push(start);
      used = 0;
    }
    used += height + (used ? rowGap : 0);
  }
  measurement.remove();

  return starts.map((start, index) => ({
    view: 'ingredients',
    page: index + 1,
    hash: index === 0 ? '#ingredients' : `#ingredients/${index + 1}`,
    start,
    end: starts[index + 1] ?? entries.length
  }));
}

function buildFolios() {
  const measurement = document.createElement('section');
  measurement.className = 'view paper-spread method-view active';
  measurement.style.visibility = 'hidden';
  main.append(measurement);
  const pages = [
    { view: 'cover', hash: '#cover', cover: 'front' },
    { view: 'home', hash: '#home' },
    { view: 'library', hash: '#library' }
  ];
  for (const recipe of catalog.recipes) {
    const id = recipe.id;
    const hash = `#recipe/${id}`;
    pages.push({ view: 'recipe', id, hash });
    const inventoryPages = Math.max(1, Math.ceil(recipe.ingredients.length / 6));
    for (let page = mobile.matches ? 1 : 2; page <= inventoryPages; page++) {
      pages.push({ view: 'recipe-inventory', id, page, hash: `${hash}/inventory/${page}` });
    }
    stepPages(recipe, measurement).forEach((steps, index) => {
      const page = index + 1;
      pages.push({ view: 'recipe-steps', id, page, steps, hash: `${hash}/steps${page > 1 ? `/${page}` : ''}` });
    });
  }
  measurement.remove();
  pages.push(...herbariumFolios());
  pages.push({ view: 'laboratory', hash: '#laboratory' });
  pages.push({ view: 'back-cover', hash: '#back-cover', cover: 'back' });
  return pages;
}

function folioFor(route) {
  const candidates = folios.filter(folio => folio.view === route.view && folio.id === route.id);
  if (candidates.length) {
    if (route.view === 'recipe-inventory' && route.page === 1 && !mobile.matches) {
      return folios.find(folio => folio.view === 'recipe' && folio.id === route.id);
    }
    return candidates.find(folio => folio.page === route.page) || candidates.at(-1);
  }
  if (!route.id) return folios[0];
  return folios.find(folio => folio.view === 'recipe' && folio.id === route.id)
    || folios.find(folio => folio.view === 'library');
}

function fillView(folio, view) {
  view.dataset.page = folio.view;
  if (folio.view === 'ingredients') {
    renderIngredients(catalog.ingredients.slice(folio.start, folio.end), folio.start, view);
  }
  if (folio.view === 'recipe' || folio.view === 'recipe-inventory') {
    renderRecipe(catalog, folio.id, folio.view, folio.page, view, servingsByRecipe);
  }
  if (folio.view === 'recipe-steps') {
    const recipe = catalog.recipes.find(item => item.id === folio.id);
    renderRecipeSteps(recipe, view, folio.steps, folio.page, completed.get(folio.id));
  }
}

function show(folio) {
  const view = viewFor(folio);
  const old = main.querySelector(':scope > .view.active');
  if (old?.contains(document.activeElement)) main.focus({ preventScroll: true });
  old?.classList.remove('active');
  fillView(folio, view);
  view.classList.add('active');
  if (folio.cover) main.dataset.cover = folio.cover;
  else delete main.dataset.cover;
  document.querySelectorAll('[data-nav]').forEach(link => {
    const active = link.dataset.nav === folio.view;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  current = folio;
  const index = folios.indexOf(folio);
  previous.disabled = index <= 0;
  next.disabled = index >= folios.length - 1;
  const before = folios[index - 1];
  const after = folios[index + 1];
  const previousLabel = before?.cover ? 'Cerrar por la portada' :
    folio.cover === 'back' ? 'Abrir desde la contraportada' : 'Pasar a las páginas anteriores';
  const nextLabel = after?.cover ? 'Cerrar con la contraportada' :
    folio.cover === 'front' ? 'Abrir el índice' : 'Pasar a las páginas siguientes';
  previous.setAttribute('aria-label', previousLabel);
  next.setAttribute('aria-label', nextLabel);
  byId('reader-folio').textContent = folio.cover ? '' : `${index} / ${folios.length - 2}`;
}

function snapshot(folio, render = false) {
  const copy = viewFor(folio).cloneNode(true);
  if (render) fillView(folio, copy);
  copy.classList.add('active');
  // The animation uses the same class-based styles while keeping document IDs unique.
  copy.removeAttribute('id');
  copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  return copy;
}

function beginTurn(destination, direction, top, {
  from = current,
  outgoing = snapshot(from),
  incoming = snapshot(destination, true)
} = {}) {
  turn.begin({
    outgoing,
    incoming,
    opening: from.cover,
    closing: destination.cover,
    direction,
    top,
    single: mobile.matches
  });
}

function stopIndexJump() {
  const destination = indexJump;
  indexJump = null;
  main.removeAttribute('aria-busy');
  turn.clear();
  return destination;
}

function completeIndexJump() {
  const destination = stopIndexJump();
  show(destination);
  if (document.activeElement === main) {
    const title = byId(destination.view === 'home' ? 'index-title' : 'recipe-title');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}

function playIndexJump(destination, direction) {
  const first = folios.indexOf(current);
  const last = folios.indexOf(destination);
  const distance = Math.abs(last - first);
  const pace = Math.min(205, Math.max(75, 1200 / Math.max(1, distance - 1)));
  indexJump = destination;
  main.setAttribute('aria-busy', 'true');
  main.focus({ preventScroll: true });

  function flip(position, outgoing) {
    const nextFolio = folios[position + direction];
    const final = nextFolio === destination;
    const incoming = snapshot(nextFolio, true);
    beginTurn(nextFolio, direction, false, { from: folios[position], outgoing, incoming });
    turn.finish(true, {
      duration: final ? 250 : pace,
      continuous: !final,
      onComplete: final ? completeIndexJump : () => flip(position + direction, incoming)
    });
  }

  flip(first, snapshot(current));
}

function follow(folio) {
  if (location.hash === folio.hash) {
    pendingTurn = null;
    turn.clear();
    show(folio);
  } else {
    location.hash = folio.hash;
  }
}

function navigate(delta, top = false) {
  if (indexJump) {
    completeIndexJump();
    return;
  }
  if (gesture || pendingTurn) return;
  const destination = folios[folios.indexOf(current) + delta];
  if (!destination) return;
  pendingTurn = { destination, top };
  follow(destination);
}

const router = createRouter({
  onRoute(route) {
    const destination = folioFor(route);
    const requested = pendingTurn;
    pendingTurn = null;
    if (indexJump) stopIndexJump();
    if (!current || current === destination || reducedMotion.matches) {
      turn.clear();
      if (current !== destination) show(destination);
      return;
    }
    const direction = Math.sign(folios.indexOf(destination) - folios.indexOf(current));
    if (requested?.viaIndex && requested.destination === destination) {
      playIndexJump(destination, direction);
      return;
    }
    if (!requested?.dragged || requested.destination !== destination) {
      beginTurn(destination, direction, requested?.top);
    }
    // Keep the new history entry and folio in sync even if a second turn starts.
    show(destination);
    turn.finish(true);
  }
});

folios = buildFolios();
router.start();

function resize() {
  gesture = null;
  main.classList.remove('is-dragging');
  pendingTurn = null;
  const route = stopIndexJump() || current;
  folios = buildFolios();
  show(folioFor(route));
}

const observer = new ResizeObserver(() => {
  if (!current) return;
  const size = `${main.clientWidth}×${main.clientHeight}`;
  if (size === observedSize) return;
  observedSize = size;
  resize();
});
let observedSize = `${main.clientWidth}×${main.clientHeight}`;
observer.observe(main);
mobile.addEventListener('change', resize);
document.fonts.ready.then(resize);
reducedMotion.addEventListener('change', () => {
  if (indexJump) completeIndexJump();
  else turn.clear();
});

previous.addEventListener('click', () => navigate(-1));
next.addEventListener('click', () => navigate(1));
const interactive = 'a, button, input, select, textarea, [contenteditable="true"]';

function readerBounds() {
  const board = current?.cover && viewFor(current).querySelector('.cover-board');
  return (board || main).getBoundingClientRect();
}

function edgeDirection(event, bounds) {
  if (event.clientX < bounds.left - 7 || event.clientX > bounds.right + 7) return 0;
  const width = Math.min(42, bounds.width * .15);
  if (event.clientX - bounds.left <= width) return -1;
  if (bounds.right - event.clientX <= width) return 1;
  return 0;
}

main.addEventListener('click', event => {
  if (dragClick) { dragClick = false; return; }
  const indexLink = current?.view === 'home'
    ? event.target.closest('#toc-list a.toc-entry')
    : current?.id && event.target.closest('a[href="#home"]');
  if (indexLink && !event.defaultPrevented &&
      event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    const destination = folios.find(folio => folio.hash === indexLink.hash);
    if (destination) {
      event.preventDefault();
      pendingTurn = { destination, viaIndex: true };
      follow(destination);
    }
    return;
  }
  if (event.target.closest(interactive)) return;
  const bounds = readerBounds();
  const direction = edgeDirection(event, bounds);
  if (direction) navigate(direction, event.clientY < bounds.top + bounds.height / 2);
});

main.addEventListener('pointerdown', event => {
  if (indexJump || !event.isPrimary || event.button !== 0 || event.target.closest(interactive)) return;
  const bounds = readerBounds();
  if (event.clientX < bounds.left || event.clientX > bounds.right) return;
  const position = (event.clientX - bounds.left) / bounds.width;
  const edge = position < .25 ? -1 : position > .75 ? 1 : 0;
  if (event.pointerType === 'mouse' && !edge) return;
  dragClick = false;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, bounds, edge, top: event.clientY < bounds.top + bounds.height / 2 };
});

main.addEventListener('pointermove', event => {
  const data = gesture;
  if (!data) {
    if (event.pointerType === 'mouse') {
      const direction = edgeDirection(event, readerBounds());
      main.dataset.edge = direction < 0 ? 'prev' : direction > 0 ? 'next' : '';
    }
    return;
  }
  if (event.pointerId !== data.id) return;
  const dx = event.clientX - data.x;
  const dy = event.clientY - data.y;
  if (!data.destination) {
    if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx)) { gesture = null; return; }
    if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
    data.direction = dx < 0 ? 1 : -1;
    if (event.pointerType === 'mouse' && data.direction !== data.edge) return;
    const destination = folios[folios.indexOf(current) + data.direction];
    if (!destination) return;
    data.destination = destination;
    main.setPointerCapture(data.id);
    main.classList.add('is-dragging');
    window.getSelection()?.removeAllRanges();
    if (!reducedMotion.matches) beginTurn(destination, data.direction, data.top);
  }
  const distance = Math.max(0, -dx * data.direction);
  const inward = dy * (data.top ? 1 : -1);
  turn.drag(distance, Math.max(0, distance * .25 + inward));
});

function release(event, cancelled = false) {
  if (!gesture || event.pointerId !== gesture.id) return;
  const data = gesture;
  gesture = null;
  main.classList.remove('is-dragging');
  if (!data.destination) return;
  dragClick = true;
  setTimeout(() => { dragClick = false; }, 0);
  const distance = (data.x - event.clientX) * data.direction;
  const threshold = Math.min(72, Math.max(38, data.bounds.width * .13));
  if (!cancelled && distance >= threshold) {
    pendingTurn = { destination: data.destination, dragged: true };
    follow(data.destination);
  } else {
    turn.finish(false);
  }
}

window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', event => release(event, true));
main.addEventListener('pointerleave', () => { main.dataset.edge = ''; });
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
  const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  if (!direction) return;
  event.preventDefault();
  navigate(direction);
});
