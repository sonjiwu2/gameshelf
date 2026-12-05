import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@gameshelf/ui/globals.css";

export const metadata: Metadata = { title: "Редактор · GameShelf" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="admin-body">
        <a className="skip-link" href="#main-content">Перейти к содержимому</a>
        {children}
      </body>
    </html>
  );
}
