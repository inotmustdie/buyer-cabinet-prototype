import type { ScenarioView } from '../lib/scenarios';
import { DownloadIcon } from './Icons';

interface OrderHeaderProps {
  view: ScenarioView;
}

export function OrderHeader({ view }: OrderHeaderProps) {
  return (
    <div className="order-head">
      <div className="order-head-main">
        <p className="eyebrow">Кабинет покупателя · Заявка</p>
        <div className="order-title-row">
          <h1>Заявка № {view.orderNumber}</h1>
          <span className={`badge badge--${view.stageTone} badge--stage`}>
            <span className="badge-dot" aria-hidden="true" />
            {view.stageTitle}
          </span>
        </div>
        <p className="order-sub">
          Покупатель: {view.payer.name} · {view.totalCount} позиций · учебные данные
        </p>
      </div>

      <div className="order-head-actions">
        <a
          className="btn btn-primary"
          href={view.invoice.url}
          download={view.invoice.filename}
          type="application/pdf"
        >
          <DownloadIcon size={18} />
          Скачать счёт PDF
        </a>
      </div>
    </div>
  );
}
