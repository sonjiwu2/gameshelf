import type { ReactNode } from "react";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <section className="empty-state panel"><h2>{title}</h2>{children}</section>;
}

export function LoadError({ retryHref }: { retryHref: string }) {
  return <section className="empty-state panel" role="alert"><h2>Не удалось загрузить данные</h2><p>Сервер временно недоступен. Попробуйте ещё раз.</p><a className="button button-secondary" href={retryHref}>Повторить</a></section>;
}
