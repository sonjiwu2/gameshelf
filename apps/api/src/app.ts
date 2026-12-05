import express, {type ErrorRequestHandler, type RequestHandler} from "express";
import { timingSafeEqual, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Prisma, PrismaClient } from "@prisma/client";
import { ZodError } from "zod";
import { gameSchema, gamePatch, gameQuery, reviewSchema, reviewPatch, collectionSchema, collectionPatch, uuid } from "./validation.js";

class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) {super(message);}
}
const notFound = () => new HttpError(404, "NOT_FOUND", "Запись не найдена");
const cardSelect = {id: true, title: true, developer: true, genre: true, releaseYear: true, coverUrl: true} satisfies Prisma.GameSelect;
const collectionInclude = {games: {orderBy: {position: "asc" as const}, include: {game: {select: cardSelect}}}} satisfies Prisma.CollectionInclude;
type FullCollection = Prisma.CollectionGetPayload<{include: typeof collectionInclude}>;
function collectionDto(record: FullCollection, detail: boolean) {
  const {games: entries, ...collection} = record;
  const games = entries.map(entry => entry.game);
  return {...collection, gameCount: games.length, previewGames: games.slice(0, 3), ...(detail ? {games} : {})};
}
async function checkGames(tx: Prisma.TransactionClient, ids: string[]) {
  if (await tx.game.count({where: {id: {in: ids}}}) !== ids.length) {
    throw new HttpError(400, "VALIDATION_ERROR", "Одна из выбранных игр не существует", {gameIds: "Проверьте выбранные игры"});
  }
}

