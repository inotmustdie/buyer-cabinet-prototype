import { formatKopecks } from './money';
import { baseOrder, summarizeItems } from './order';
import type { OrderItem, Payer } from './types';

export type ScenarioId = 'matching' | 'offer_ready' | 'paid' | 'shipped' | 'completed';

export const DEFAULT_SCENARIO_ID: ScenarioId = 'matching';
export const SCENARIO_IDS: readonly ScenarioId[] = [
  'matching',
  'offer_ready',
  'paid',
  'shipped',
  'completed',
];

export type ProcessingStage =
  | 'received'
  | 'matching'
  | 'offer_ready'
  | 'assembling'
  | 'shipped'
  | 'completed';

/**
 * Этапы обработки заявки глазами покупателя.
 * Оплата в эту цепочку не входит — это отдельное состояние (см. ScenarioPayment).
 */
export const PROCESSING_STAGES: ReadonlyArray<{ id: ProcessingStage; label: string }> = [
  { id: 'received', label: 'Заявка получена' },
  { id: 'matching', label: 'Подбираем товары' },
  { id: 'offer_ready', label: 'Предложение готово' },
  { id: 'assembling', label: 'Собираем заказ' },
  { id: 'shipped', label: 'Отгружен' },
  { id: 'completed', label: 'Завершён' },
];

export type Tone = 'neutral' | 'progress' | 'attention' | 'success';

export const INVOICE_BASE_URL = './materials/invoice-demo.pdf';
export const INVOICE_FULL_URL = './materials/invoice-demo-10.pdf';

/**
 * Демонстрационное предложение для 10-й позиции.
 * В исходных данных у неё нет цены и поставщика (status: "pending"), поэтому
 * она используется ТОЛЬКО в сценариях после подбора и явно помечена в интерфейсе.
 * 4 шт. × 34 500 ₽ = 138 000 ₽; 131 786 ₽ + 138 000 ₽ = 269 786 ₽.
 */
export const DEMO_PENDING_OFFER = {
  supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 3_450_000,
  shippingEta: '5-7 рабочих дней после оплаты',
} as const;

export const DEMO_TOTAL_KOPECKS = 26_978_600;

export interface ScenarioAction {
  required: boolean;
  title: string;
  text: string;
  ctaLabel: string | null;
}

export interface ScenarioPayment {
  state: 'unpaid' | 'awaiting_payment' | 'paid';
  label: string;
  tone: Tone;
  shortNote: string;
  note: string;
}

export interface ScenarioInvoice {
  number: string;
  url: string;
  filename: string;
  /** Окончательный ли счёт: false — предварительный (учтены 9 из 10 позиций). */
  isFinal: boolean;
}

export interface ScenarioView {
  id: ScenarioId;
  optionLabel: string;
  stage: ProcessingStage;
  stageTitle: string;
  stageTone: Tone;
  stageSummary: string;
  stageNext: string;
  action: ScenarioAction;
  payment: ScenarioPayment;
  items: OrderItem[];
  totalCount: number;
  matchedCount: number;
  pendingCount: number;
  totalKopecks: number;
  totalLabel: string;
  totalNote: string;
  totalIsFinal: boolean;
  invoice: ScenarioInvoice;
  /** true, если в сценарии пришлось добавить демо-предложение для 10-й позиции. */
  demoAssumptionApplied: boolean;
  payer: Payer;
  orderNumber: string;
}

interface TextContext {
  amount: string;
  invoiceNumber: string;
}

type TextTemplate = (ctx: TextContext) => string;

interface ScenarioDefinition {
  optionLabel: string;
  stage: ProcessingStage;
  stageTone: Tone;
  stageSummary: string;
  stageNext: string;
  fillPending: boolean;
  totalLabel: string;
  totalNote: string;
  totalIsFinal: boolean;
  invoiceUrl: string;
  invoiceFilename: string;
  invoiceIsFinal: boolean;
  action: {
    required: boolean;
    title: string;
    text: TextTemplate;
    ctaLabel: string | null;
  };
  payment: {
    state: ScenarioPayment['state'];
    label: string;
    tone: Tone;
    shortNote: string;
    note: TextTemplate;
  };
}

