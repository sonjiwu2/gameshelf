import type { GameCard as GameCardDTO } from "@gameshelf/contracts";
import { GameCover } from "./GameCover";
import { ArrowIcon } from "./Icons";

export function GameCard({ game, linked = true }: { game: GameCardDTO; linked?: boolean }) {
  const content = <><GameCover src={game.coverUrl} /><div className="game-card-body"><h2>{game.title}{linked && <span className="game-card-arrow"><ArrowIcon direction="up-right" /></span>}</h2><p className="developer">{game.developer}</p><div className="game-card-meta"><span>{game.genre}</span><span>{game.releaseYear}</span></div></div></>;
  return linked ? <a className="game-card" href={`/games/${game.id}`}>{content}</a> : <article className="game-card">{content}</article>;
}
