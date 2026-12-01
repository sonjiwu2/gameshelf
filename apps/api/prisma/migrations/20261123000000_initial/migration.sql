CREATE TABLE "Game" (
  "id" UUID NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "developer" VARCHAR(120) NOT NULL,
  "genre" VARCHAR(40) NOT NULL,
  "releaseYear" INTEGER NOT NULL,
  "description" VARCHAR(1500) NOT NULL,
  "coverUrl" VARCHAR(2048),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Review" (
  "id" UUID NOT NULL,
  "gameId" UUID NOT NULL,
  "title" VARCHAR(150) NOT NULL,
  "body" VARCHAR(6000) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Collection" (
  "id" UUID NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "description" VARCHAR(500) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CollectionGame" (
  "collectionId" UUID NOT NULL,
  "gameId" UUID NOT NULL,
  "position" INTEGER NOT NULL CHECK ("position" >= 0),
  CONSTRAINT "CollectionGame_pkey" PRIMARY KEY ("collectionId", "gameId")
);
CREATE UNIQUE INDEX "Review_gameId_key" ON "Review"("gameId");
CREATE UNIQUE INDEX "CollectionGame_collectionId_position_key" ON "CollectionGame"("collectionId", "position");
ALTER TABLE "Review" ADD CONSTRAINT "Review_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CollectionGame" ADD CONSTRAINT "CollectionGame_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CollectionGame" ADD CONSTRAINT "CollectionGame_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
