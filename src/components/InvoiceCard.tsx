import { formatKopecks } from '../lib/money';
import type { ScenarioView } from '../lib/scenarios';
import {
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  InfoIcon,
} from './Icons';

interface InvoiceCardProps {
  view: ScenarioView;
}

export function InvoiceCard({ view }: InvoiceCardProps) {
  const paid = view.payment.state === 'paid';

  return (
    <section className="card invoice-card" aria-labelledby="invoice-heading">
      <div className="card-head">
        <div>
          <div className="section-kicker">Документы</div>
          <h2 id="invoice-heading">Счёт и оплата</h2>
        </div>
        <span className={`badge badge--${view.payment.tone}`}>
          {paid ? <CheckIcon size={13} /> : <ClockIcon size={13} />}
          {view.payment.label}
        </span>
      </div>

      <dl className="invoice-facts">
        <div className="invoice-fact">
          <dt>Счёт №</dt>
          <dd>{view.invoice.number}</dd>
        </div>
        <div className="invoice-fact invoice-fact--amount">
          <dt>Сумма счёта</dt>
          <dd>{formatKopecks(view.totalKopecks)}</dd>
        </div>
      </dl>

      <p className="invoice-note">{view.payment.note}</p>

      <a
        className="btn btn-primary btn-block"
        href={view.invoice.url}
        download={view.invoice.filename}
        type="application/pdf"
        data-testid="invoice-download"
      >
        <DownloadIcon size={18} />
        Скачать счёт PDF
      </a>
      <a
        className="text-link"
        href={view.invoice.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Открыть PDF в новой вкладке
        <ExternalLinkIcon size={14} />
      </a>

      <p className="training-note">
        <InfoIcon size={15} />
        <span>
          {view.invoice.isFinal
            ? 'Учебный счёт, сформированный для демо-сценария.'
            : 'Учебный счёт из материалов задания.'}{' '}
          Не для реальных платежей.
        </span>
      </p>
    </section>
  );
}
