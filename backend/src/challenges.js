import { Router } from "express";
import { requireAuth } from "./auth.js";
import { ApiError, parseInput } from "./errors.js";
import { challengeSchema, completionSchema, emptyQuerySchema, idSchema, todayQuerySchema } from "./schemas.js";

export const publicChallengeSelect = {
  id: true, title: true, description: true, category: true, difficulty: true,
  kitPieces: true, restrictions: true, bpm: true, timeSignature: true, minutes: true,
  createdAt: true, completedAt: true, isCustom: true,
};

function notFound() {
  return new ApiError(404, "CHALLENGE_NOT_FOUND", "Challenge not found.");
}

async function getDailyChallenge(prisma, userId, date) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(async (transaction) => {
        const existing = await transaction.dailyAssignment.findUnique({
          where: { userId_date: { userId, date } },
          include: { challenge: { select: publicChallengeSelect } },
        });
        if (existing) return existing.challenge;
        const challenges = await transaction.challenge.findMany({
          where: { ownerId: userId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: { id: true },
        });
        if (challenges.length === 0) return null;
        const previous = await transaction.dailyAssignment.findFirst({
          where: { userId, date: { lt: date } }, orderBy: { date: "desc" }, select: { challengeId: true },
        });
        const choices = challenges.length > 1 ? challenges.filter((challenge) => challenge.id !== previous?.challengeId) : challenges;
        const dayNumber = Math.floor(new Date(`${date}T12:00:00.000Z`).getTime() / 86400000);
        const selected = choices[Math.abs(dayNumber) % choices.length];
        const assignment = await transaction.dailyAssignment.upsert({
          where: { userId_date: { userId, date } },
          create: { userId, date, challengeId: selected.id }, update: {},
          include: { challenge: { select: publicChallengeSelect } },
        });
        return assignment.challenge;
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      // Retry a concurrent assignment or deletion; ownership is also enforced by the foreign key.
      if (attempt < 2 && ["P2034", "P2002", "P2003"].includes(error.code)) continue;
      throw error;
    }
  }
}

export function challengeRoutes(prisma, config) {
  const router = Router();
  router.use(requireAuth(prisma, config));

  router.get("/", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const challenges = await prisma.challenge.findMany({
      where: { ownerId: request.user.id }, orderBy: [{ createdAt: "desc" }, { id: "asc" }], select: publicChallengeSelect,
    });
    response.json({ data: { challenges } });
  });

  // Keep the named endpoint before the dynamic UUID endpoint.
  router.get("/today", async (request, response) => {
    const { date } = parseInput(todayQuerySchema, request.query);
    const challenge = await getDailyChallenge(prisma, request.user.id, date);
    response.json({ data: { challenge, date } });
  });

  router.get("/:id", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const { id } = parseInput(idSchema, request.params);
    const challenge = await prisma.challenge.findFirst({ where: { id, ownerId: request.user.id }, select: publicChallengeSelect });
    if (!challenge) throw notFound();
    response.json({ data: { challenge } });
  });

  router.post("/", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const values = parseInput(challengeSchema, request.body);
    const challenge = await prisma.challenge.create({
      data: { ...values, ownerId: request.user.id, isCustom: true }, select: publicChallengeSelect,
    });
    response.status(201).json({ data: { challenge } });
  });

  router.put("/:id", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const { id } = parseInput(idSchema, request.params);
    const values = parseInput(challengeSchema, request.body);
    const challenge = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.challenge.updateMany({ where: { id, ownerId: request.user.id }, data: values });
      if (updated.count === 0) throw notFound();
      return transaction.challenge.findFirst({ where: { id, ownerId: request.user.id }, select: publicChallengeSelect });
    });
    response.json({ data: { challenge } });
  });

  router.patch("/:id/completion", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const { id } = parseInput(idSchema, request.params);
    const { completed } = parseInput(completionSchema, request.body);
    const challenge = await prisma.$transaction(async (transaction) => {
      await transaction.challenge.updateMany({
        where: { id, ownerId: request.user.id, ...(completed ? { completedAt: null } : {}) },
        data: { completedAt: completed ? new Date() : null },
      });
      const existing = await transaction.challenge.findFirst({ where: { id, ownerId: request.user.id }, select: publicChallengeSelect });
      if (!existing) throw notFound();
      return existing;
    });
    response.json({ data: { challenge } });
  });

  router.delete("/:id", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const { id } = parseInput(idSchema, request.params);
    const deleted = await prisma.challenge.deleteMany({ where: { id, ownerId: request.user.id } });
    if (deleted.count === 0) throw notFound();
    response.json({ data: { id } });
  });
  return router;
}
