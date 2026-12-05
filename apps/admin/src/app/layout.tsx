import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@gameshelf/ui/Footer";
import { ArrowIcon, GamepadIcon } from "@gameshelf/ui/Icons";
import { publicSiteUrl } from "@/lib/public-site";
import "@gameshelf/ui/globals.css";

export const metadata: Metadata = { title: "Редактор · GameShelf" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <a className="skip-link" href="#main-content">Перейти к содержимому</a>
        <header className="site-header site-header-admin" id="top">
          <div className="header-inner">
            <a className="brand" href={publicSiteUrl("/games")} aria-label="GameShelf — каталог игр">
              <GamepadIcon /><span>GameShelf</span>
            </a>
            <a className="open-site" href={publicSiteUrl("/games")} target="_blank" rel="noreferrer">
              Открыть сайт<ArrowIcon direction="up-right" />
            </a>
          </div>
        </header>
        {children}
        <Footer />
      </body>
    </html>
  );
}
