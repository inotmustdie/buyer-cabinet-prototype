import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

const normalize = (value: string | null | undefined) => (value ?? '').replace(/\s/g, ' ');

function getItemRows() {
  const table = screen.getByRole('table');
  const rows = within(table).getAllByRole('row');
  // Первая строка — заголовок таблицы, дальше 10 позиций.
  expect(rows).toHaveLength(11);
  return rows.slice(1);
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('Страница заявки — состояние по умолчанию (учебные данные)', () => {
  it('показывает номер заявки, реквизиты покупателя и текущий статус', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Заявка № 853933' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Покупатель: ООО Учебный покупатель/)).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Подбираем товары' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/9 из 10 позиций уже подобраны/)).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 2, name: 'От вас ничего не требуется' }),
    ).toBeInTheDocument();

    // Реквизиты
    expect(screen.getByText('ООО Учебный покупатель')).toBeInTheDocument();
    expect(screen.getByText('0000000000')).toBeInTheDocument();
    expect(screen.getByText('000000000')).toBeInTheDocument();
    expect(screen.getByText('Учебный адрес, дом 0')).toBeInTheDocument();
    const emailLink = screen.getByRole('link', { name: 'buyer@example.com' });
    expect(emailLink).toHaveAttribute('href', 'mailto:buyer@example.com');
    expect(screen.getByText(/Вымышленные учебные реквизиты/)).toBeInTheDocument();
  });

  it('показывает все 6 этапов обработки и отмечает текущий шаг', () => {
    render(<App />);

    const stepper = screen.getByRole('navigation', { name: 'Этапы обработки заявки' });
    const items = within(stepper).getAllByRole('listitem');
    expect(items).toHaveLength(6);
    expect(items.map((item) => normalize(item.textContent))).toEqual([
      'Пройдено: Заявка получена',
      'Текущий этап: Подбираем товары',
      'Впереди: Предложение готово',
      'Впереди: Собираем заказ',
      'Впереди: Отгружен',
      'Впереди: Завершён',
    ]);
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).not.toHaveAttribute('aria-current');
  });

  it('отделяет оплату от обработки заявки', () => {
    render(<App />);

    // Бейдж оплаты есть и в блоке статуса, и в карточке счёта.
    expect(screen.getAllByText('Не оплачен')).toHaveLength(2);
    expect(screen.getByText('Счёт предварительный — оплата пока не требуется.')).toBeInTheDocument();
    expect(
      screen.getByText(/Счёт предварительный: в него включены 9 подобранных позиций/),
    ).toBeInTheDocument();
    expect(screen.getByText(/этап 2 из 6/)).toBeInTheDocument();
  });

  it('показывает 10 позиций: исходное название, предложение поставщика, количество, цену, сумму и срок', () => {
    render(<App />);
    const rows = getItemRows();

    const first = normalize(rows[0].textContent);
    expect(first).toContain('Позиция покупателя');
    expect(first).toContain('Труба НПВХ для наружной канализации SN4 Ду110, 3 м');
    expect(first).toContain('Предложение поставщика');
    expect(first).toContain('Арт. DEMO-001');
    expect(first).toContain('Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм');
    expect(first).toContain('8 шт.');
    expect(first).toContain('2 038 ₽ / шт.');
    expect(first).toContain('16 304 ₽');
    expect(first).toContain('2–3 рабочих дня после оплаты');

    const ninth = normalize(rows[8].textContent);
    expect(ninth).toContain('Клапан обратный DN110');
    expect(ninth).toContain('Арт. DEMO-009');
    expect(ninth).toContain('Клапан обратный канализационный DN110');
    expect(ninth).toContain('2 шт.');
    expect(ninth).toContain('8 621 ₽ / шт.');
    expect(ninth).toContain('17 242 ₽');
    expect(ninth).toContain('5–7 рабочих дней после оплаты');
  });

  it('показывает ожидающую подбора позицию без цены и не включает её в итог', () => {
    render(<App />);
    const rows = getItemRows();
    const pendingRow = rows[9];

    expect(pendingRow).toHaveClass('item-row--pending');
    const text = normalize(pendingRow.textContent);
    expect(text).toContain('Тройник DN160/110 45°');
    expect(text).toContain('4 шт.');
    expect(text).toContain('Подбираем товар');
    expect(text).toContain('Цена и срок отгрузки появятся после подбора. Позиция не входит в итог.');
    expect(text).not.toContain('0 ₽');
    expect(within(pendingRow).getAllByText('Уточняется после подбора')).toHaveLength(3);

    expect(screen.getByText('Подобрано 9 из 10')).toBeInTheDocument();
    expect(screen.getByText('Ожидает подбора: 1')).toBeInTheDocument();
  });

  it('показывает предварительный итог 131 786 ₽ и объясняет, почему он может измениться', () => {
    render(<App />);

    const total = screen.getByRole('group', { name: 'Итог по заявке' });
    const text = normalize(total.textContent);
    expect(text).toContain('Итог по оценённым позициям · 9 из 10');
    expect(text).toContain('131 786 ₽');
    expect(text).toContain('Предварительный итог');
    expect(text).toContain('Позиция № 10 (Тройник DN160/110 45°) ещё подбирается и не оценена');
    expect(text).toContain('не включена в итог');
    expect(text).toContain('Сумма может измениться после подбора');
    expect(text).not.toContain('269 786');
  });

  it('даёт рабочую ссылку на скачивание исходного PDF-счёта', () => {
    render(<App />);

    const downloadLinks = screen.getAllByRole('link', { name: 'Скачать счёт PDF' });
    expect(downloadLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of downloadLinks) {
      expect(link).toHaveAttribute('href', './materials/invoice-demo.pdf');
      expect(link).toHaveAttribute('download', 'invoice-demo.pdf');
      expect(link).toHaveAttribute('type', 'application/pdf');
    }

    const openLink = screen.getByRole('link', { name: /Открыть PDF в новой вкладке/ });
    expect(openLink).toHaveAttribute('href', './materials/invoice-demo.pdf');
    expect(openLink).toHaveAttribute('target', '_blank');
    expect(openLink.getAttribute('rel')).toContain('noopener');

    expect(screen.getByText('DEMO-853933')).toBeInTheDocument();
    expect(screen.getByText(/Учебный счёт из материалов задания/)).toBeInTheDocument();
  });

  it('открывает сценарий из URL-параметра ?scenario и игнорирует неизвестные значения', () => {
    window.history.replaceState(null, '', '/?scenario=shipped');
    const { unmount } = render(<App />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Отгружен' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Состояние заявки')).toHaveValue('shipped');
    unmount();

    window.history.replaceState(null, '', '/?scenario=does-not-exist');
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Подбираем товары' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Состояние заявки')).toHaveValue('matching');
  });
});

