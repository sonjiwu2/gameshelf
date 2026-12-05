"use client";

import { useRef, useState } from "react";
import { editorApi, EditorApiError, type Resource } from "./editor-api";
import { useEditorSession } from "./EditorShell";

export function DeleteButton({resource, id, title, onDeleted, disabled = false}: {
  resource: Resource; id: string; title: string; onDeleted: () => void; disabled?: boolean;
}) {
  const session = useEditorSession();
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await editorApi<void>(`${resource}/${id}`, {method: "DELETE"}, session.token);
      dialog.current?.close();
      onDeleted();
    } catch (error) {
      if (error instanceof EditorApiError && error.status === 401) {
        dialog.current?.close();
        session.requireLogin();
      } else setError(error instanceof Error ? error.message : "Не удалось удалить запись. Попробуйте ещё раз.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return <>
    <button type="button" className="button button-danger" disabled={disabled || busy} aria-label={`Удалить: ${title}`} onClick={() => {setError(""); dialog.current?.showModal();}}>Удалить</button>
    <dialog ref={dialog} className="admin-delete-dialog" aria-labelledby={`delete-title-${id}`} onCancel={event => {if (busy) event.preventDefault();}}>
      <h2 id={`delete-title-${id}`}>Удалить «{title}»?</h2>
      <p>{resource === "games" ? "Обзор игры также будет удалён, а игра исчезнет из всех подборок. Сами подборки останутся." : resource === "collections" ? "Подборка исчезнет с сайта. Игры и их обзоры останутся." : "Обзор исчезнет со страницы игры. Сама игра останется в каталоге."}</p>
      <p className="admin-hint">Это действие нельзя отменить.</p>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-actions">
        <button type="button" className="button button-secondary" autoFocus disabled={busy} onClick={() => dialog.current?.close()}>Отмена</button>
        <button type="button" className="button button-danger" disabled={busy} onClick={() => void remove()}>{busy ? "Удаляем…" : "Удалить"}</button>
      </div>
    </dialog>
  </>;
}
