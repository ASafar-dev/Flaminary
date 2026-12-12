import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Router } from "express";
import { ApiError, parseInput } from "./errors.js";
import { emptyQuerySchema, idSchema, loginSchema, registerSchema } from "./schemas.js";

export const publicUserSelect = { id: true, name: true, email: true };

export function signToken(userId, config) {
  return jwt.sign({ type: "access" }, config.jwtSecret, {
    algorithm: "HS256", subject: userId, expiresIn: config.jwtExpiresIn,
    issuer: config.jwtIssuer, audience: config.jwtAudience,
  });
}

export function requireAuth(prisma, config) {
  return async (request, response, next) => {
    const match = /^Bearer ([^\s]+)$/i.exec(request.get("authorization") || "");
    if (!match) throw new ApiError(401, "AUTH_REQUIRED", "Sign in to continue.");
    let claims;
    try {
      claims = jwt.verify(match[1], config.jwtSecret, {
        algorithms: ["HS256"], issuer: config.jwtIssuer, audience: config.jwtAudience, maxAge: "1h",
      });
      if (typeof claims !== "object" || claims.type !== "access" || !Number.isInteger(claims.exp) || !Number.isInteger(claims.iat) || !idSchema.safeParse({ id: claims.sub }).success) throw new Error("Invalid access claims");
    } catch {
      throw new ApiError(401, "AUTH_INVALID", "Your session has expired or is invalid. Sign in again.");
    }
    const user = await prisma.user.findUnique({ where: { id: claims.sub }, select: publicUserSelect });
    if (!user) throw new ApiError(401, "AUTH_INVALID", "Your session has expired or is invalid. Sign in again.");
    request.user = user;
    next();
  };
}

export function authRoutes(prisma, config) {
  const router = Router();
  const dummyHash = bcrypt.hashSync("not-a-real-account-password", 12);

  router.post("/register", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const values = parseInput(registerSchema, request.body);
    const passwordHash = await bcrypt.hash(values.password, 12);
    let user;
    try {
      user = await prisma.user.create({ data: { name: values.name, email: values.email, passwordHash }, select: publicUserSelect });
    } catch (error) {
      if (error.code === "P2002") throw new ApiError(409, "EMAIL_IN_USE", "An account already uses this email address.", { email: "Use a different email address." });
      throw error;
    }
    response.status(201).json({ data: { user, token: signToken(user.id, config) } });
  });

  router.post("/login", async (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    const values = parseInput(loginSchema, request.body);
    const storedUser = await prisma.user.findUnique({ where: { email: values.email } });
    const matches = await bcrypt.compare(values.password, storedUser?.passwordHash || dummyHash);
    if (!storedUser || !matches) throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    const user = { id: storedUser.id, name: storedUser.name, email: storedUser.email };
    response.json({ data: { user, token: signToken(user.id, config) } });
  });

  router.get("/me", requireAuth(prisma, config), (request, response) => {
    parseInput(emptyQuerySchema, request.query);
    response.json({ data: { user: request.user } });
  });
  return router;
}
