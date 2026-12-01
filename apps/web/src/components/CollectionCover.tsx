import type { GameCard as GameCardDTO } from "@gameshelf/contracts";
import { GameCover } from "./GameCover";

export function CollectionCover({ games }: { games: GameCardDTO[] }) {
  const previews = games.slice(0, 3);
  return <div className="collection-cover" aria-hidden="true">{previews.length ? previews.map(game => <GameCover key={game.id} src={game.coverUrl} />) : <GameCover src={null} />}</div>;
}
