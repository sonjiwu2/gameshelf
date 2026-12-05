import type { CollectionSummary } from "@gameshelf/contracts";
import { CollectionCover } from "@gameshelf/ui/CollectionCover";
import { gameCount } from "@gameshelf/ui/format";
import { ArrowIcon } from "@gameshelf/ui/Icons";

export function CollectionCard({ collection }: { collection: CollectionSummary }) {
  return <a className="collection-card" href={`/collections/${collection.id}`}><CollectionCover games={collection.previewGames} /><div className="collection-card-body"><h2>{collection.title}</h2><p>{collection.description}</p><div className="collection-card-count">{gameCount(collection.gameCount)}<span className="collection-open"><ArrowIcon /></span></div></div></a>;
}
