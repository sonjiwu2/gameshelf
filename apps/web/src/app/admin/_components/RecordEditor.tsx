"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  GENRES,
  type ApiResponse,
  type CollectionDetail,
  type GameCard as GameCardDTO,
  type GameDetail,
  type Genre,
  type Review,
} from "@gameshelf/contracts";
import { GameCard } from "@/components/GameCard";
import { ReviewArticle } from "@/components/ReviewArticle";
import { CollectionCover } from "@/components/CollectionCover";
import { GameCover } from "@/components/GameCover";
import { SearchIcon } from "@/components/Icons";
import { gameCount } from "@/lib/format";
import {
  EditorApiError,
  editorApi,
  resourceLabels,
  type Resource,
} from "./editor-api";
import { useEditorSession } from "./EditorShell";

type EditableRecord = GameDetail | Review | CollectionDetail;
type FormValues = {
  title: string;
  developer: string;
  genre: Genre;
  releaseYear: string;
  description: string;
  coverUrl: string;
  gameId: string;
  body: string;
  gameIds: string[];
};
const blank: FormValues = {
  title: "",
  developer: "",
  genre: "Платформер",
  releaseYear: String(new Date().getFullYear()),
  description: "",
  coverUrl: "",
  gameId: "",
  body: "",
  gameIds: [],
};
const nouns = { games: "игру", reviews: "обзор", collections: "подборку" };

