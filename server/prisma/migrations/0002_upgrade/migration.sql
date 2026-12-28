-- DropForeignKey
ALTER TABLE "workout_sets" DROP CONSTRAINT "workout_sets_exerciseId_fkey";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "username" TEXT;

-- AlterTable
ALTER TABLE "workout_sessions" ADD COLUMN     "clientId" TEXT;

-- AlterTable
ALTER TABLE "workout_sets" ADD COLUMN     "effort" DOUBLE PRECISION,
ADD COLUMN     "exercise" JSONB,
ADD COLUMN     "repsInReserve" INTEGER,
ADD COLUMN     "setType" TEXT;

-- AlterTable
ALTER TABLE "runs" ADD COLUMN     "bests" JSONB,
ADD COLUMN     "clientId" TEXT,
ADD COLUMN     "routeName" TEXT,
ADD COLUMN     "shoe" TEXT,
ADD COLUMN     "simulated" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "run_route_points" ADD COLUMN     "altitude" DOUBLE PRECISION,
ADD COLUMN     "elapsedMs" INTEGER,
ADD COLUMN     "segment" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "yoyo_tests" ADD COLUMN     "clientId" TEXT;

-- CreateTable
CREATE TABLE "Session" (
    "digest" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "email" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("email","purpose")
);

-- CreateTable
CREATE TABLE "LibraryItem" (
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "LibraryItem_pkey" PRIMARY KEY ("userId","key")
);

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "workout_sessions_userId_clientId_key" ON "workout_sessions"("userId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "runs_userId_clientId_key" ON "runs"("userId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "yoyo_tests_userId_clientId_key" ON "yoyo_tests"("userId", "clientId");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibraryItem" ADD CONSTRAINT "LibraryItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


UPDATE "workout_sets" AS s SET "exercise" = jsonb_build_object('name', e.name, 'category', e.category, 'muscleGroup', e."muscleGroup") FROM "exercises" e WHERE e.id=s."exerciseId";
