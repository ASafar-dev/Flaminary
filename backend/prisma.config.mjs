import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Generation and validation do not connect to this placeholder database.
    url: process.env.DATABASE_URL || "postgresql://unused:unused@127.0.0.1:5432/flaminary",
  },
});
