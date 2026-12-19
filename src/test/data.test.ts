import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseOrder, summarizeItems } from '../lib/order';

describe('Исходные учебные данные', () => {
  it('совпадают с materials/order.json без изменений', () => {
    const original = readFileSync(resolve(process.cwd(), 'materials/order.json'), 'utf8');
    const bundled = readFileSync(resolve(process.cwd(), 'src/data/order.json'), 'utf8');
    expect(bundled).toBe(original);
    expect(baseOrder.number).toBe('853933');
  });

  it('содержат 10 позиций: 9 подобраны и 1 ожидает подбора', () => {
    expect(baseOrder.items).toHaveLength(10);
    expect(baseOrder.totalCount).toBe(10);
    expect(baseOrder.processedCount).toBe(9);
    expect(baseOrder.paymentStatus).toBe('unpaid');
    expect(baseOrder.currency).toBe('RUB');

    const matched = baseOrder.items.filter((item) => item.status === 'matched');
    const pending = baseOrder.items.filter((item) => item.status === 'pending');
    expect(matched).toHaveLength(9);
    expect(pending).toHaveLength(1);
    expect(pending[0]?.id).toBe(10);
    expect(baseOrder.items.map((item) => item.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('у ожидающей позиции нет цены, поставщика и срока — это не бесплатный товар и не ноль', () => {
    const pending = baseOrder.items.find((item) => item.id === 10);
    expect(pending).toBeDefined();
    expect(pending?.clientName).toBe('Тройник DN160/110 45°');
    expect(pending?.quantity).toBe(4);
    expect(pending?.unit).toBe('шт.');
    expect(pending?.supplierName).toBeNull();
    expect(pending?.supplierSku).toBeNull();
    expect(pending?.unitPriceKopecks).toBeNull();
    expect(pending?.lineTotalKopecks).toBeNull();
    expect(pending?.shippingEta).toBeNull();
    expect(pending?.status).toBe('pending');
  });

  it('суммы строк согласованы с количеством и ценой, а итог — 131 786 ₽', () => {
    for (const item of baseOrder.items) {
      if (item.status === 'matched') {
        expect(item.unitPriceKopecks).not.toBeNull();
        expect(item.lineTotalKopecks).toBe((item.quantity ?? 0) * (item.unitPriceKopecks ?? 0));
      }
    }

    const summary = summarizeItems(baseOrder.items);
    expect(summary).toEqual({
      totalCount: 10,
      matchedCount: 9,
      pendingCount: 1,
      totalKopecks: 13_178_600,
    });
    expect(baseOrder.totalKopecks).toBe(13_178_600);
    expect(summary.totalKopecks).toBe(baseOrder.totalKopecks);
  });

  it('реквизиты и счёт помечены как учебные', () => {
    expect(baseOrder.payer).toMatchObject({
      name: 'ООО Учебный покупатель',
      inn: '0000000000',
      kpp: '000000000',
      address: 'Учебный адрес, дом 0',
      email: 'buyer@example.com',
      isFictional: true,
    });
    expect(baseOrder.invoice).toMatchObject({
      number: 'DEMO-853933',
      filename: 'invoice-demo.pdf',
      isTraining: true,
    });
  });
});