function Field({
  name,
  label,
  error,
  children,
  hint,
}: {
  name: string;
  label: string;
  error?: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className={`admin-field admin-field-${name}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && <p className="admin-hint">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="admin-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function RecordEditor({
  resource,
  id,
  initialGameId,
}: {
  resource: Resource;
  id?: string;
  initialGameId?: string;
}) {
  const session = useEditorSession();
  const [values, setValues] = useState<FormValues>({
    ...blank,
    gameId: initialGameId || "",
    gameIds: [],
  });
  const [recordId, setRecordId] = useState(id);
  const [record, setRecord] = useState<EditableRecord | null>(null);
  const [games, setGames] = useState<GameCardDTO[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [reviewWarning, setReviewWarning] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const submitting = useRef(false);
  const notification = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setRecordId(id);
    setMessage("");
    setError("");
    setFields({});
    Promise.all([
      editorApi<ApiResponse<GameCardDTO[]>>("games"),
      editorApi<ApiResponse<Review[]>>("reviews"),
      id
        ? editorApi<ApiResponse<EditableRecord>>(`${resource}/${id}`)
        : Promise.resolve(null),
    ])
      .then(([gamesResult, reviewsResult, recordResult]) => {
        if (!active) return;
        setGames(gamesResult.data);
        setReviews(reviewsResult.data);
        const current = recordResult?.data || null;
        setRecord(current);
        if (current) {
          setValues({
            ...blank,
            title: current.title,
            description: "description" in current ? current.description : "",
            developer: "developer" in current ? current.developer : "",
            genre: "genre" in current ? current.genre : "Платформер",
            releaseYear:
              "releaseYear" in current
                ? String(current.releaseYear)
                : blank.releaseYear,
            coverUrl: "coverUrl" in current ? current.coverUrl || "" : "",
            gameId: "gameId" in current ? current.gameId : "",
            body: "body" in current ? current.body : "",
            gameIds:
              "games" in current ? current.games.map((game) => game.id) : [],
          });
        } else {
          const available = gamesResult.data.filter(
            (game) =>
              !reviewsResult.data.some((review) => review.gameId === game.id),
          );
          const requestedGame = available.find(
            (game) => game.id === initialGameId,
          );
          setReviewWarning(
            initialGameId && !requestedGame
              ? "У выбранной игры уже есть обзор или она недоступна. Выберите другую игру."
              : "",
          );
          setValues({
            ...blank,
            gameId: initialGameId
              ? requestedGame?.id || ""
              : available[0]?.id || "",
            gameIds: [],
          });
        }
      })
      .catch((error) => {
        if (active)
          setLoadError(
            error instanceof EditorApiError && error.status === 404
              ? "Запись не найдена. Возможно, ссылка устарела."
              : error.message,
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resource, id, initialGameId, attempt]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setMessage("");
    setFields((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }
  function fieldProps(name: keyof FormValues) {
    return {
      id: name,
      name,
      "aria-invalid": !!fields[name],
      "aria-describedby": fields[name] ? `${name}-error` : undefined,
    };
  }
  function toggleGame(gameId: string) {
    update(
      "gameIds",
      values.gameIds.includes(gameId)
        ? values.gameIds.filter((item) => item !== gameId)
        : [...values.gameIds, gameId],
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!session.token) {
      session.requireLogin();
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    setFields({});
    setMessage("");
    const body =
      resource === "games"
        ? {
            title: values.title,
            developer: values.developer,
            genre: values.genre,
            releaseYear: Number(values.releaseYear),
            description: values.description,
            coverUrl: values.coverUrl.trim() || null,
          }
        : resource === "reviews"
          ? {
              ...(!recordId ? { gameId: values.gameId } : {}),
              title: values.title,
              body: values.body,
            }
          : {
              title: values.title,
              description: values.description,
              gameIds: values.gameIds,
            };
    try {
      const result = await editorApi<ApiResponse<EditableRecord>>(
        `${resource}${recordId ? `/${recordId}` : ""}`,
        { method: recordId ? "PATCH" : "POST", body: JSON.stringify(body) },
        session.token,
      );
      setRecordId(result.data.id);
      setRecord((previous) =>
        resource === "games"
          ? {
              ...(result.data as GameDetail),
              review: previous && "review" in previous ? previous.review : null,
              collections:
                previous && "collections" in previous
                  ? previous.collections
                  : [],
            }
          : result.data,
      );
      setMessage(
        "Изменения сохранены. На публичном сайте они появятся после обновления страницы.",
      );
    } catch (error) {
      if (error instanceof EditorApiError) {
        setError(
          error.status === 401
            ? "Для сохранения войдите ещё раз. Данные формы сохранены."
            : error.message,
        );
        setFields(error.fields);
        if (error.status === 401) session.requireLogin();
      } else setError("Не удалось сохранить запись. Попробуйте ещё раз.");
    } finally {
      submitting.current = false;
      setBusy(false);
      requestAnimationFrame(() => notification.current?.focus());
    }
  }

  const selectedGames = values.gameIds.flatMap((gameId) => {
    const game = games.find((item) => item.id === gameId);
    return game ? [game] : [];
  });
  const availableGames = games.filter(
    (game) =>
      !reviews.some((review) => review.gameId === game.id) ||
      (game.id === values.gameId && !!recordId),
  );
  const linkedReview = record && "review" in record ? record.review : null;
  const publicHref = recordId
    ? resource === "collections"
      ? `/collections/${recordId}`
      : `/games/${resource === "reviews" ? values.gameId : recordId}`
    : null;
  const gamePreview: GameCardDTO = {
    id: recordId || "preview",
    title: values.title || "Название игры",
    developer: values.developer || "Разработчик",
    genre: values.genre,
    releaseYear: Number(values.releaseYear) || new Date().getFullYear(),
    coverUrl: values.coverUrl || null,
  };

  if (loading) return <p role="status">Загружаем форму…</p>;
  if (loadError)
    return (
      <div className="panel">
        <h1>Не удалось открыть запись</h1>
        <p className="admin-error" role="alert">
          {loadError}
        </p>
        <div className="admin-actions">
          <button
            className="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Повторить
          </button>
          <Link href={`/admin/${resource}`}>К списку</Link>
        </div>
      </div>
    );

  const reviewedGameTitle = games.find((game) => game.id === values.gameId)?.title;
  const breadcrumbTitle =
    record && "game" in record ? record.game.title : record?.title || values.title;

  return (
    <>
      <p className="admin-breadcrumb">
        <Link href={`/admin/${resource}`}>{resourceLabels[resource]}</Link>
        <span>/</span>
        {recordId ? breadcrumbTitle : "Новая запись"}
      </p>
      <h1>
        {recordId ? "Редактировать" : "Добавить"} {nouns[resource]}
      </h1>
      <form onSubmit={save} className={`admin-form admin-form-${resource}`}>
        <fieldset
          disabled={busy}
          className={
            resource === "collections"
              ? "admin-form-main admin-form-wide"
              : "admin-form-main"
          }
        >
          {resource === "reviews" && (
            <Field name="gameId" label="Игра" error={fields.gameId}>
              <select
                {...fieldProps("gameId")}
                required
                value={values.gameId}
                disabled={!!recordId || busy}
                onChange={(event) => {
                  update("gameId", event.target.value);
                  setReviewWarning("");
                }}
              >
                {!values.gameId && (
                  <option value="">
                    {availableGames.length
                      ? "Выберите игру"
                      : "Нет игр без обзора"}
                  </option>
                )}
                {availableGames.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.title}
                  </option>
                ))}
              </select>
              {reviewWarning && (
                <p className="admin-error" role="alert">
                  {reviewWarning}
                </p>
              )}
              {!recordId && !availableGames.length && (
                <p className="admin-hint">
                  Для каждой игры уже есть обзор.{" "}
                  <Link href="/admin/games/new">Добавить игру</Link>
                </p>
              )}
            </Field>
          )}
          <Field
            name="title"
            label={resource === "reviews" ? "Заголовок" : "Название"}
            error={fields.title}
          >
            <input
              {...fieldProps("title")}
              required
              maxLength={resource === "reviews" ? 150 : 120}
              value={values.title}
              onChange={(event) => update("title", event.target.value)}
            />
          </Field>
          {resource === "games" && (
            <>
              <Field
                name="developer"
                label="Разработчик"
                error={fields.developer}
              >
                <input
                  {...fieldProps("developer")}
                  required
                  maxLength={120}
                  value={values.developer}
                  onChange={(event) => update("developer", event.target.value)}
                />
              </Field>
              <div className="admin-field-pair">
                <Field name="genre" label="Жанр" error={fields.genre}>
                  <select
                    {...fieldProps("genre")}
                    value={values.genre}
                    onChange={(event) =>
                      update("genre", event.target.value as Genre)
                    }
                  >
                    {GENRES.map((genre) => (
                      <option key={genre}>{genre}</option>
                    ))}
                  </select>
                </Field>
                <Field
                  name="releaseYear"
                  label="Год выхода"
                  error={fields.releaseYear}
                >
                  <input
                    {...fieldProps("releaseYear")}
                    type="number"
                    required
                    min={1950}
                    max={new Date().getFullYear() + 5}
                    step={1}
                    value={values.releaseYear}
                    onChange={(event) =>
                      update("releaseYear", event.target.value)
                    }
                  />
                </Field>
              </div>
            </>
          )}
          {resource !== "reviews" && (
            <Field
              name="description"
              label={resource === "games" ? "Краткое описание" : "Описание"}
              error={fields.description}
            >
              <textarea
                {...fieldProps("description")}
                required
                rows={resource === "games" ? 4 : 3}
                maxLength={resource === "games" ? 1500 : 500}
                value={values.description}
                onChange={(event) => update("description", event.target.value)}
              />
            </Field>
          )}
          {resource === "games" && (
            <Field
              name="coverUrl"
              label="Ссылка на обложку"
              error={fields.coverUrl}
            >
              <input
                {...fieldProps("coverUrl")}
                maxLength={2048}
                placeholder="https://example.com/cover.jpg"
                title="HTTP(S) или /images/games/. Необязательно."
                value={values.coverUrl}
                onChange={(event) => update("coverUrl", event.target.value)}
              />
            </Field>
          )}
          {resource === "reviews" && (
            <Field name="body" label="Текст обзора" error={fields.body}>
              <textarea
                {...fieldProps("body")}
                rows={14}
                required
                maxLength={6000}
                value={values.body}
                onChange={(event) => update("body", event.target.value)}
              />
            </Field>
          )}
          {resource === "collections" && (
            <section
              id="gameIds"
              tabIndex={-1}
              aria-labelledby="collection-composition-title"
              aria-describedby={fields.gameIds ? "gameIds-error" : undefined}
            >
              <div className="admin-page-heading">
                <h2 id="collection-composition-title">Состав подборки</h2>
                <p className="admin-selected-count">
                  Выбрано: {values.gameIds.length} / 30
                </p>
              </div>
              {fields.gameIds && (
                <p id="gameIds-error" className="admin-error">
                  {fields.gameIds}
                </p>
              )}
              <div className="admin-composition">
                <div className="panel admin-game-picker">
                  <label htmlFor="game-search" className="admin-sr-only">
                    Найти игру
                  </label>
                  <div className="admin-game-search">
                    <SearchIcon />
                    <input
                      id="game-search"
                      placeholder="Найти игру"
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                  <div className="admin-game-options">
                    {games
                      .filter((game) =>
                        game.title
                          .toLocaleLowerCase()
                          .includes(search.toLocaleLowerCase().trim()),
                      )
                      .map((game) => (
                        <label key={game.id} className="admin-game-option">
                          <input
                            type="checkbox"
                            checked={values.gameIds.includes(game.id)}
                            disabled={
                              !values.gameIds.includes(game.id) &&
                              values.gameIds.length >= 30
                            }
                            onChange={() => toggleGame(game.id)}
                          />
                          <span className="admin-game-thumb">
                            <GameCover src={game.coverUrl} />
                          </span>
                          <span>{game.title}</span>
                        </label>
                      ))}
                    {!games.length && (
                      <p>
                        Игр пока нет.{" "}
                        <Link href="/admin/games/new">Добавить игру</Link>
                      </p>
                    )}
                    {games.length > 0 &&
                      !games.some((game) =>
                        game.title
                          .toLocaleLowerCase()
                          .includes(search.toLocaleLowerCase().trim()),
                      ) && <p>Игры не найдены</p>}
                  </div>
                </div>
                <div className="panel admin-selected-games">
                  <h3>Выбранные игры</h3>
                  {selectedGames.length ? (
                    <ol>
                      {selectedGames.map((game) => (
                        <li key={game.id}>
                          <span className="admin-game-thumb">
                            <GameCover src={game.coverUrl} />
                          </span>
                          <span>{game.title}</span>
                          <button
                            type="button"
                            className="admin-remove"
                            aria-label={`Убрать ${game.title} из подборки`}
                            onClick={() => toggleGame(game.id)}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="admin-hint">
                      Выберите хотя бы одну игру слева.
                    </p>
                  )}
                </div>
                <aside className="admin-collection-preview">
                  <h3>Предпросмотр подборки</h3>
                  <div className="panel">
                    <CollectionCover games={selectedGames.slice(0, 3)} />
                    <h3>{values.title || "Название подборки"}</h3>
                    <p className="admin-collection-description">
                      {values.description || "Описание подборки"}
                    </p>
                    <p className="admin-collection-count">
                      {gameCount(values.gameIds.length)}
                    </p>
                  </div>
                </aside>
              </div>
            </section>
          )}
          <div ref={notification} tabIndex={-1} className="admin-notification">
            {error && (
              <div className="admin-error" role="alert">
                <p>{error}</p>
                {Object.entries(fields).map(([name, text]) => (
                  <p key={name}>
                    <a href={`#${name}`}>{text}</a>
                  </p>
                ))}
              </div>
            )}
            {message && (
              <div className="admin-success" role="status">
                <p>{message}</p>
                {publicHref && (
                  <Link href={publicHref} target="_blank" rel="noreferrer">
                    Открыть на сайте
                  </Link>
                )}
              </div>
            )}
          </div>
          <div className="admin-actions">
            <button
              type="submit"
              className="button"
              disabled={busy || (resource === "reviews" && !values.gameId)}
            >
              {busy
                ? "Сохраняем…"
                : recordId
                  ? resource === "games"
                    ? "Сохранить изменения"
                    : `Сохранить ${nouns[resource]}`
                  : `Добавить ${nouns[resource]}`}
            </button>
            <Link
              className="button button-secondary"
              href={`/admin/${resource}`}
            >
              Отмена
            </Link>
          </div>
        </fieldset>
        {resource !== "collections" && (
          <aside className="admin-preview">
            <div className="panel">
              <h2>
                {resource === "games"
                  ? "Карточка в каталоге"
                  : "Как увидит читатель"}
              </h2>
              {resource === "games" ? (
                <GameCard game={gamePreview} linked={false} />
              ) : (
                <ReviewArticle
                  review={{
                    title: values.title || "Заголовок обзора",
                    body: values.body || "Здесь появится текст вашего обзора.",
                  }}
                >
                  {reviewedGameTitle && <span>На странице {reviewedGameTitle}</span>}
                </ReviewArticle>
              )}
            </div>
            {resource === "games" && recordId && (
              <div className="panel">
                <h2>Обзор игры</h2>
                {linkedReview ? (
                  <>
                    <p>{linkedReview.title}</p>
                    <Link href={`/admin/reviews/${linkedReview.id}/edit`}>
                      Редактировать обзор
                    </Link>
                  </>
                ) : (
                  <>
                    <p>Для этой игры ещё нет обзора.</p>
                    <Link href={`/admin/reviews/new?gameId=${recordId}`}>
                      Добавить обзор
                    </Link>
                  </>
                )}
              </div>
            )}
          </aside>
        )}
      </form>
    </>
  );
}
