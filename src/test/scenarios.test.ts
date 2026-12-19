import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCENARIO_ID,
  DEMO_PENDING_OFFER,
  DEMO_TOTAL_KOPECKS,
  getScenario,
  INVOICE_BASE_URL,
  INVOICE_FULL_URL,
  parseScenarioId,
  PROCESSING_STAGES,
  SCENARIO_IDS,
  scenarioSearch,
} from '../lib/scenarios';

const normalize = (value: string) => value.replace(/\s/g, ' ');

describe('Сценарий по умолчанию (данные задания)', () => {
  const view = getScenario('matching');

  it('показывает этап подбора, 9 из 10 позиций и предварительный итог', () => {
    expect(view.stage).toBe('matching');
    expect(view.stageTitle).toBe('Подбираем товары');
    expect(view.matchedCount).toBe(9);
    expect(view.pendingCount).toBe(1);
    expect(view.totalCount).toBe(10);
    expect(view.totalKopecks).toBe(13_178_600);
    expect(view.totalIsFinal).toBe(false);
    expect(view.demoAssumptionApplied).toBe(false);
  });

  it('не изменяет исходные позиции и не подставляет цену ожидающей позиции', () => {
    expect(view.items).toHaveLength(10);
    expect(view.items[9]).toMatchObject({
      id: 10,
      clientName: 'Тройник DN160/110 45°',
      quantity: 4,
      unit: 'шт.',
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: 'pending',
    });
    expect(view.items.slice(0, 9).every((item) => item.status === 'matched')).toBe(true);
  });

  it('отделяет оплату от обработки: счёт предварительный, действие не требуется', () => {
    expect(view.payment.state).toBe('unpaid');
    expect(view.payment.label).toBe('Не оплачен');
    expect(view.payment.tone).toBe('neutral');
    expect(view.action.required).toBe(false);
    expect(view.action.ctaLabel).toBeNull();
    expect(normalize(view.payment.note)).toContain('131 786 ₽');
    expect(view.payment.note).toContain('9 подобранных позиций');
  });

  it('ведёт на исходный учебный PDF из материалов', () => {
    expect(view.invoice.number).toBe('DEMO-853933');
    expect(view.invoice.url).toBe(INVOICE_BASE_URL);
    expect(view.invoice.filename).toBe('invoice-demo.pdf');
    expect(view.invoice.isFinal).toBe(false);
  });
});

describe('Сценарий «Предложение готово»', () => {
  const view = getScenario('offer_ready');

  it('подбирает 10-ю позицию по явно помеченному демо-предложению', () => {
    expect(view.demoAssumptionApplied).toBe(true);
    expect(view.matchedCount).toBe(10);
    expect(view.pendingCount).toBe(0);
    expect(view.items[9]).toMatchObject({
      id: 10,
      clientName: 'Тройник DN160/110 45°',
      supplierName: DEMO_PENDING_OFFER.supplierName,
      supplierSku: 'DEMO-010',
      quantity: 4,
      unit: 'шт.',
      unitPriceKopecks: 3_450_000,
      lineTotalKopecks: 13_800_000,
      shippingEta: DEMO_PENDING_OFFER.shippingEta,
      status: 'matched',
    });
  });

  it('считает итог 269 786 ₽ и делает его окончательным', () => {
    expect(view.totalKopecks).toBe(DEMO_TOTAL_KOPECKS);
    expect(view.totalKopecks).toBe(26_978_600);
    expect(view.totalKopecks).toBe(13_178_600 + 4 * 3_450_000);
    expect(view.totalIsFinal).toBe(true);
    expect(normalize(view.totalNote)).not.toContain('может измениться');
  });

  it('требует действие покупателя и отдельно показывает оплату «Ожидает оплаты»', () => {
    expect(view.stageTitle).toBe('Предложение готово');
    expect(view.payment.state).toBe('awaiting_payment');
    expect(view.payment.label).toBe('Ожидает оплаты');
    expect(view.payment.tone).toBe('attention');
    expect(view.action.required).toBe(true);
    expect(view.action.title).toBe('Нужно ваше действие');
    expect(normalize(view.action.text)).toContain('269 786 ₽');
    expect(normalize(view.payment.note)).toContain('269 786 ₽');
  });

  it('ведёт на отдельный демо-счёт для 10 позиций', () => {
    expect(view.invoice.url).toBe(INVOICE_FULL_URL);
    expect(view.invoice.filename).toBe('invoice-DEMO-853933.pdf');
    expect(view.invoice.isFinal).toBe(true);
  });
});

