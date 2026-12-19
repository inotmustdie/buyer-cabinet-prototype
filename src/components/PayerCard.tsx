import type { Payer } from '../lib/types';
import { BuildingIcon, InfoIcon } from './Icons';

interface PayerCardProps {
  payer: Payer;
}

export function PayerCard({ payer }: PayerCardProps) {
  return (
    <section className="card payer-card" aria-labelledby="payer-heading">
      <div className="card-head">
        <div>
          <div className="section-kicker">Реквизиты</div>
          <h2 id="payer-heading">Покупатель и плательщик</h2>
        </div>
      </div>

      <div className="payer-name">
        <BuildingIcon size={20} />
        <span>{payer.name}</span>
      </div>

      <dl className="payer-details">
        <div>
          <dt>ИНН</dt>
          <dd>{payer.inn}</dd>
        </div>
        <div>
          <dt>КПП</dt>
          <dd>{payer.kpp}</dd>
        </div>
        <div className="payer-detail--wide">
          <dt>Адрес</dt>
          <dd>{payer.address}</dd>
        </div>
        <div className="payer-detail--wide">
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${payer.email}`}>{payer.email}</a>
          </dd>
        </div>
      </dl>

      <p className="training-note">
        <InfoIcon size={15} />
        <span>{payer.note}</span>
      </p>
    </section>
  );
}
