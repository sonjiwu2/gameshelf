"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { GamepadIcon } from "@gameshelf/ui/Icons";
import { publicSiteUrl } from "@/lib/public-site";
import { editorApi, resourceLabels } from "./editor-api";

const SessionContext = createContext<{
  token: string;
  requireLogin: () => void;
}>({ token: "", requireLogin: () => {} });
export function useEditorSession() {
  return useContext(SessionContext);
}

export function EditorShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [token, setToken] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const dialog = useRef<HTMLElement>(null);
  const requireLogin = () => {
    setToken("");
    setError(
      "Сессия завершена. Введите ключ редактора ещё раз. Введённые данные сохранены.",
    );
  };

  useEffect(() => {
    if (token) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const background = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".site-header,.site-footer,.skip-link",
      ),
    ).filter((element) => !element.inert);
    background.forEach((element) => {
      element.inert = true;
    });
    const frame = requestAnimationFrame(() =>
      dialog.current?.querySelector<HTMLInputElement>("input")?.focus(),
    );
    function trapFocus(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialog.current?.querySelectorAll<HTMLElement>(
          "a[href],button:not(:disabled),input:not(:disabled)",
        ) || [],
      );
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", trapFocus);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", trapFocus);
      background.forEach((element) => {
        element.inert = false;
      });
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [token]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      await editorApi<void>("editor/session", {}, key.trim());
      setToken(key.trim());
      setKey("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Не удалось войти.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <SessionContext.Provider value={{ token, requireLogin }}>
      <header className="site-header site-header-admin" id="top">
        <div className="header-inner">
          <a className="brand" href={publicSiteUrl("/games")} aria-label="GameShelf — каталог игр">
            <GamepadIcon /><span>GameShelf</span>
          </a>
          <div className="admin-header-actions">
            <span className="admin-header-label">Редактор</span>
            <button className="admin-logout" type="button" disabled={!token} onClick={() => {setToken(""); setError("");}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4H4v16h5m5-13 5 5-5 5m-6-5h11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Выйти
            </button>
          </div>
        </div>
      </header>
      <div className="admin-shell" inert={!token}>
        <aside className="admin-sidebar" aria-label="Разделы редактора">
          <div className="admin-sidebar-inner">
          <h2>Управление</h2>
          <nav>
            {Object.entries(resourceLabels).map(([resource, label]) => (
              <Link
                key={resource}
                href={`/admin/${resource}`}
                aria-current={
                  pathname.startsWith(`/admin/${resource}`) ? "page" : undefined
                }
              >
                {resource === "games" ? (
                  <GamepadIcon className="admin-nav-icon" />
                ) : (
                  <svg
                    className="admin-nav-icon"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    {resource === "reviews" ? (
                      <>
                        <rect
                          x="4"
                          y="2"
                          width="16"
                          height="20"
                          rx="2"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                        <path
                          d="M8 7h8M8 11h8M8 15h5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                      </>
                    ) : (
                      <path
                        d="m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                )}
                {label}
              </Link>
            ))}
          </nav>
          </div>
        </aside>
        <main id="main-content" className="admin-content">
          {children}
        </main>
      </div>
      {!token && (
        <div className="editor-login-backdrop">
          <section
            ref={dialog}
            className="editor-login panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-login-title"
          >
            <p className="admin-eyebrow">GameShelf · редактор</p>
            <h1 id="editor-login-title">Вход в управление</h1>
            <form onSubmit={login}>
              <label htmlFor="editor-key">Ключ редактора</label>
              <input
                id="editor-key"
                type="password"
                autoComplete="off"
                autoFocus
                required
                value={key}
                onChange={(event) => setKey(event.target.value)}
                disabled={busy}
                aria-describedby={error ? "login-error" : undefined}
              />
              {error && (
                <p id="login-error" className="admin-error" role="alert">
                  {error}
                </p>
              )}
              <button className="button" type="submit" disabled={busy}>
                {busy ? "Проверяем ключ…" : "Войти"}
              </button>
            </form>
            <a href={publicSiteUrl("/games")}>Вернуться к каталогу</a>
          </section>
        </div>
      )}
    </SessionContext.Provider>
  );
}
