import type { Metadata } from "next";
import type { GamesResponse } from "@gameshelf/contracts";
import { apiGet } from "@/lib/api";
import { gameCount } from "@gameshelf/ui/format";
import { GameCard } from "@gameshelf/ui/GameCard";
import { EmptyState, LoadError } from "@/components/EmptyState";
import { SearchIcon } from "@gameshelf/ui/Icons";

export const metadata: Metadata = { title: "Каталог игр" };
export const dynamic = "force-dynamic";
type Query = Record<string, string | string[] | undefined>;

export default async function GamesPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const value = (name: string) => typeof query[name] === "string" ? query[name] as string : "";
  const q = value("q"), genre = value("genre"), developer = value("developer"), sort = value("sort") || "title";
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries({ q, genre, developer, sort })) if (val) params.set(key, val);
  const href = `/games?${params}`;
  let result: GamesResponse;
  try { result = await apiGet<GamesResponse>(`games?${params}`); }
  catch { return <main className="public-main" id="main-content"><h1>Каталог игр</h1><LoadError retryHref={href} /><p className="error-reset"><a href="/games">Сбросить фильтры</a></p></main>; }
  const { data: games, meta } = result;
  return <main className="public-main" id="main-content">
    <div className="page-heading"><h1>Каталог игр</h1><span className="record-count">{gameCount(meta.total)}</span></div>
    <form className="catalog-filters" action="/games" method="get">
      <div className="filter-row">
        <div className="search-field"><label className="sr-only" htmlFor="q">Поиск по названию</label><SearchIcon /><input id="q" name="q" type="search" defaultValue={q} placeholder="Поиск по названию" maxLength={120} /></div>
        <div><label className="sr-only" htmlFor="genre">Жанр</label><select id="genre" name="genre" defaultValue={genre}><option value="">Все жанры</option>{meta.genres.map(item => <option key={item} value={item}>{item}</option>)}</select></div>
        <div><label className="sr-only" htmlFor="developer">Разработчик</label><select id="developer" name="developer" defaultValue={developer}><option value="">Все разработчики</option>{meta.developers.map(item => <option key={item} value={item}>{item}</option>)}</select></div>
        <button className="button" type="submit">Найти</button>
      </div>
      <div className="filter-tools"><a href="/games">Сбросить фильтры</a><div><label className="sr-only" htmlFor="sort">Сортировка</label><select id="sort" name="sort" defaultValue={sort}><option value="title">По названию</option><option value="newest">Сначала новые</option></select></div></div>
    </form>
    {games.length ? <div className="card-grid">{games.map(game => <GameCard key={game.id} game={game} />)}</div> : <EmptyState title={meta.genres.length ? "Игры не найдены" : "Игр пока нет"}>{meta.genres.length ? <p>Попробуйте другой запрос или <a href="/games">сбросьте фильтры</a>.</p> : <p>Загляните чуть позже — редакция готовит каталог.</p>}</EmptyState>}
  </main>;
}
