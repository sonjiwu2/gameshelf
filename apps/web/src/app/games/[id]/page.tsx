import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ApiResponse, GameDetail } from "@gameshelf/contracts";
import { apiGet, ApiRequestError } from "@/lib/api";
import { GameCover } from "@gameshelf/ui/GameCover";
import { ReviewArticle } from "@gameshelf/ui/ReviewArticle";
import { LoadError } from "@/components/EmptyState";
import { ArrowIcon } from "@gameshelf/ui/Icons";

export const metadata: Metadata = { title: "Об игре" };
export const dynamic = "force-dynamic";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let result: ApiResponse<GameDetail> | undefined;
  let missing = false;
  try { result = await apiGet<ApiResponse<GameDetail>>(`games/${encodeURIComponent(id)}`); }
  catch (error) { missing = error instanceof ApiRequestError && [400, 404].includes(error.status); }
  if (missing) notFound();
  if (!result) return <main className="public-main" id="main-content"><a className="back-link" href="/games">В каталог</a><LoadError retryHref={`/games/${encodeURIComponent(id)}`} /></main>;
  const game = result.data;
  const collectionLinks = game.collections.length > 0 && <><span>{game.collections.length === 1 ? "В подборке:" : "В подборках:"}</span>{game.collections.map(collection => <a key={collection.id} href={`/collections/${collection.id}`}>{collection.title}<ArrowIcon /></a>)}</>;
  return <main className="public-main detail-main game-detail-main" id="main-content"><a className="back-link" href="/games"><ArrowIcon direction="left" />В каталог</a><h1>{game.title}</h1>
    <div className="game-detail-grid"><GameCover className="detail-cover" src={game.coverUrl} alt={`Иллюстрация к игре ${game.title}`} /><section className="game-facts panel"><h2>Об игре</h2><p className="game-description">{game.description}</p><dl><div><dt>Разработчик</dt><dd>{game.developer}</dd></div><div><dt>Жанр</dt><dd>{game.genre}</dd></div><div><dt>Год выхода</dt><dd>{game.releaseYear}</dd></div></dl></section></div>
    {game.review ? <ReviewArticle review={game.review}>{collectionLinks}</ReviewArticle> : collectionLinks && <section className="game-collections panel">{collectionLinks}</section>}
  </main>;
}
