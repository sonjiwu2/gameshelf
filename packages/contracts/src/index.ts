export const GENRES = ["Платформер", "Рогалик", "Метроидвания", "Песочница", "Головоломка", "Симулятор", "Экшен", "Приключение", "Ролевая игра", "Стратегия", "Другое"] as const;
export type Genre = typeof GENRES[number];

export interface GameInput {
  title: string;
  developer: string;
  genre: Genre;
  releaseYear: number;
  description: string;
  coverUrl: string | null;
}
export interface Game extends GameInput {id: string; createdAt: string; updatedAt: string}
export type GameCard = Pick<Game, "id" | "title" | "developer" | "genre" | "releaseYear" | "coverUrl">;
export interface ReviewInput {gameId: string; title: string; body: string}
export interface Review extends ReviewInput {id: string; createdAt: string; updatedAt: string; game: {id: string; title: string}}
export interface GameDetail extends Game {review: Review | null; collections: {id: string; title: string}[]}
export interface CollectionInput {title: string; description: string; gameIds: string[]}
export interface CollectionSummary {id: string; title: string; description: string; gameCount: number; previewGames: GameCard[]; createdAt: string; updatedAt: string}
export interface CollectionDetail extends CollectionSummary {games: GameCard[]}
export interface ApiResponse<T> {data: T}
export interface GamesResponse extends ApiResponse<GameCard[]> {meta: {total: number; genres: string[]; developers: string[]}}
export interface ApiError {error: {code: string; message: string; fields?: Record<string, string>}}
