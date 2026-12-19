import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionBanner } from './components/ActionBanner';
import { DemoSwitcher } from './components/DemoSwitcher';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { InvoiceCard } from './components/InvoiceCard';
import { ItemsCard } from './components/ItemsCard';
import { OrderHeader } from './components/OrderHeader';
import { PayerCard } from './components/PayerCard';
import { StatusCard } from './components/StatusCard';
import {
  DEFAULT_SCENARIO_ID,
  getScenario,
  parseScenarioId,
  scenarioSearch,
  type ScenarioId,
} from './lib/scenarios';

function readScenarioFromLocation(): ScenarioId {
  if (typeof window === 'undefined') return DEFAULT_SCENARIO_ID;
  return parseScenarioId(new URLSearchParams(window.location.search).get('scenario'));
}

export default function App() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>(readScenarioFromLocation);
  const view = useMemo(() => getScenario(scenarioId), [scenarioId]);

  useEffect(() => {
    const onPopState = () => setScenarioId(readScenarioFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleScenarioChange = useCallback((nextId: ScenarioId) => {
    setScenarioId(nextId);
    const search = scenarioSearch(nextId, window.location.search);
    const nextUrl = `${window.location.pathname}${search}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к содержанию
      </a>

      <Header />

      <main id="main" className="page">
        <div className="container">
          <DemoSwitcher value={scenarioId} view={view} onChange={handleScenarioChange} />
          <OrderHeader view={view} />
          <StatusCard view={view} />
          <ActionBanner view={view} />

          <ItemsCard view={view} />

          <div className="bottom-grid">
            <InvoiceCard view={view} />
            <PayerCard payer={view.payer} />
          </div>
        </div>
      </main>

      <Footer />

      <div className="sr-only" aria-live="polite">
        Выбрано состояние: {view.stageTitle}. Оплата: {view.payment.label}.
      </div>
    </>
  );
}
