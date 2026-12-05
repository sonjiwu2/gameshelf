import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@gameshelf/ui/Footer";
import "@gameshelf/ui/globals.css";

export const metadata: Metadata = {
  title: { default: "GameShelf — игры, к которым хочется вернуться", template: "%s · GameShelf" },
  description: "Каталог видеоигр, обзоры редакции и тематические подборки. Найдите свою следующую игру.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ru"><body><a className="skip-link" href="#main-content">Перейти к содержимому</a><Header />{children}<Footer /></body></html>;
}
