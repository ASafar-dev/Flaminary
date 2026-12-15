import express from "express";
import cors from "cors";
import { authRoutes } from "./auth.js";
import { challengeRoutes } from "./challenges.js";
import { ApiError, errorHandler, parseInput } from "./errors.js";
import { emptyQuerySchema } from "./schemas.js";

export function createApp({ prisma, config, logger = console }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({
    origin(origin, done) {
      if (!origin || config.allowedOrigins.includes(origin)) return done(null, true);
      done(new ApiError(403, "ORIGIN_NOT_ALLOWED", "This request origin is not allowed."));
    },
    allowedHeaders: ["Authorization", "Content-Type"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }));
  app.use(express.json({ limit: "32kb" }));
  app.use((request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  app.get("/api/health", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    await prisma.$queryRaw`SELECT 1`;
    response.json({ data: { status: "ok" } });
  });
  app.use("/api/auth", authRoutes(prisma, config));
  app.use("/api/challenges", challengeRoutes(prisma, config));
  app.use((request, response, next) => next(new ApiError(404, "NOT_FOUND", "Endpoint not found.")));
  app.use(errorHandler(logger));
  return app;
}
