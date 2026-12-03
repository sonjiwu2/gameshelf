import "../src/env.js";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const ids = Array.from({length: 6}, (_, index) => `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);
const games = [
  {title: "Celeste", developer: "Maddy Makes Games", genre: "Платформер", releaseYear: 2018, coverUrl: "/images/games/celeste.webp", description: "Помогите Мэдлин подняться на гору Селеста. Точные прыжки, неожиданные встречи и история о том, как принять себя."},
  {title: "Hades", developer: "Supergiant Games", genre: "Рогалик", releaseYear: 2020, coverUrl: "/images/games/hades.webp", description: "Загрей пытается выбраться из подземного царства. Каждая попытка приносит новые встречи, оружие и возможности."},
  {title: "Hollow Knight", developer: "Team Cherry", genre: "Метроидвания", releaseYear: 2017, coverUrl: "/images/games/hollow-knight.webp", description: "Исследуйте заброшенное королевство Халлоунест. Подземные тропы, таинственные жители и непростые сражения ждут маленького рыцаря."},
  {title: "Minecraft", developer: "Mojang Studios", genre: "Песочница", releaseYear: 2011, coverUrl: "/images/games/minecraft.webp", description: "Стройте, исследуйте и создавайте свой мир из блоков. От тихого дома у озера до большого приключения — правила выбираете вы."},
  {title: "Portal 2", developer: "Valve", genre: "Головоломка", releaseYear: 2011, coverUrl: "/images/games/portal-2.webp", description: "Решайте пространственные головоломки с помощью порталов в лабораториях Aperture Science. Логика и любопытство помогут найти выход."},
  {title: "Stardew Valley", developer: "ConcernedApe", genre: "Симулятор", releaseYear: 2016, coverUrl: "/images/games/stardew-valley.webp", description: "Восстановите старую ферму, познакомьтесь с жителями долины и найдите свой ритм среди полей, рыбалки и маленьких открытий."}
];

try {
  // Empty updates make repeated seeds safe for editorial changes, including collection membership.
  for (const [index, game] of games.entries()) await db.game.upsert({where: {id: ids[index]}, update: {}, create: {id: ids[index], ...game}});
  await db.review.upsert({where: {gameId: ids[1]}, update: {}, create: {
    id: "20000000-0000-4000-8000-000000000001", gameId: ids[1], title: "Почему стоит попробовать Hades",
    body: "Hades увлекает быстрыми боями и разнообразием оружия. Новые сочетания способностей делают каждую попытку немного другой.\n\nОсобенно приятно, что история продолжается даже после поражения. Игра подойдёт тем, кто любит осваивать механику и постепенно становиться лучше."
  }});
  const collections = [
    {id: "30000000-0000-4000-8000-000000000001", title: "Ещё одна попытка", description: "Игры, в которых после поражения хочется сразу попробовать снова.", gameIds: [ids[1], ids[2], ids[0]]},
    {id: "30000000-0000-4000-8000-000000000002", title: "Без спешки", description: "Стройте, исследуйте и отдыхайте в своём темпе.", gameIds: [ids[3], ids[5]]},
    {id: "30000000-0000-4000-8000-000000000003", title: "Красивые инди-игры", description: "Небольшие миры с узнаваемым стилем.", gameIds: [ids[0], ids[1], ids[2], ids[5]]}
  ];
  for (const {gameIds, ...collection} of collections) {
    await db.collection.upsert({where: {id: collection.id}, update: {}, create: {...collection, games: {create: gameIds.map((gameId, position) => ({gameId, position}))}}});
  }
  console.log("GameShelf demo data ready");
} finally {await db.$disconnect();}
