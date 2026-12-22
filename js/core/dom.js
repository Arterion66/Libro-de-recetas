export const byId = id => document.getElementById(id);
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const countUnits = [
  ['unidad', 'unidades'], ['tallo', 'tallos'], ['diente', 'dientes'],
  ['hoja', 'hojas'], ['porción', 'porciones'], ['nuez', 'nueces'],
  ['cucharadita', 'cucharaditas'], ['paquete', 'paquetes'], ['rodaja', 'rodajas']
];
export function formatDuration(minutes) {
  if (!Number.isFinite(minutes)) return 'Sin registrar';
  if (minutes > 0 && minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} ${days === 1 ? 'día' : 'días'}`;
  }
  return minutes >= 60
    ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`
    : `${minutes} min`;
}

export function formatAmount(entry, servings, baseServings) {
  if (entry.scaling === 'to-taste') return 'al gusto';
  if (entry.amount === null) return 'sin medir';
  const amount = entry.scaling === 'proportional'
    ? entry.amount * servings / (entry.perServing ? 1 : baseServings)
    : entry.amount;
  const forms = countUnits.find(pair => pair.includes(entry.unit));
  const unit = forms ? forms[amount > 0 && amount <= 1 ? 0 : 1] : entry.unit;
  return `${amount.toLocaleString('es', { maximumFractionDigits: 2 })} ${unit}`.trim();
}
