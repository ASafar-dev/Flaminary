import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.mts";

export function createPrisma(databaseUrl) {
  const url = new URL(databaseUrl);
  const schema = url.searchParams.get("schema") || "public";
  const adapter = new PrismaPg({ connectionString: databaseUrl, max: 5, connectionTimeoutMillis: 5000 }, { schema });
  return new PrismaClient({ adapter });
}
