import { formatEta, formatKopecks, formatQuantity } from '../lib/money';
import type { ScenarioView } from '../lib/scenarios';
import type { OrderItem } from '../lib/types';
import {
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CornerDownRightIcon,
  InfoIcon,
} from './Icons';

interface ItemsCardProps {
  view: ScenarioView;
}

function PendingCell() {
  return (
    <span className="pending-cell">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Уточняется после подбора</span>
    </span>
  );
}

function ItemRow({ item }: { item: OrderItem }) {
  const isPending = item.status === 'pending';
  const unitPriceKopecks = item.unitPriceKopecks;
  const lineTotalKopecks = item.lineTotalKopecks;

  return (
    <tr className={`item-row${isPending ? ' item-row--pending' : ''}`}>
      <td className="cell-pos">
        <div className="pos-head">
          <span className="pos-num" aria-hidden="true">
            {String(item.id).padStart(2, '0')}
          </span>
          <div className="pos-names">
            <div className="pos-client">
              <span className="pos-label">Позиция покупателя</span>
              <span className="pos-client-name">
                <span className="sr-only">Позиция {item.id}. </span>
                {item.clientName}
              </span>
            </div>

            {isPending ? (
              <div className="offer offer--pending">
                <ClockIcon size={18} className="offer-icon" />
                <div className="offer-body">
                  <div className="offer-meta">
                    <span className="offer-label">Предложение поставщика</span>
                  </div>
                  <span className="offer-pending-title">Подбираем товар</span>
                  <span className="offer-pending-text">
                    Цена и срок отгрузки появятся после подбора. Позиция не входит в итог.
                  </span>
                </div>
              </div>
            ) : (
              <div className="offer">
                <div className="offer-body">
                  <div className="offer-meta">
                    <CornerDownRightIcon size={14} className="offer-arrow" />
                    <span className="offer-label">Предложение поставщика</span>
                    {item.supplierSku && <span className="sku">Арт. {item.supplierSku}</span>}
                  </div>
                  <span className="offer-name">{item.supplierName}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </td>

      <td className="cell-qty" data-label="Количество">
        {formatQuantity(item.quantity, item.unit)}
      </td>

      <td className="cell-price" data-label="Цена за ед.">
        {unitPriceKopecks === null ? (
          <PendingCell />
        ) : (
          <span className="price-value">
            {formatKopecks(unitPriceKopecks)}
            <span className="per-unit"> / {item.unit}</span>
          </span>
        )}
      </td>

      <td className="cell-sum" data-label="Сумма">
        {lineTotalKopecks === null ? <PendingCell /> : <strong>{formatKopecks(lineTotalKopecks)}</strong>}
      </td>

      <td className="cell-eta" data-label="Срок отгрузки">
        {item.shippingEta === null ? (
          <PendingCell />
        ) : (
          <span className="eta">
            <ClockIcon size={15} />
            <span>{formatEta(item.shippingEta)}</span>
          </span>
        )}
      </td>
    </tr>
  );
}

export function ItemsCard({ view }: ItemsCardProps) {
  return (
    <section className="card items-card" aria-labelledby="items-heading">
      <div className="items-head">
        <div>
          <div className="section-kicker">Состав заявки</div>
          <h2 id="items-heading">Товарные позиции</h2>
        </div>
        <div className="items-counts">
          <span className="count-chip count-chip--ok">
            <CheckIcon size={14} />
            Подобрано {view.matchedCount} из {view.totalCount}
          </span>
          {view.pendingCount > 0 && (
            <span className="count-chip count-chip--wait">
              <ClockIcon size={14} />
              Ожидает подбора: {view.pendingCount}
            </span>
          )}
        </div>
      </div>

      <table className="items-table">
        <caption className="sr-only">
          Товарные позиции заявки № {view.orderNumber}: исходные позиции покупателя, предложения
          поставщиков, количество, цена, сумма и срок отгрузки
        </caption>
        <thead>
          <tr>
            <th scope="col" className="col-pos">
              Позиция заявки и предложение
            </th>
            <th scope="col" className="col-qty">
              Кол-во
            </th>
            <th scope="col" className="col-price">
              Цена за ед.
            </th>
            <th scope="col" className="col-sum">
              Сумма
            </th>
            <th scope="col" className="col-eta">
              Срок отгрузки
            </th>
          </tr>
        </thead>
        <tbody>
          {view.items.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </tbody>
      </table>

      <div
        className={`total-panel total-panel--${view.totalIsFinal ? 'final' : 'pending'}`}
        role="group"
        aria-label="Итог по заявке"
      >
        <div className="total-copy">
          <span className="total-kicker">
            {view.totalLabel} · {view.matchedCount} из {view.totalCount}
          </span>
          <p className="total-note">{view.totalNote}</p>
        </div>
        <div className="total-amount-wrap">
          <div className="total-amount">{formatKopecks(view.totalKopecks)}</div>
          <div className={`total-status total-status--${view.totalIsFinal ? 'final' : 'pending'}`}>
            {view.totalIsFinal ? (
              <>
                <CheckCircleIcon size={14} />
                Окончательный итог
              </>
            ) : (
              <>
                <InfoIcon size={14} />
                Предварительный итог
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