const SCENARIO_DEFINITIONS: Record<ScenarioId, ScenarioDefinition> = {
  matching: {
    optionLabel: 'Подбираем товары — 9 из 10',
    stage: 'matching',
    stageTone: 'progress',
    stageSummary:
      'Заявка в обработке: 9 из 10 позиций уже подобраны у поставщиков, одна позиция ещё ожидает подбора.',
    stageNext:
      'Менеджер подберёт оставшуюся позицию, после чего предложение и счёт станут окончательными. Мы покажем это на этой странице.',
    fillPending: false,
    totalLabel: 'Итог по оценённым позициям',
    totalNote:
      'Позиция № 10 (Тройник DN160/110 45°) ещё подбирается и не оценена — её стоимость не включена в итог. Сумма может измениться после подбора.',
    totalIsFinal: false,
    invoiceUrl: INVOICE_BASE_URL,
    invoiceFilename: 'invoice-demo.pdf',
    invoiceIsFinal: false,
    action: {
      required: false,
      title: 'От вас ничего не требуется',
      text: () =>
        'Мы подбираем оставшуюся позицию. Когда предложение будет готово, здесь появится окончательная сумма и кнопка для оплаты. Предварительный счёт уже можно скачать.',
      ctaLabel: null,
    },
    payment: {
      state: 'unpaid',
      label: 'Не оплачен',
      tone: 'neutral',
      shortNote: 'Счёт предварительный — оплата пока не требуется.',
      note: ({ amount }) =>
        `Счёт предварительный: в него включены 9 подобранных позиций на ${amount}. После подбора 10-й позиции сумма может измениться — оплата пока не требуется.`,
    },
  },

  offer_ready: {
    optionLabel: 'Предложение готово — ждём оплату',
    stage: 'offer_ready',
    stageTone: 'attention',
    stageSummary:
      'Все 10 позиций подобраны у поставщиков, предложение и счёт сформированы. Итог окончательный.',
    stageNext:
      'Оплатите счёт — после поступления оплаты заказ перейдёт в сборку.',
    fillPending: true,
    totalLabel: 'Итог по заказу',
    totalNote:
      'Все 10 позиций подобраны и оценены. Итог окончательный — оплатите счёт, чтобы мы начали сборку заказа.',
    totalIsFinal: true,
    invoiceUrl: INVOICE_FULL_URL,
    invoiceFilename: 'invoice-DEMO-853933.pdf',
    invoiceIsFinal: true,
    action: {
      required: true,
      title: 'Нужно ваше действие',
      text: ({ amount, invoiceNumber }) =>
        `Оплатите счёт ${invoiceNumber} на сумму ${amount}, чтобы мы начали собирать заказ. В прототипе онлайн-оплата не подключена: скачайте счёт для оплаты, а следующий этап можно посмотреть в демо-режиме.`,
      ctaLabel: 'Скачать счёт для оплаты',
    },
    payment: {
      state: 'awaiting_payment',
      label: 'Ожидает оплаты',
      tone: 'attention',
      shortNote: 'Счёт окончательный — оплатите его, чтобы начать сборку.',
      note: ({ amount }) =>
        `Счёт окончательный: все 10 позиций на ${amount}. Ожидает оплаты — после поступления платежа заказ перейдёт в сборку. В прототипе онлайн-оплата не подключена.`,
    },
  },

  paid: {
    optionLabel: 'Оплачен — собираем заказ',
    stage: 'assembling',
    stageTone: 'progress',
    stageSummary: 'Оплата получена — собираем и готовим заказ к отгрузке.',
    stageNext:
      'Когда заказ передадут в доставку, статус изменится на «Отгружен».',
    fillPending: true,
    totalLabel: 'Итог по заказу',
    totalNote:
      'Все 10 позиций подобраны и оценены. Итог окончательный, оплата получена.',
    totalIsFinal: true,
    invoiceUrl: INVOICE_FULL_URL,
    invoiceFilename: 'invoice-DEMO-853933.pdf',
    invoiceIsFinal: true,
    action: {
      required: false,
      title: 'От вас ничего не требуется',
      text: () =>
        'Мы собираем и отгружаем позиции у поставщиков. Сроки отгрузки по каждой позиции указаны в списке — 2–3 или 5–7 рабочих дней после оплаты.',
      ctaLabel: null,
    },
    payment: {
      state: 'paid',
      label: 'Оплачен',
      tone: 'success',
      shortNote: 'Оплата получена — заказ собирается.',
      note: ({ amount, invoiceNumber }) =>
        `Оплата по счёту ${invoiceNumber} на ${amount} получена.`,
    },
  },

  shipped: {
    optionLabel: 'Отгружен',
    stage: 'shipped',
    stageTone: 'progress',
    stageSummary: 'Заказ укомплектован и передан в доставку.',
    stageNext:
      'После получения заказа заявка перейдёт в статус «Завершён».',
    fillPending: true,
    totalLabel: 'Итог по заказу',
    totalNote:
      'Все 10 позиций подобраны и оценены. Итог окончательный, оплата получена.',
    totalIsFinal: true,
    invoiceUrl: INVOICE_FULL_URL,
    invoiceFilename: 'invoice-DEMO-853933.pdf',
    invoiceIsFinal: true,
    action: {
      required: false,
      title: 'От вас ничего не требуется',
      text: () =>
        'Заказ передан в доставку. После получения заказа заявка перейдёт в статус «Завершён».',
      ctaLabel: null,
    },
    payment: {
      state: 'paid',
      label: 'Оплачен',
      tone: 'success',
      shortNote: 'Оплата получена.',
      note: ({ amount, invoiceNumber }) =>
        `Оплата по счёту ${invoiceNumber} на ${amount} получена.`,
    },
  },

  completed: {
    optionLabel: 'Завершён',
    stage: 'completed',
    stageTone: 'success',
    stageSummary: 'Заказ доставлен, заявка завершена.',
    stageNext:
      'Все этапы пройдены. Состав заказа и счёт остаются доступными на этой странице.',
    fillPending: true,
    totalLabel: 'Итог по заказу',
    totalNote:
      'Все 10 позиций подобраны и оценены. Итог окончательный, оплата получена.',
    totalIsFinal: true,
    invoiceUrl: INVOICE_FULL_URL,
    invoiceFilename: 'invoice-DEMO-853933.pdf',
    invoiceIsFinal: true,
    action: {
      required: false,
      title: 'От вас ничего не требуется',
      text: () =>
        'Заявка закрыта. Счёт и состав заказа остаются доступными на этой странице.',
      ctaLabel: null,
    },
    payment: {
      state: 'paid',
      label: 'Оплачен',
      tone: 'success',
      shortNote: 'Оплата получена.',
      note: ({ amount, invoiceNumber }) =>
        `Оплата по счёту ${invoiceNumber} на ${amount} получена.`,
    },
  },
};

