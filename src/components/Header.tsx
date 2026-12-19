export function Header() {
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <a className="brand" href="./" aria-label="Гектор — Кабинет покупателя (обновить страницу)">
          <span className="brand-mark" aria-hidden="true">
            Г
          </span>
          <span className="brand-name">Гектор</span>
          <span className="brand-sep" aria-hidden="true" />
          <span className="brand-sub">Кабинет покупателя</span>
        </a>
        <span className="header-pill">
          <span className="header-pill-dot" aria-hidden="true" />
          Учебные данные
        </span>
      </div>
    </header>
  );
}
