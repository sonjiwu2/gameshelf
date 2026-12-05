import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ApiResponse, CollectionDetail } from "@gameshelf/contracts";
import { apiGet, ApiRequestError } from "@/lib/api";
import { gameCount } from "@gameshelf/ui/format";
import { GameCard } from "@gameshelf/ui/GameCard";
import { EmptyState, LoadError } from "@/components/EmptyState";
import { ArrowIcon } from "@gameshelf/ui/Icons";

export const metadata: Metadata = { title: "Игры в подборке" };
export const dynamic = "force-dynamic";

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let result: ApiResponse<CollectionDetail> | undefined;
  let missing = false;
  try { result = await apiGet<ApiResponse<CollectionDetail>>(`collections/${encodeURIComponent(id)}`); }
  catch (error) { missing = error instanceof ApiRequestError && [400, 404].includes(error.status); }
  if (missing) notFound();
  if (!result) return <main className="public-main" id="main-content"><a className="back-link" href="/collections">Все подборки</a><LoadError retryHref={`/collections/${encodeURIComponent(id)}`} /></main>;
  const collection = result.data;
  return <main className="public-main detail-main collection-detail-main" id="main-content"><a className="back-link" href="/collections"><ArrowIcon direction="left" />Все подборки</a><h1>{collection.title}</h1><p className="collection-description">{collection.description}</p><p className="collection-detail-count">{gameCount(collection.gameCount)}</p>{collection.games.length ? <div className="card-grid">{collection.games.map(game => <GameCard key={game.id} game={game} />)}</div> : <EmptyState title="В подборке пока нет игр" />}</main>;
}
