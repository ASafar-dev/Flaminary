import "dotenv/config";
import * as z from "zod";

const configSchema = z.object({
  databaseUrl: z.url().refine((value) => ["postgresql:", "postgres:"].includes(new URL(value).protocol), "Use a PostgreSQL connection URL."),
  jwtSecret: z.string().min(32).refine((value) => !value.startsWith("replace-"), "Set a random JWT secret."),
  port: z.coerce.number().int().min(1).max(65535),
  host: z.string().min(1),
  allowedOrigins: z.array(z.url()),
});

export function getConfig(environment = process.env) {
  const result = configSchema.safeParse({
    databaseUrl: environment.DATABASE_URL,
    jwtSecret: environment.JWT_SECRET,
    port: environment.PORT || 3001,
    host: environment.HOST || "0.0.0.0",
    allowedOrigins: (environment.CORS_ORIGINS || "http://localhost:8081,http://127.0.0.1:8081").split(",").map((origin) => origin.trim()).filter(Boolean),
  });
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid backend configuration: ${fields}. Check backend/.env.`);
  }
  return { ...result.data, jwtIssuer: "flaminary-api", jwtAudience: "flaminary-mobile", jwtExpiresIn: "1h" };
}