export const SCENARIO_OPTIONS: ReadonlyArray<{ id: ScenarioId; label: string }> = SCENARIO_IDS.map(
  (id) => ({ id, label: SCENARIO_DEFINITIONS[id].optionLabel }),
);

function buildItems(fillPending: boolean): OrderItem[] {
  return baseOrder.items.map((item) => {
    if (!fillPending || item.status !== 'pending') {
      return { ...item };
    }

    return {
      ...item,
      supplierName: DEMO_PENDING_OFFER.supplierName,
      supplierSku: DEMO_PENDING_OFFER.supplierSku,
      unitPriceKopecks: DEMO_PENDING_OFFER.unitPriceKopecks,
      lineTotalKopecks: item.quantity * DEMO_PENDING_OFFER.unitPriceKopecks,
      shippingEta: DEMO_PENDING_OFFER.shippingEta,
      status: 'matched',
    };
  });
}

export function getScenario(id: ScenarioId): ScenarioView {
  const definition = SCENARIO_DEFINITIONS[id];
  const items = buildItems(definition.fillPending);
  const summary = summarizeItems(items);
  const stageMeta = PROCESSING_STAGES.find((stage) => stage.id === definition.stage);
  if (!stageMeta) {
    throw new Error(`Неизвестный этап обработки: ${definition.stage}`);
  }

  const ctx: TextContext = {
    amount: formatKopecks(summary.totalKopecks),
    invoiceNumber: baseOrder.invoice.number,
  };

  return {
    id,
    optionLabel: definition.optionLabel,
    stage: definition.stage,
    stageTitle: stageMeta.label,
    stageTone: definition.stageTone,
    stageSummary: definition.stageSummary,
    stageNext: definition.stageNext,
    action: {
      required: definition.action.required,
      title: definition.action.title,
      text: definition.action.text(ctx),
      ctaLabel: definition.action.ctaLabel,
    },
    payment: {
      state: definition.payment.state,
      label: definition.payment.label,
      tone: definition.payment.tone,
      shortNote: definition.payment.shortNote,
      note: definition.payment.note(ctx),
    },
    items,
    totalCount: summary.totalCount,
    matchedCount: summary.matchedCount,
    pendingCount: summary.pendingCount,
    totalKopecks: summary.totalKopecks,
    totalLabel: definition.totalLabel,
    totalNote: definition.totalNote,
    totalIsFinal: definition.totalIsFinal,
    invoice: {
      number: baseOrder.invoice.number,
      url: definition.invoiceUrl,
      filename: definition.invoiceFilename,
      isFinal: definition.invoiceIsFinal,
    },
    demoAssumptionApplied: definition.fillPending,
    payer: baseOrder.payer,
    orderNumber: baseOrder.number,
  };
}

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && (SCENARIO_IDS as readonly string[]).includes(value);
}

export function parseScenarioId(value: string | null | undefined): ScenarioId {
  return isScenarioId(value) ? value : DEFAULT_SCENARIO_ID;
}

/**
 * Возвращает query-строку для сценария, сохраняя остальные параметры.
 * Сценарий по умолчанию не пишем в URL, чтобы ссылка оставалась короткой.
 */
export function scenarioSearch(id: ScenarioId, currentSearch = ''): string {
  const params = new URLSearchParams(currentSearch);
  if (id === DEFAULT_SCENARIO_ID) {
    params.delete('scenario');
  } else {
    params.set('scenario', id);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}
