import "../src/env.js";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";
import { createApp } from "../src/app.js";

test("real Express and PostgreSQL: CRUD, validation, ordering and atomicity", async () => {
  const db = new PrismaClient();
  const token = randomBytes(32).toString("hex");
  const uploadDirectory = await mkdtemp(join(tmpdir(), "gameshelf-api-"));
  const server = createApp(db, token, uploadDirectory).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  const gameIds: string[] = [];
  let collectionId: string | undefined;
  async function request(path: string, method = "GET", body?: unknown, auth = true) {
    const response = await fetch(`${origin}/api/${path}`, {method, headers: {
      ...(auth ? {Authorization: `Bearer ${token}`} : {}), ...(body !== undefined ? {"Content-Type": "application/json"} : {})
    }, body: body !== undefined ? JSON.stringify(body) : undefined});
    return {status: response.status, location: response.headers.get("location"), json: response.status === 204 ? null : await response.json()};
  }
  try {
    assert.equal((await request("health")).status, 200);
    assert.equal((await request("editor/session")).status, 204);
    assert.equal((await request("editor/session", "GET", undefined, false)).status, 401);
    assert.equal((await request("games", "POST", {}, false)).status, 401);
    assert.equal((await request("games/not-a-uuid")).status, 400);
    assert.equal((await request(`games/${randomUUID()}`)).status, 404);
    assert.equal((await request("games?sort=invalid")).status, 400);
    assert.equal((await request("games?q=" + "x".repeat(121))).status, 400);
    const malformed = await fetch(`${origin}/api/games`, {method: "POST", headers: {Authorization: `Bearer ${token}`, "Content-Type": "application/json"}, body: "{"});
    assert.equal(malformed.status, 400);
    const base = {title: `API test ${randomUUID()}`, developer: "API test developer", genre: "Головоломка", releaseYear: 2020, description: "Описание тестовой игры", coverUrl: null};
    assert.equal((await request("games", "POST", {...base, unexpected: true})).status, 400);
    assert.equal((await request("games", "POST", {...base, releaseYear: "2020"})).status, 400);
    assert.equal((await request("games", "POST", {...base, coverUrl: "/images/games/../private.svg"})).status, 400);
    for (let i = 0; i < 2; i++) {
      const created = await request("games", "POST", {...base, title: ` ${base.title} ${i} `, releaseYear: 2020 + i});
      assert.equal(created.status, 201);
      assert.equal(created.json.data.title, `${base.title} ${i}`);
      assert.equal(created.location, `/api/games/${created.json.data.id}`);
      gameIds.push(created.json.data.id);
    }
    const filtered = await request(`games?q=${encodeURIComponent(base.title.toUpperCase())}&genre=${encodeURIComponent(base.genre)}&developer=${encodeURIComponent(base.developer)}&sort=newest`);
    assert.equal(filtered.json.meta.total, 2);
    assert.deepEqual(filtered.json.data.map((game: {id: string}) => game.id), [...gameIds].reverse());
    assert(filtered.json.meta.developers.includes(base.developer));
    const none = await request(`games?q=${randomUUID()}`);
    assert.deepEqual(none.json.data, []);
    assert(none.json.meta.genres.includes("Головоломка"));
    assert.equal((await request(`games/${gameIds[0]}`, "PATCH", {})).status, 400);
    assert.equal((await request(`games/${gameIds[0]}`, "PATCH", {description: " Изменено "})).json.data.description, "Изменено");

    assert.equal((await request("reviews", "POST", {gameId: randomUUID(), title: "Обзор", body: "Текст"})).status, 400);
    const review = await request("reviews", "POST", {gameId: gameIds[0], title: "Обзор", body: "Текст"});
    assert.equal(review.status, 201);
    assert.equal(review.json.data.game.id, gameIds[0]);
    assert.equal((await request("reviews", "POST", {gameId: gameIds[0], title: "Дубликат", body: "Текст"})).status, 409);
    assert.equal((await request(`reviews/${review.json.data.id}`, "PATCH", {gameId: gameIds[1]})).status, 400);
    assert.equal((await request(`reviews/${review.json.data.id}`, "PATCH", {title: "Новый обзор"})).json.data.title, "Новый обзор");
    assert.equal((await request(`reviews/${review.json.data.id}`)).status, 200);
    assert((await request("reviews")).json.data.some((item: {id: string}) => item.id === review.json.data.id));
    assert.equal((await request(`games/${gameIds[0]}`)).json.data.review.title, "Новый обзор");

    const collection = await request("collections", "POST", {title: "Тестовая подборка", description: "Описание", gameIds});
    assert.equal(collection.status, 201);
    collectionId = collection.json.data.id;
    assert.deepEqual(collection.json.data.games.map((game: {id: string}) => game.id), gameIds);
    for (const invalid of [[gameIds[0], randomUUID()], [gameIds[0], gameIds[0]]]) {
      assert.equal((await request(`collections/${collectionId}`, "PATCH", {title: "Не должно сохраниться", gameIds: invalid})).status, 400);
      const current = (await request(`collections/${collectionId}`)).json.data;
      assert.equal(current.title, "Тестовая подборка");
      assert.deepEqual(current.games.map((game: {id: string}) => game.id), gameIds);
    }
    const cleared = await request(`collections/${collectionId}`, "PATCH", {gameIds: []});
    assert.equal(cleared.status, 200);
    assert.deepEqual(cleared.json.data.games, []);
    assert.deepEqual((await request(`collections/${collectionId}`, "PATCH", {gameIds: [...gameIds].reverse()})).json.data.games.map((game: {id: string}) => game.id), [...gameIds].reverse());
    assert((await request("collections")).json.data.some((item: {id: string}) => item.id === collectionId));
    assert((await request(`games/${gameIds[0]}`)).json.data.collections.some((item: {id: string}) => item.id === collectionId));
    await db.$disconnect();
    assert.equal((await request(`games/${gameIds[0]}`)).json.data.description, "Изменено");

    for (const resource of ["games", "reviews", "collections"]) {
      assert.equal((await request(`${resource}/${gameIds[0]}`, "DELETE", undefined, false)).status, 401);
      const wrongKey = await fetch(`${origin}/api/${resource}/${gameIds[0]}`, {method: "DELETE", headers: {Authorization: "Bearer wrong"}});
      assert.equal(wrongKey.status, 401);
      assert.equal((await request(`${resource}/not-a-uuid`, "DELETE")).status, 400);
      assert.equal((await request(`${resource}/${randomUUID()}`, "DELETE")).status, 404);
    }
    assert.equal((await request(`reviews/${review.json.data.id}`, "DELETE")).status, 204);
    assert.equal((await request(`reviews/${review.json.data.id}`)).status, 404);
    assert.equal((await request(`games/${gameIds[0]}`)).json.data.review, null);
    const replacement = await request("reviews", "POST", {gameId: gameIds[0], title: "Удаляемый обзор", body: "Текст"});
    assert.equal(replacement.status, 201);
    assert.equal((await request(`games/${gameIds[0]}`, "DELETE")).status, 204);
    assert.equal((await request(`games/${gameIds[0]}`)).status, 404);
    assert.equal((await request(`reviews/${replacement.json.data.id}`)).status, 404);
    assert.equal((await request(`games/${gameIds[0]}`, "DELETE")).status, 404);
    const afterDelete = (await request(`collections/${collectionId}`)).json.data;
    assert.deepEqual(afterDelete.games.map((game: {id: string}) => game.id), [gameIds[1]]);
    assert.equal(afterDelete.gameCount, 1);
    assert.equal((await db.collectionGame.findFirstOrThrow({where: {collectionId}})).position, 0);
    assert.equal((await request(`games/${gameIds[1]}`, "DELETE")).status, 204);
    assert.deepEqual((await request(`collections/${collectionId}`)).json.data.games, []);
    assert.equal((await request(`collections/${collectionId}`, "DELETE")).status, 204);
    assert.equal((await request(`collections/${collectionId}`)).status, 404);
    const emptyCollection = await request("collections", "POST", {title: "Пустая подборка", description: "Описание", gameIds: []});
    assert.equal(emptyCollection.status, 201);
    collectionId = emptyCollection.json.data.id;
    assert.equal((await request(`collections/${collectionId}`, "DELETE")).status, 204);

    const upload = (body: Buffer, type = "image/png", auth = true) => fetch(`${origin}/api/uploads`, {method: "POST", headers: {"Content-Type": type, ...(auth ? {Authorization: `Bearer ${token}`} : {})}, body: new Uint8Array(body)});
    const picture = await sharp({create: {width: 2000, height: 1000, channels: 3, background: "#88aa66"}}).png().toBuffer();
    assert.equal((await upload(picture, "image/png", false)).status, 401);
    assert.equal((await fetch(`${origin}/api/uploads`, {method: "POST", headers: {"Content-Type": "image/png", Authorization: "Bearer wrong"}, body: new Uint8Array(picture)})).status, 401);
    assert.equal((await upload(Buffer.alloc(0))).status, 400);
    assert.equal((await upload(picture, "text/plain")).status, 415);
    assert.equal((await upload(Buffer.from("invalid image"))).status, 400);
    assert.equal((await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'))).status, 400);
    assert.equal((await upload(Buffer.alloc(8 * 1024 * 1024 + 1))).status, 413);
    for (const [type, image] of [["image/png", picture], ["image/jpeg", await sharp(picture).jpeg().toBuffer()], ["image/webp", await sharp(picture).webp().toBuffer()]] as const) {
      const uploaded = await upload(image, type);
      assert.equal(uploaded.status, 201);
      const url = (await uploaded.json()).data.url as string;
      assert.match(url, /^\/uploads\/[a-f0-9-]{36}\.webp$/);
      const publicImage = await fetch(`${origin}${url}`);
      assert.equal(publicImage.status, 200);
      assert.equal(publicImage.headers.get("content-type"), "image/webp");
      assert.equal(publicImage.headers.get("x-content-type-options"), "nosniff");
      const metadata = await sharp(Buffer.from(await publicImage.arrayBuffer())).metadata();
      assert.equal(metadata.format, "webp");
      assert.equal(metadata.width, 1600);
      assert.equal(metadata.height, 800);
      assert.equal(metadata.exif, undefined);
      const withCover = await request("games", "POST", {...base, coverUrl: url});
      assert.equal(withCover.status, 201);
      gameIds.push(withCover.json.data.id);
      assert.equal((await request(`games/${withCover.json.data.id}`)).json.data.coverUrl, url);
    }
    assert.equal((await fetch(`${origin}/uploads/${randomUUID()}.webp`)).status, 404);
    assert.equal((await fetch(`${origin}/uploads/.env`)).status, 404);
    assert.equal((await fetch(`${origin}/uploads/not-an-image.svg`)).status, 404);
    const savedCollection = await request("collections", "POST", {title: "Удаляем только подборку", description: "Описание", gameIds: [gameIds[2]]});
    assert.equal(savedCollection.status, 201);
    collectionId = savedCollection.json.data.id;
    assert.equal((await request(`collections/${collectionId}`, "DELETE")).status, 204);
    assert.equal((await request(`games/${gameIds[2]}`)).status, 200);
    assert.equal(await db.collectionGame.count({where: {collectionId}}), 0);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (collectionId) await db.collection.deleteMany({where: {id: collectionId}});
    await db.review.deleteMany({where: {gameId: {in: gameIds}}});
    await db.game.deleteMany({where: {id: {in: gameIds}}});
    await db.$disconnect();
    await rm(uploadDirectory, {recursive: true, force: true});
  }
});
