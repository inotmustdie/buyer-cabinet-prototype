import { formatKopecks } from '../lib/money';
import {
  DEMO_PENDING_OFFER,
  parseScenarioId,
  SCENARIO_OPTIONS,
  type ScenarioId,
  type ScenarioView,
} from '../lib/scenarios';
import { ChevronDownIcon, FlaskIcon, InfoIcon } from './Icons';

interface DemoSwitcherProps {
  value: ScenarioId;
  view: ScenarioView;
  onChange: (id: ScenarioId) => void;
}

export function DemoSwitcher({ value, view, onChange }: DemoSwitcherProps) {
  const pendingDemoItem = view.items.find((item) => item.id === 10);

  return (
    <section className="demo-bar" aria-labelledby="demo-bar-title">
      <div className="demo-bar-head">
        <span className="demo-badge" id="demo-bar-title">
          <FlaskIcon size={14} />
          Демо-режим прототипа
        </span>
        <span className="demo-note">
          Переключатель показывает, как меняется страница на разных этапах заявки.
        </span>
      </div>

      <div className="demo-controls">
        <label htmlFor="scenario-select">Состояние заявки</label>
        <div className="select-wrap">
          <select
            id="scenario-select"
            value={value}
            onChange={(event) => onChange(parseScenarioId(event.target.value))}
          >
            {SCENARIO_OPTIONS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDownIcon size={18} />
        </div>
      </div>

      {view.demoAssumptionApplied && pendingDemoItem && (
        <p className="demo-footnote">
          <InfoIcon size={15} />
          <span>
            Для этого состояния 10-я позиция «{pendingDemoItem.clientName}» заполнена
            демо-предложением: {formatKopecks(DEMO_PENDING_OFFER.unitPriceKopecks)} ×{' '}
            {pendingDemoItem.quantity}&nbsp;{pendingDemoItem.unit} В исходных данных её цена не
            указана, поэтому итог пересчитан: {formatKopecks(view.totalKopecks)}.
          </span>
        </p>
      )}
    </section>
  );
}
