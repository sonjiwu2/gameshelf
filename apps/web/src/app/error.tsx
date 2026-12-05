"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="public-main" id="main-content"><section className="empty-state panel" role="alert"><h1>Не удалось загрузить данные</h1><p>Попробуйте обновить страницу.</p><button className="button button-secondary" onClick={reset}>Повторить</button></section></main>;
}