export function createApp(db: PrismaClient, editorToken: string, uploadDirectory = process.env.UPLOAD_DIR ?? fileURLToPath(new URL("../../../.local/uploads/", import.meta.url))) {
  if (!editorToken.trim()) throw new Error("EDITOR_TOKEN is required");
  if (!isAbsolute(uploadDirectory)) throw new Error("UPLOAD_DIR must be an absolute path");
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {res.setHeader("Cache-Control", "no-store"); next();});
  const authorize: RequestHandler = (req, _res, next) => {
    const provided = Buffer.from(req.get("Authorization") ?? "");
    const expected = Buffer.from(`Bearer ${editorToken}`);
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      next(new HttpError(401, "UNAUTHORIZED", "Введите действующий ключ редактора"));
      return;
    }
    next();
  };
  app.post("/api/uploads", authorize, express.raw({type: () => true, limit: "8mb"}), async (req, res) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(req.get("Content-Type")?.split(";")[0].trim().toLowerCase() ?? "")) {
      throw new HttpError(415, "UNSUPPORTED_IMAGE", "Выберите изображение JPG, PNG или WebP");
    }
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, "INVALID_IMAGE", "Выберите изображение");
    let image: Buffer;
    try {
      const source = sharp(req.body, {limitInputPixels: 20_000_000, animated: false});
      const metadata = await source.metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format ?? "")) throw new Error("Unsupported format");
      image = await source.rotate().resize({width: 1600, height: 1600, fit: "inside", withoutEnlargement: true}).webp({quality: 85}).toBuffer();
    } catch {
      throw new HttpError(400, "INVALID_IMAGE", "Не удалось прочитать изображение. Выберите JPG, PNG или WebP размером до 8 МБ и 20 мегапикселей");
    }
    const filename = `${randomUUID()}.webp`;
    await mkdir(uploadDirectory, {recursive: true});
    await writeFile(join(uploadDirectory, filename), image, {flag: "wx", mode: 0o644});
    res.status(201).location(`/uploads/${filename}`).json({data: {url: `/uploads/${filename}`}});
  });
  app.get("/uploads/:filename", (req, res, next) => {
    const filename = req.params.filename;
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.webp$/.test(filename)) {next(notFound()); return;}
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.sendFile(filename, {root: uploadDirectory, dotfiles: "deny"}, error => {
      if (error) next("status" in error && error.status === 404 ? notFound() : error);
    });
  });
  app.use(express.json({limit: "64kb"}));
  app.get("/api/health", async (_req, res) => {
    try {await db.$queryRaw`SELECT 1`; res.json({data: {status: "ok"}});}
    catch {res.status(503).json({error: {code: "UNAVAILABLE", message: "База данных недоступна"}});}
  });
  app.get("/api/editor/session", authorize, (_req, res) => {res.status(204).end();});
  app.use("/api", (req, res, next) => {
    if (["POST", "PATCH", "DELETE"].includes(req.method)) authorize(req, res, next);
    else next();
  });

  app.get("/api/games", async (req, res) => {
    const query = gameQuery.parse(req.query);
    const where: Prisma.GameWhereInput = {
      ...(query.q ? {title: {contains: query.q, mode: "insensitive"}} : {}),
      ...(query.genre ? {genre: query.genre} : {}),
      ...(query.developer ? {developer: query.developer} : {})
    };
    const [data, facets] = await db.$transaction([
      db.game.findMany({where, select: cardSelect, orderBy: query.sort === "newest" ? [{releaseYear: "desc"}, {id: "asc"}] : [{title: "asc"}, {id: "asc"}]}),
      db.game.findMany({select: {genre: true, developer: true}})
    ]);
    res.json({data, meta: {total: data.length, genres: [...new Set(facets.map(game => game.genre))].sort(), developers: [...new Set(facets.map(game => game.developer))].sort()}});
  });
  app.get("/api/games/:id", async (req, res) => {
    const game = await db.game.findUnique({where: {id: uuid.parse(req.params.id)}, include: {
      review: {include: {game: {select: {id: true, title: true}}}},
      collections: {include: {collection: {select: {id: true, title: true}}}, orderBy: {collectionId: "asc"}}
    }});
    if (!game) throw notFound();
    res.json({data: {...game, collections: game.collections.map(entry => entry.collection)}});
  });
  app.post("/api/games", async (req, res) => {
    const game = await db.game.create({data: gameSchema.parse(req.body)});
    res.location(`/api/games/${game.id}`).status(201).json({data: game});
  });
  app.patch("/api/games/:id", async (req, res) => {
    res.json({data: await db.game.update({where: {id: uuid.parse(req.params.id)}, data: gamePatch.parse(req.body)})});
  });
  app.delete("/api/games/:id", async (req, res) => {
    const id = uuid.parse(req.params.id);
    await db.$transaction(async tx => {
      const entries = await tx.collectionGame.findMany({where: {gameId: id}, select: {collectionId: true}});
      await tx.collectionGame.deleteMany({where: {gameId: id}});
      await tx.game.delete({where: {id}});
      for (const {collectionId} of entries) {
        const remaining = await tx.collectionGame.findMany({where: {collectionId}, orderBy: {position: "asc"}});
        for (const [position, entry] of remaining.entries()) {
          if (position !== entry.position) await tx.collectionGame.update({where: {collectionId_gameId: {collectionId, gameId: entry.gameId}}, data: {position}});
        }
      }
    }, {isolationLevel: Prisma.TransactionIsolationLevel.Serializable});
    res.status(204).end();
  });

  const reviewInclude = {game: {select: {id: true, title: true}}};
  app.get("/api/reviews", async (_req, res) => {
    res.json({data: await db.review.findMany({include: reviewInclude, orderBy: [{title: "asc"}, {id: "asc"}]})});
  });
  app.get("/api/reviews/:id", async (req, res) => {
    const review = await db.review.findUnique({where: {id: uuid.parse(req.params.id)}, include: reviewInclude});
    if (!review) throw notFound();
    res.json({data: review});
  });
  app.post("/api/reviews", async (req, res) => {
    const input = reviewSchema.parse(req.body);
    const review = await db.$transaction(async tx => {
      if (!await tx.game.findUnique({where: {id: input.gameId}, select: {id: true}})) {
        throw new HttpError(400, "VALIDATION_ERROR", "Выбранная игра не существует", {gameId: "Выберите существующую игру"});
      }
      return tx.review.create({data: input, include: reviewInclude});
    });
    res.location(`/api/reviews/${review.id}`).status(201).json({data: review});
  });
  app.patch("/api/reviews/:id", async (req, res) => {
    res.json({data: await db.review.update({where: {id: uuid.parse(req.params.id)}, data: reviewPatch.parse(req.body), include: reviewInclude})});
  });
  app.delete("/api/reviews/:id", async (req, res) => {
    await db.review.delete({where: {id: uuid.parse(req.params.id)}});
    res.status(204).end();
  });

  app.get("/api/collections", async (_req, res) => {
    const records = await db.collection.findMany({include: collectionInclude, orderBy: [{createdAt: "asc"}, {id: "asc"}]});
    res.json({data: records.map(record => collectionDto(record, false))});
  });
  app.get("/api/collections/:id", async (req, res) => {
    const record = await db.collection.findUnique({where: {id: uuid.parse(req.params.id)}, include: collectionInclude});
    if (!record) throw notFound();
    res.json({data: collectionDto(record, true)});
  });
  app.post("/api/collections", async (req, res) => {
    const {gameIds, ...input} = collectionSchema.parse(req.body);
    const record = await db.$transaction(async tx => {
      await checkGames(tx, gameIds);
      return tx.collection.create({data: {...input, games: {create: gameIds.map((gameId, position) => ({gameId, position}))}}, include: collectionInclude});
    }, {isolationLevel: Prisma.TransactionIsolationLevel.Serializable});
    res.location(`/api/collections/${record.id}`).status(201).json({data: collectionDto(record, true)});
  });
  app.patch("/api/collections/:id", async (req, res) => {
    const id = uuid.parse(req.params.id);
    const {gameIds, ...input} = collectionPatch.parse(req.body);
    const record = await db.$transaction(async tx => {
      if (!await tx.collection.findUnique({where: {id}, select: {id: true}})) throw notFound();
      if (gameIds) {
        await checkGames(tx, gameIds);
        await tx.collectionGame.deleteMany({where: {collectionId: id}});
      }
      return tx.collection.update({where: {id}, data: {...input, ...(gameIds ? {games: {create: gameIds.map((gameId, position) => ({gameId, position}))}} : {})}, include: collectionInclude});
    }, {isolationLevel: Prisma.TransactionIsolationLevel.Serializable});
    res.json({data: collectionDto(record, true)});
  });
  app.delete("/api/collections/:id", async (req, res) => {
    await db.collection.delete({where: {id: uuid.parse(req.params.id)}});
    res.status(204).end();
  });

  app.use((_req, _res, next) => {next(notFound());});
  const errors: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
    if (error instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
      res.status(400).json({error: {code: "VALIDATION_ERROR", message: "Проверьте введённые данные", fields}});
      return;
    }
    if (error instanceof HttpError) {
      res.status(error.status).json({error: {code: error.code, message: error.message, ...(error.fields ? {fields: error.fields} : {})}});
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {res.status(404).json({error: {code: "NOT_FOUND", message: "Запись не найдена"}}); return;}
      if (["P2002", "P2034"].includes(error.code)) {res.status(409).json({error: {code: "CONFLICT", message: "Обзор уже существует или запись изменена одновременно. Обновите данные и повторите."}}); return;}
      if (error.code === "P2003") {res.status(400).json({error: {code: "VALIDATION_ERROR", message: "Связанная игра не существует", fields: {gameIds: "Проверьте выбранные игры", gameId: "Выберите существующую игру"}}}); return;}
      if (["P1001", "P1002", "P1017"].includes(error.code)) {res.status(503).json({error: {code: "UNAVAILABLE", message: "База данных недоступна"}}); return;}
    }
    if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.too.large") {
      res.status(413).json({error: {code: "PAYLOAD_TOO_LARGE", message: "Файл слишком большой. Максимальный размер обложки — 8 МБ"}});
      return;
    }
    if (error instanceof SyntaxError || (typeof error === "object" && error !== null && "type" in error && error.type === "entity.parse.failed")) {
      res.status(400).json({error: {code: "VALIDATION_ERROR", message: "Некорректный JSON или слишком большой запрос"}});
      return;
    }
    res.status(500).json({error: {code: "INTERNAL_ERROR", message: "Не удалось выполнить запрос"}});
  };
  app.use(errors);
  return app;
}
