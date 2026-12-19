const wholeRubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const fractionalRubles = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Форматирует сумму в копейках как рубли: 13178600 → "131 786 ₽".
 * Если есть ненулевые копейки, показывает два знака после запятой.
 */
export function formatKopecks(kopecks: number): string {
  if (!Number.isFinite(kopecks)) {
    throw new RangeError(`Некорректная сумма в копейках: ${kopecks}`);
  }
  const rubles = kopecks / 100;
  const formatter = Math.abs(kopecks) % 100 === 0 ? wholeRubles : fractionalRubles;
  return `${formatter.format(rubles)}\u00A0₽`;
}

/** Количество с единицей измерения: 8, "шт." → "8 шт." (с неразрывным пробелом). */
export function formatQuantity(quantity: number, unit: string): string {
  return `${quantity}\u00A0${unit}`;
}

/** "2-3 рабочих дня" → "2–3 рабочих дня" (типографское тире в числовых диапазонах). */
export function formatEta(eta: string): string {
  return eta.replace(/(\d)\s*-\s*(\d)/g, '$1–$2');
}
