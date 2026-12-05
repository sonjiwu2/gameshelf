"use client";

import { useEffect, useRef, useState } from "react";
import { GameCover } from "@gameshelf/ui/GameCover";
import { editorApi, EditorApiError } from "./editor-api";
import { useEditorSession } from "./EditorShell";

export function CoverUpload({value, onChange, onBusyChange, error}: {
  value: string; onChange: (value: string) => void; onBusyChange: (busy: boolean) => void; error?: string;
}) {
  const session = useEditorSession();
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const alive = useRef(true);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  useEffect(() => {alive.current = true; return () => {alive.current = false;};}, []);
  async function upload(file?: File) {
    if (!file || pending.current) return;
    setUploadError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Выберите изображение JPG, PNG или WebP.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError("Размер изображения не должен превышать 8 МБ.");
      return;
    }
    pending.current = true;
    setBusy(true);
    onBusyChange(true);
    try {
      const result = await editorApi<{data: {url: string}}>("uploads", {method: "POST", headers: {"Content-Type": file.type}, body: file}, session.token);
      if (alive.current) onChange(result.data.url);
    } catch (error) {
      if (!alive.current) return;
      setUploadError(error instanceof Error ? error.message : "Не удалось загрузить изображение.");
      if (error instanceof EditorApiError && error.status === 401) session.requireLogin();
    } finally {
      pending.current = false;
      if (alive.current) {setBusy(false); onBusyChange(false);}
    }
  }
  return <div id="coverUrl" tabIndex={-1} className="admin-field admin-cover-field">
    <label htmlFor="cover-file">Обложка</label>
    <div className="admin-cover-upload" aria-busy={busy}>
      <div className="admin-cover-thumbnail"><GameCover src={value || null} alt={value ? "Текущая обложка игры" : "Обложка не выбрана"} /></div>
      <div className="admin-cover-controls">
        <input ref={input} id="cover-file" type="file" accept="image/jpeg,image/png,image/webp" className="admin-sr-only" aria-describedby="cover-upload-hint cover-upload-error" disabled={busy} onChange={event => {const file = event.target.files?.[0]; event.target.value = ""; void upload(file);}} />
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Загружаем…" : value ? "Заменить обложку" : "Загрузить обложку"}</button>
        {value && <button type="button" className="admin-cover-remove" disabled={busy} onClick={() => {setUploadError(""); onChange("");}}>Убрать обложку</button>}
        <p id="cover-upload-hint" className="admin-hint">JPG, PNG или WebP · до 8 МБ</p>
        {busy && <p role="status" className="admin-hint">Загружаем изображение…</p>}
      </div>
    </div>
    {(uploadError || error) && <p id="cover-upload-error" className="admin-error" role="alert">{uploadError || error}</p>}
  </div>;
}