describe('Сценарии после оплаты', () => {
  it('«Оплачен» переводит обработку в сборку, оплата — «Оплачен», действие не требуется', () => {
    const view = getScenario('paid');
    expect(view.stage).toBe('assembling');
    expect(view.stageTitle).toBe('Собираем заказ');
    expect(view.payment.state).toBe('paid');
    expect(view.payment.label).toBe('Оплачен');
    expect(view.payment.tone).toBe('success');
    expect(view.action.required).toBe(false);
    expect(view.totalKopecks).toBe(DEMO_TOTAL_KOPECKS);
  });

  it('«Отгружен» и «Завершён» остаются оплаченными и не требуют действий', () => {
    const shipped = getScenario('shipped');
    expect(shipped.stageTitle).toBe('Отгружен');
    expect(shipped.payment.label).toBe('Оплачен');
    expect(shipped.action.required).toBe(false);

    const completed = getScenario('completed');
    expect(completed.stageTitle).toBe('Завершён');
    expect(completed.stageTone).toBe('success');
    expect(completed.payment.label).toBe('Оплачен');
    expect(completed.action.required).toBe(false);
  });

  it('этапы обработки идут в заданном порядке и не смешиваются с оплатой', () => {
    const stageIndex = (id: (typeof SCENARIO_IDS)[number]) =>
      PROCESSING_STAGES.findIndex((stage) => stage.id === getScenario(id).stage);

    expect(SCENARIO_IDS).toEqual(['matching', 'offer_ready', 'paid', 'shipped', 'completed']);
    expect(stageIndex('matching')).toBe(1);
    expect(stageIndex('offer_ready')).toBe(2);
    expect(stageIndex('paid')).toBe(3);
    expect(stageIndex('shipped')).toBe(4);
    expect(stageIndex('completed')).toBe(5);

    // В названиях этапов обработки нет статусов оплаты.
    const stageLabels = PROCESSING_STAGES.map((stage) => stage.label.toLowerCase());
    expect(stageLabels.some((label) => label.includes('оплач'))).toBe(false);
  });
});

describe('Разбор сценария из URL', () => {
  it('понимает только известные значения, иначе включает сценарий по умолчанию', () => {
    expect(DEFAULT_SCENARIO_ID).toBe('matching');
    expect(parseScenarioId('matching')).toBe('matching');
    expect(parseScenarioId('offer_ready')).toBe('offer_ready');
    expect(parseScenarioId('paid')).toBe('paid');
    expect(parseScenarioId('shipped')).toBe('shipped');
    expect(parseScenarioId('completed')).toBe('completed');
    expect(parseScenarioId('unknown')).toBe('matching');
    expect(parseScenarioId('')).toBe('matching');
    expect(parseScenarioId(null)).toBe('matching');
    expect(parseScenarioId(undefined)).toBe('matching');
  });

  it('формирует query-строку, сохраняя прочие параметры', () => {
    expect(scenarioSearch('offer_ready')).toBe('?scenario=offer_ready');
    expect(scenarioSearch('matching')).toBe('');
    expect(scenarioSearch('matching', '?scenario=paid&utm=mail')).toBe('?utm=mail');
    expect(scenarioSearch('shipped', '?utm=mail')).toBe('?utm=mail&scenario=shipped');
    expect(scenarioSearch('completed', '?scenario=paid')).toBe('?scenario=completed');
  });
});

describe('PDF-счета для скачивания', () => {
  const publicDir = resolve(process.cwd(), 'public');

  it('исходный учебный счёт совпадает с файлом из материалов задания', () => {
    const source = readFileSync(resolve(process.cwd(), 'materials/invoice-demo.pdf'));
    const publicCopy = readFileSync(resolve(publicDir, 'materials/invoice-demo.pdf'));
    expect(publicCopy.equals(source)).toBe(true);
    expect(publicCopy.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });

  it('демо-счёт для 10 позиций существует и является PDF', () => {
    const filePath = resolve(publicDir, 'materials/invoice-demo-10.pdf');
    const bytes = readFileSync(filePath);
    expect(bytes.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(statSync(filePath).size).toBeGreaterThan(10_000);
  });
});
