export function createRouter({ onRoute }) {
  function resolve() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'recipe' && parts[1] && parts[2] === 'steps') return { view: 'recipe-steps', id: decodeURIComponent(parts[1]), page: Math.max(1, Number(parts[3]) || 1) };
    if (parts[0] === 'recipe' && parts[1] && parts[2] === 'inventory') return { view: 'recipe-inventory', id: decodeURIComponent(parts[1]), page: Math.max(1, Number(parts[3]) || 1) };
    if (parts[0] === 'recipe' && parts[1]) return { view: 'recipe', id: decodeURIComponent(parts.slice(1).join('/')) };
    if (parts[0] === 'ingredients') return { view: 'ingredients', page: Math.max(1, Number(parts[1]) || 1) };
    const sections = ['cover', 'home', 'library', 'ingredients', 'laboratory', 'back-cover'];
    return { view: sections.includes(parts[0]) ? parts[0] : 'cover' };
  }
  return { resolve, start() { window.addEventListener('hashchange', () => onRoute(resolve())); onRoute(resolve()); } };
}
