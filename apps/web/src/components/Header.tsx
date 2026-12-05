"use client";

import { usePathname } from "next/navigation";
import { GamepadIcon } from "@gameshelf/ui/Icons";

export function Header() {
  const pathname = usePathname();
  return <header className="site-header" id="top">
    <div className="header-inner">
      <a className="brand" href="/games" aria-label="GameShelf — каталог игр"><GamepadIcon /><span>GameShelf</span></a>
      <nav className="public-nav" aria-label="Основная навигация">
        <a href="/games" aria-current={pathname.startsWith("/games") ? "page" : undefined}>Игры</a>
        <a href="/collections" aria-current={pathname.startsWith("/collections") ? "page" : undefined}>Подборки</a>
      </nav>
    </div>
  </header>;
}