describe('Демо-режим: переключение состояний заявки', () => {
  it('«Предложение готово»: 10 позиций, итог 269 786 ₽, требуется оплата, счёт — демо', async () => {
    const user = userEvent.setup();
    render(<App />);
    const select = screen.getByLabelText('Состояние заявки');
    expect(select).toHaveValue('matching');

    await user.selectOptions(select, 'offer_ready');

    expect(window.location.search).toBe('?scenario=offer_ready');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Предложение готово' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Нужно ваше действие' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Все 10 позиций подобраны у поставщиков/)).toBeInTheDocument();
    expect(screen.queryByText('Подбираем товар')).not.toBeInTheDocument();
    expect(screen.getByText('Подобрано 10 из 10')).toBeInTheDocument();
    expect(screen.queryByText(/Ожидает подбора: 1/)).not.toBeInTheDocument();

    const rows = getItemRows();
    const tenth = normalize(rows[9].textContent);
    expect(tenth).toContain('Тройник DN160/110 45°');
    expect(tenth).toContain('Тройник ПВХ для наружной канализации DN160/110, 45°');
    expect(tenth).toContain('Арт. DEMO-010');
    expect(tenth).toContain('4 шт.');
    expect(tenth).toContain('34 500 ₽ / шт.');
    expect(tenth).toContain('138 000 ₽');
    expect(tenth).toContain('5–7 рабочих дней после оплаты');
    expect(rows[9]).not.toHaveClass('item-row--pending');

    const totalText = normalize(
      screen.getByRole('group', { name: 'Итог по заявке' }).textContent,
    );
    expect(totalText).toContain('Итог по заказу · 10 из 10');
    expect(totalText).toContain('269 786 ₽');
    expect(totalText).toContain('Окончательный итог');
    expect(totalText).not.toContain('может измениться');

    expect(screen.getAllByText('Ожидает оплаты').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('link', { name: 'Скачать счёт для оплаты' })).toHaveAttribute(
      'href',
      './materials/invoice-demo-10.pdf',
    );
    for (const link of screen.getAllByRole('link', { name: 'Скачать счёт PDF' })) {
      expect(link).toHaveAttribute('href', './materials/invoice-demo-10.pdf');
      expect(link).toHaveAttribute('download', 'invoice-DEMO-853933.pdf');
    }

    const footnote = screen.getByText(/заполнена демо-предложением/);
    expect(footnote).toBeInTheDocument();
    expect(normalize(footnote.textContent)).toContain('269 786 ₽');
    expect(normalize(footnote.textContent)).toContain('34 500 ₽ × 4 шт. В исходных данных');

    const stepper = screen.getByRole('navigation', { name: 'Этапы обработки заявки' });
    const current = stepper.querySelector('.step[aria-current="step"]');
    expect(current).toHaveTextContent('Предложение готово');
  });

  it('после оплаты этапы идут по цепочке, оплата отображается отдельно', async () => {
    const user = userEvent.setup();
    render(<App />);
    const select = screen.getByLabelText('Состояние заявки');

    await user.selectOptions(select, 'paid');
    expect(window.location.search).toBe('?scenario=paid');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Собираем заказ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'От вас ничего не требуется' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Оплачен').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('Ожидает оплаты')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Скачать счёт для оплаты' })).not.toBeInTheDocument();
    expect(normalize(screen.getByRole('group', { name: 'Итог по заявке' }).textContent)).toContain(
      '269 786 ₽',
    );

    await user.selectOptions(select, 'shipped');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Отгружен' }),
    ).toBeInTheDocument();
    expect(normalize(screen.getByRole('group', { name: 'Итог по заявке' }).textContent)).toContain(
      'Окончательный итог',
    );

    await user.selectOptions(select, 'completed');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Завершён' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Заявка закрыта/)).toBeInTheDocument();

    // Возврат к сценарию по умолчанию убирает параметр из URL.
    await user.selectOptions(select, 'matching');
    expect(window.location.search).toBe('');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Подбираем товары' }),
    ).toBeInTheDocument();
    expect(normalize(screen.getByRole('group', { name: 'Итог по заявке' }).textContent)).toContain(
      '131 786 ₽',
    );
  });

  it('реагирует на кнопки «назад/вперёд» браузера (popstate)', () => {
    render(<App />);
    act(() => {
      window.history.replaceState(null, '', '/?scenario=completed');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Завершён' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Состояние заявки')).toHaveValue('completed');
  });
});
