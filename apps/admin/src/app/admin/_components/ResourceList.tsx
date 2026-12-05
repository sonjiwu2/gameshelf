"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gameCount } from "@gameshelf/ui/format";
import type {
  ApiResponse,
  CollectionSummary,
  GameCard,
  Review,
} from "@gameshelf/contracts";
import { editorApi, resourceLabels, type Resource } from "./editor-api";
import { DeleteButton } from "./DeleteButton";

type RecordRow = GameCard | Review | CollectionSummary;
export function ResourceList({ resource }: { resource: Resource }) {
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    editorApi<ApiResponse<RecordRow[]>>(resource)
      .then((result) => {
        if (active) setRows(result.data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resource, attempt]);
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Управление контентом</p>
          <h1>{resourceLabels[resource]}</h1>
        </div>
        <Link className="button" href={`/admin/${resource}/new`}>
          Добавить{" "}
          {resource === "games"
            ? "игру"
            : resource === "reviews"
              ? "обзор"
              : "подборку"}
        </Link>
      </div>
      {loading ? (
        <p role="status">Загружаем записи…</p>
      ) : error ? (
        <div className="panel">
          <h2>Не удалось загрузить данные</h2>
          <p className="admin-error" role="alert">
            {error}
          </p>
          <button
            className="button button-secondary"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Повторить
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="panel admin-empty">
          <h2>
            {resource === "games"
              ? "Игр пока нет"
              : resource === "reviews"
                ? "Обзоров пока нет"
                : "Подборок пока нет"}
          </h2>
          <p>Добавьте первую запись с помощью кнопки выше.</p>
        </div>
      ) : (
        <div className="admin-records">
          {rows.map((row) => (
            <article className="admin-record panel" key={row.id}>
              <div>
                <h2>{row.title}</h2>
                <p>
                  {"developer" in row
                    ? `${row.developer} · ${row.genre} · ${row.releaseYear}`
                    : "game" in row
                      ? row.game.title
                      : `${gameCount(row.gameCount)} · ${row.description}`}
                </p>
              </div>
              <div className="admin-record-actions"><Link
                className="button button-secondary"
                href={`/admin/${resource}/${row.id}/edit`}
              >
                Изменить<span className="admin-sr-only">: {row.title}</span>
              </Link>
              <DeleteButton resource={resource} id={row.id} title={row.title} onDeleted={() => setRows(previous => previous.filter(item => item.id !== row.id))} />
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
