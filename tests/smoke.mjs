import assert from "node:assert/strict";

const web = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");
const editor = (process.argv[3] || process.env.EDITOR_URL || "http://127.0.0.1:3002").replace(/\/$/, "");
const api = (process.env.API_BASE_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
const visibleText = html => html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
  .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

async function get(url, status = 200, options = {}) {
  const response = await fetch(url, {...options, signal: AbortSignal.timeout(15000)});
  assert.equal(response.status, status, `Unexpected status for ${new URL(url).pathname}`);
  return response;
}

const games = await (await get(`${api}/api/games`)).json();
assert(Array.isArray(games.data));
assert.equal(games.meta.total, games.data.length);
assert(games.data.length > 0, "Seed the verification database first");
const hades = games.data.find(game => game.title === "Hades");
assert(hades, "Hades demo record must exist");
const detail = (await (await get(`${api}/api/games/${hades.id}`)).json()).data;
assert(detail.review, "Hades demo review must exist");
const html = await (await get(`${web}/games/${hades.id}`)).text();
const text = visibleText(html);
for (const expected of [hades.title, hades.genre, hades.developer, detail.review.title]) {
  assert(text.includes(expected), `Missing visible server-rendered text: ${expected}`);
}
assert.match(html, /<h1\b[^>]*>Hades<\/h1>/);
assert(!html.includes(process.env.EDITOR_TOKEN || "__unused_token__"), "Server secret leaked into HTML");

const portal = await (await get(`${api}/api/games?q=Portal`)).json();
assert(portal.data.length && portal.data.every(game => game.title.toLowerCase().includes("portal")));
const query = new URLSearchParams({q: "Portal", genre: "Головоломка", developer: "Valve", sort: "newest"});
const filtered = await (await get(`${api}/api/games?${query}`)).json();
assert(filtered.data.every(game => game.genre === "Головоломка" && game.developer === "Valve"));
const noMatch = await (await get(`${api}/api/games?q=__no_matching_game_smoke__`)).json();
assert.equal(noMatch.data.length, 0);
assert(visibleText(await (await get(`${web}/games?q=__no_matching_game_smoke__`)).text()).includes("Игры не найдены"));

const collections = await (await get(`${api}/api/collections`)).json();
assert(collections.data.length > 0);
const collection = (await (await get(`${api}/api/collections/${collections.data[0].id}`)).json()).data;
assert.equal(collection.gameCount, collection.games.length);
assert.deepEqual(collection.previewGames.map(game => game.id), collection.games.slice(0, 3).map(game => game.id));
const collectionText = visibleText(await (await get(`${web}/collections/${collection.id}`)).text());
assert(collectionText.includes(collection.title));
for (const game of collection.games) assert(collectionText.includes(game.title));
assert(visibleText(await (await get(`${web}/collections`)).text()).includes(collection.title));
assert.notEqual(new URL(web).origin, new URL(editor).origin, "Public website and editor must have separate origins");
const catalogueHtml = await (await get(`${web}/games`)).text();
assert(!catalogueHtml.includes(`href="${editor}/admin"`), "Public catalogue must not show an editor entry");
const adminHtml = await (await get(`${editor}/admin/games`)).text();
assert(visibleText(adminHtml).includes("Вход в управление"));
assert(adminHtml.includes(`href="${web}/games"`), "Editor must link back to the public site");
assert(!adminHtml.includes(process.env.EDITOR_TOKEN || "__unused_token__"), "Editor key leaked into HTML");
await get(`${editor}/api/health`);
await get(`${editor}/api/editor/session`, 401);
await get(`${editor}/images/games/hades.webp`);
await get(`${api}/api/games/not-a-uuid`, 400);
await get(`${api}/api/games/00000000-0000-4000-8000-000000000000`, 404);
await get(`${web}/games/00000000-0000-4000-8000-000000000000`, 404);
if (process.env.EDITOR_TOKEN) {
  await get(`${editor}/api/editor/session`, 204, {headers: {Authorization: `Bearer ${process.env.EDITOR_TOKEN}`}});
}
console.log("HTTP smoke passed: visible SSR, catalogue, separate editor, navigation, covers and API proxy");
