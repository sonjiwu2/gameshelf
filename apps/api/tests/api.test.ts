import "../src/env.js";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";
import { createApp } from "../src/app.js";

test("real Express and PostgreSQL: CRUD, validation, ordering and atomicity", async () => {
  const db = new PrismaClient();
  const token = randomBytes(32).toString("hex");
  const server = createApp(db, token).listen(0, "127.0.0.1");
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
    for (const invalid of [[gameIds[0], randomUUID()], [gameIds[0], gameIds[0]], []]) {
      assert.equal((await request(`collections/${collectionId}`, "PATCH", {title: "Не должно сохраниться", gameIds: invalid})).status, 400);
      const current = (await request(`collections/${collectionId}`)).json.data;
      assert.equal(current.title, "Тестовая подборка");
      assert.deepEqual(current.games.map((game: {id: string}) => game.id), gameIds);
    }
    assert.deepEqual((await request(`collections/${collectionId}`, "PATCH", {gameIds: [...gameIds].reverse()})).json.data.games.map((game: {id: string}) => game.id), [...gameIds].reverse());
    assert((await request("collections")).json.data.some((item: {id: string}) => item.id === collectionId));
    assert((await request(`games/${gameIds[0]}`)).json.data.collections.some((item: {id: string}) => item.id === collectionId));
    await db.$disconnect();
    assert.equal((await request(`games/${gameIds[0]}`)).json.data.description, "Изменено");
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (collectionId) await db.collection.deleteMany({where: {id: collectionId}});
    await db.review.deleteMany({where: {gameId: {in: gameIds}}});
    await db.game.deleteMany({where: {id: {in: gameIds}}});
    await db.$disconnect();
  }
});
