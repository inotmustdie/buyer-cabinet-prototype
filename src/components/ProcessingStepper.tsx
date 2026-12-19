import { PROCESSING_STAGES, type ProcessingStage } from '../lib/scenarios';
import { CheckIcon } from './Icons';

interface ProcessingStepperProps {
  stage: ProcessingStage;
}

export function ProcessingStepper({ stage }: ProcessingStepperProps) {
  const currentIndex = PROCESSING_STAGES.findIndex((item) => item.id === stage);

  return (
    <nav className="stepper-wrap" aria-label="Этапы обработки заявки">
      <ol className="stepper">
        {PROCESSING_STAGES.map((item, index) => {
          const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'future';
          const isLast = index === PROCESSING_STAGES.length - 1;
          const isFinishedCurrent = state === 'current' && stage === 'completed';
          const markerContent =
            state === 'done' || isFinishedCurrent ? (
              <CheckIcon size={15} />
            ) : (
              <span className="step-dot" aria-hidden="true" />
            );

          return (
            <li
              key={item.id}
              className={`step step--${state}${isLast ? ' step--last' : ''}`}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span className="step-marker" aria-hidden="true">
                {markerContent}
              </span>
              <span className="step-label">
                <span className="sr-only">
                  {state === 'done'
                    ? 'Пройдено: '
                    : state === 'current'
                      ? 'Текущий этап: '
                      : 'Впереди: '}
                </span>
                {item.label}
              </span>
              {!isLast && <span className="step-line" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
