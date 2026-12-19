import { PROCESSING_STAGES, type ScenarioView } from '../lib/scenarios';
import { AlertCircleIcon, ArrowRightIcon, CheckCircleIcon, CheckIcon, ClockIcon } from './Icons';
import { ProcessingStepper } from './ProcessingStepper';

interface StatusCardProps {
  view: ScenarioView;
}

function StageIcon({ tone }: { tone: ScenarioView['stageTone'] }) {
  if (tone === 'attention') return <AlertCircleIcon size={24} />;
  if (tone === 'success') return <CheckCircleIcon size={24} />;
  return <ClockIcon size={24} />;
}

export function StatusCard({ view }: StatusCardProps) {
  const currentIndex = PROCESSING_STAGES.findIndex((item) => item.id === view.stage);
  const paymentPaid = view.payment.state === 'paid';

  return (
    <section className="card status-card" aria-labelledby="status-heading">
      <div className="status-top">
        <div className="status-main">
          <div className="section-kicker">
            Обработка заявки · этап {currentIndex + 1} из {PROCESSING_STAGES.length}
          </div>
          <div className="status-title-row">
            <span className={`status-icon tone-${view.stageTone}`}>
              <StageIcon tone={view.stageTone} />
            </span>
            <h2 id="status-heading">{view.stageTitle}</h2>
          </div>
          <p className="status-summary">{view.stageSummary}</p>
          <div className="status-next">
            <ArrowRightIcon size={17} />
            <p>
              <span className="status-next-label">Что дальше: </span>
              {view.stageNext}
            </p>
          </div>
        </div>

        <div className={`payment-mini payment-mini--${view.payment.tone}`}>
          <div className="payment-mini-head">
            <span className="section-kicker">Оплата</span>
            <span className={`badge badge--${view.payment.tone}`}>
              {paymentPaid ? <CheckIcon size={13} /> : <ClockIcon size={13} />}
              {view.payment.label}
            </span>
          </div>
          <p className="payment-mini-note">{view.payment.shortNote}</p>
        </div>
      </div>

      <ProcessingStepper stage={view.stage} />
    </section>
  );
}
