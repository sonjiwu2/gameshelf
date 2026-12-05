import Link from "next/link";
import { useState } from "react";
import type { GameCard } from "@gameshelf/contracts";
import { CollectionCover } from "@gameshelf/ui/CollectionCover";
import { GameCover } from "@gameshelf/ui/GameCover";
import { SearchIcon } from "@gameshelf/ui/Icons";
import { gameCount } from "@gameshelf/ui/format";

type Props = {
  games: GameCard[];
  gameIds: string[];
  title: string;
  description: string;
  error?: string;
  onChange: (gameIds: string[]) => void;
};

export function CollectionPicker({ games, gameIds, title, description, error, onChange }: Props) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const matchingGames = games.filter((game) => game.title.toLocaleLowerCase().includes(query));
  const gameById = new Map(games.map((game) => [game.id, game]));
  const selectedGames = gameIds.flatMap((id) => {
    const game = gameById.get(id);
    return game ? [game] : [];
  });

  function toggleGame(id: string) {
    onChange(gameIds.includes(id) ? gameIds.filter((gameId) => gameId !== id) : [...gameIds, id]);
  }

  return (
    <section
      id="gameIds"
      tabIndex={-1}
      aria-labelledby="collection-composition-title"
      aria-describedby={error ? "gameIds-error" : undefined}
    >
      <div className="admin-page-heading">
        <h2 id="collection-composition-title">Состав подборки</h2>
        <p className="admin-selected-count">
          Выбрано: {gameIds.length} / 30
        </p>
      </div>
      {error && (
        <p id="gameIds-error" className="admin-error">
          {error}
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
            {matchingGames.map((game) => (
              <label key={game.id} className="admin-game-option">
                <input
                  type="checkbox"
                  checked={gameIds.includes(game.id)}
                  disabled={!gameIds.includes(game.id) && gameIds.length >= 30}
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
            {games.length > 0 && matchingGames.length === 0 && <p>Игры не найдены</p>}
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
                    Убрать
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="admin-hint">
              Подборка пока пустая. Добавьте игры из списка или сохраните её без игр.
            </p>
          )}
        </div>
        <aside className="admin-collection-preview">
          <h3>Предпросмотр подборки</h3>
          <div className="panel">
            <CollectionCover games={selectedGames} />
            <h3>{title || "Название подборки"}</h3>
            <p className="admin-collection-description">
              {description || "Описание подборки"}
            </p>
            <p className="admin-collection-count">
              {gameCount(gameIds.length)}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
