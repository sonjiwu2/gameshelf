import type { Metadata } from "next";
import type { ApiResponse, CollectionSummary } from "@gameshelf/contracts";
import { apiGet } from "@/lib/api";
import { collectionCount } from "@gameshelf/ui/format";
import { CollectionCard } from "@/components/CollectionCard";
import { EmptyState, LoadError } from "@/components/EmptyState";

export const metadata: Metadata = { title: "Подборки" };
export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  let result: ApiResponse<CollectionSummary[]>;
  try { result = await apiGet<ApiResponse<CollectionSummary[]>>("collections"); }
  catch { return <main className="public-main" id="main-content"><h1>Подборки</h1><LoadError retryHref="/collections" /></main>; }
  return <main className="public-main collections-main" id="main-content"><div className="page-heading"><h1>Подборки</h1><span className="record-count accent">{collectionCount(result.data.length)}</span></div>{result.data.length ? <div className="card-grid">{result.data.map(collection => <CollectionCard key={collection.id} collection={collection} />)}</div> : <EmptyState title="Подборок пока нет"><p>Новые игровые маршруты скоро появятся здесь.</p></EmptyState>}</main>;
}
