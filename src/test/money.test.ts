import { describe, expect, it } from 'vitest';
import { formatEta, formatKopecks, formatQuantity } from '../lib/money';

const normalize = (value: string) => value.replace(/\s/g, ' ');

describe('formatKopecks', () => {
  it('форматирует целые рубли с разделителем разрядов и знаком рубля', () => {
    expect(normalize(formatKopecks(13_178_600))).toBe('131 786 ₽');
    expect(normalize(formatKopecks(203_800))).toBe('2 038 ₽');
    expect(normalize(formatKopecks(26_978_600))).toBe('269 786 ₽');
    expect(formatKopecks(13_178_600)).toContain('\u00A0₽');
  });

  it('показывает копейки, только если они ненулевые', () => {
    expect(normalize(formatKopecks(123_45))).toBe('123,45 ₽');
    expect(normalize(formatKopecks(100_50))).toBe('100,50 ₽');
    expect(normalize(formatKopecks(0))).toBe('0 ₽');
  });

  it('отклоняет некорректные значения', () => {
    expect(() => formatKopecks(Number.NaN)).toThrow(RangeError);
    expect(() => formatKopecks(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('formatQuantity', () => {
  it('добавляет единицу измерения через неразрывный пробел', () => {
    expect(formatQuantity(8, 'шт.')).toBe('8\u00A0шт.');
    expect(formatQuantity(32, 'шт.')).toBe('32\u00A0шт.');
  });
});

describe('formatEta', () => {
  it('заменяет дефис в числовом диапазоне на тире', () => {
    expect(formatEta('2-3 рабочих дня после оплаты')).toBe('2–3 рабочих дня после оплаты');
    expect(formatEta('5-7 рабочих дней после оплаты')).toBe('5–7 рабочих дней после оплаты');
  });

  it('не трогает дефисы вне диапазона', () => {
    expect(formatEta('после оплаты')).toBe('после оплаты');
    expect(formatEta('самовывоз')).toBe('самовывоз');
  });
});
