"use client";

import { usePathname } from "next/navigation";
import { ArrowIcon, GamepadIcon, PenIcon } from "./Icons";

export function Header() {
  const pathname = usePathname();
  const admin = pathname.startsWith("/admin");
  return <header className={`site-header ${admin ? "site-header-admin" : ""}`} id="top">
    <div className="header-inner">
      <a className="brand" href="/games" aria-label="GameShelf — каталог игр"><GamepadIcon /><span>GameShelf</span></a>
      {admin ? <a className="open-site" href="/games" target="_blank" rel="noreferrer">Открыть сайт<ArrowIcon direction="up-right" /></a> : <>
        <nav className="public-nav" aria-label="Основная навигация">
          <a href="/games" aria-current={pathname.startsWith("/games") ? "page" : undefined}>Игры</a>
          <a href="/collections" aria-current={pathname.startsWith("/collections") ? "page" : undefined}>Подборки</a>
        </nav>
        <a className="button button-secondary editor-link" href="/admin"><PenIcon /><span>Для редактора</span></a>
      </>}
    </div>
  </header>;
}
