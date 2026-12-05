import { z } from "zod";
import { GENRES } from "@gameshelf/contracts";

const text = (max: number) => z.string().trim().min(1, "Заполните поле").max(max, `Не более ${max} символов`);
export const uuid = z.string().uuid("Неверный UUID");
const cover = z.string().trim().max(2048).refine(value => {
  // Local covers are owned demo assets, never filesystem paths or fetched by the API.
  if (/^\/images\/games\/[a-z0-9-]+\.(svg|png|jpg|jpeg|webp)$/i.test(value)) return true;
  if (/^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp$/.test(value)) return true;
  try {return ["http:", "https:"].includes(new URL(value).protocol);} catch {return false;}
}, "Укажите HTTP(S)-ссылку или локальную обложку").nullable();

export const gameSchema = z.object({
  title: text(120), developer: text(120), genre: z.enum(GENRES),
  releaseYear: z.number().int("Введите целый год").min(1950).max(new Date().getFullYear() + 5),
  description: text(1500), coverUrl: cover
}).strict();
export const reviewSchema = z.object({gameId: uuid, title: text(150), body: text(6000)}).strict();
export const collectionSchema = z.object({
  title: text(120), description: text(500),
  gameIds: z.array(uuid).max(30, "Не более 30 игр").refine(ids => new Set(ids).size === ids.length, "Игры не должны повторяться")
}).strict();
const changed = (value: object) => Object.keys(value).length > 0;
export const gamePatch = gameSchema.partial().refine(changed, "Передайте хотя бы одно изменение");
export const reviewPatch = reviewSchema.omit({gameId: true}).partial().refine(changed, "Передайте хотя бы одно изменение");
export const collectionPatch = collectionSchema.partial().refine(changed, "Передайте хотя бы одно изменение");
export const gameQuery = z.object({
  q: z.string().trim().max(120).optional(), genre: z.enum(GENRES).optional(),
  developer: z.string().trim().min(1).max(120).optional(), sort: z.enum(["title", "newest"]).default("title")
}).strict();
