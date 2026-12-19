import type { ScenarioView } from '../lib/scenarios';
import { AlertCircleIcon, CheckCircleIcon, DownloadIcon } from './Icons';

interface ActionBannerProps {
  view: ScenarioView;
}

export function ActionBanner({ view }: ActionBannerProps) {
  const required = view.action.required;

  return (
    <section
      className={`action-banner ${required ? 'action-banner--required' : 'action-banner--calm'}`}
      aria-labelledby="action-title"
    >
      <span className="action-icon" aria-hidden="true">
        {required ? <AlertCircleIcon size={22} /> : <CheckCircleIcon size={22} />}
      </span>
      <div className="action-body">
        <h2 id="action-title">{view.action.title}</h2>
        <p>{view.action.text}</p>
      </div>
      {required && (
        <a
          className="btn btn-dark"
          href={view.invoice.url}
          download={view.invoice.filename}
          type="application/pdf"
        >
          <DownloadIcon size={18} />
          {view.action.ctaLabel ?? 'Скачать счёт'}
        </a>
      )}
    </section>
  );
}
