import { getConfig } from "./config.js";
import { createPrisma } from "./db.js";
import { createApp } from "./app.js";

async function start() {
  const config = getConfig();
  const prisma = createPrisma(config.databaseUrl);
  await prisma.$connect();
  const app = createApp({ prisma, config });
  const server = app.listen(config.port, config.host, () => {
    console.log(`Flaminary API is listening on port ${config.port}.`);
  });
  async function shutdown() {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch(() => {
  console.error("The API did not start. Check backend/.env and the PostgreSQL connection.");
  process.exitCode = 1;
});
