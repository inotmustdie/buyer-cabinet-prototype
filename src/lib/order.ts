import rawOrder from '../data/order.json';
import type { Order, OrderItem } from './types';

/**
 * Исходные учебные данные из materials/order.json (файл не изменялся).
 * Приведение типа нужно только потому, что JSON импортируется с широкими типами.
 */
export const baseOrder = rawOrder as unknown as Order;

export interface ItemsSummary {
  totalCount: number;
  matchedCount: number;
  pendingCount: number;
  /** Сумма только по оценённым (matched) позициям, в копейках. */
  totalKopecks: number;
}

export function summarizeItems(items: readonly OrderItem[]): ItemsSummary {
  let matchedCount = 0;
  let pendingCount = 0;
  let totalKopecks = 0;

  for (const item of items) {
    if (item.status === 'matched') {
      matchedCount += 1;
      if (item.lineTotalKopecks !== null) {
        totalKopecks += item.lineTotalKopecks;
      }
    } else {
      pendingCount += 1;
    }
  }

  return {
    totalCount: items.length,
    matchedCount,
    pendingCount,
    totalKopecks,
  };
}
