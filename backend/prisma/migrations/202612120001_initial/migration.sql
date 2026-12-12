CREATE TYPE "ChallengeCategory" AS ENUM ('Fill', 'Groove');
CREATE TYPE "ChallengeDifficulty" AS ENUM ('Beginner', 'Intermediate', 'Advanced');

CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "passwordHash" VARCHAR(60) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Challenge" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "title" VARCHAR(70) NOT NULL,
    "description" VARCHAR(600) NOT NULL,
    "category" "ChallengeCategory" NOT NULL,
    "difficulty" "ChallengeDifficulty" NOT NULL,
    "kitPieces" TEXT[] NOT NULL,
    "restrictions" VARCHAR(300) NOT NULL,
    "bpm" INTEGER NOT NULL,
    "timeSignature" VARCHAR(3) NOT NULL,
    "minutes" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMPTZ(3),
    "isCustom" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Challenge_bpm_check" CHECK ("bpm" BETWEEN 40 AND 240),
    CONSTRAINT "Challenge_minutes_check" CHECK ("minutes" BETWEEN 5 AND 45),
    CONSTRAINT "Challenge_timeSignature_check" CHECK ("timeSignature" IN ('4/4', '3/4', '6/8', '7/8')),
    CONSTRAINT "Challenge_kitPieces_check" CHECK (
        cardinality("kitPieces") BETWEEN 1 AND 7 AND
        "kitPieces" <@ ARRAY['kick', 'snare', 'rack-tom', 'floor-tom', 'hi-hat', 'ride', 'crash']::TEXT[]
    )
);

CREATE TABLE "DailyAssignment" (
    "userId" UUID NOT NULL,
    "date" VARCHAR(10) NOT NULL,
    "challengeId" UUID NOT NULL,
    CONSTRAINT "DailyAssignment_pkey" PRIMARY KEY ("userId", "date")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Challenge_id_ownerId_key" ON "Challenge"("id", "ownerId");
CREATE INDEX "Challenge_ownerId_createdAt_idx" ON "Challenge"("ownerId", "createdAt");
CREATE INDEX "DailyAssignment_challengeId_userId_idx" ON "DailyAssignment"("challengeId", "userId");

ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_ownerId_fkey"
    FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyAssignment" ADD CONSTRAINT "DailyAssignment_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyAssignment" ADD CONSTRAINT "DailyAssignment_challengeId_userId_fkey"
    FOREIGN KEY ("challengeId", "userId") REFERENCES "Challenge"("id", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;
