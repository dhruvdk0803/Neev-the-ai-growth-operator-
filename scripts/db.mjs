// Embedded Postgres for local development (no Docker/local install needed).
// Production ignores this entirely — point DATABASE_URL at any Postgres.
//
//   node scripts/db.mjs start     keep a dev Postgres running on :5433
//   node scripts/db.mjs migrate   boot Postgres, run prisma migrate dev, stop
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(root, ".pgdata");
const PORT = 5433;
const DB_NAME = "neev";

export async function createCluster() {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: true,
    // Force UTF-8 — Windows initdb otherwise picks the ANSI codepage (e.g.
    // WIN1252), which rejects characters like "→" in generated content.
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });

  if (!existsSync(join(DATA_DIR, "PG_VERSION"))) {
    console.log("[db] initializing embedded Postgres cluster...");
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(DB_NAME);
    console.log(`[db] created database "${DB_NAME}"`);
  } catch {
    // already exists
  }
  console.log(`[db] Postgres ready on localhost:${PORT}/${DB_NAME}`);
  return pg;
}

function runNodeBin(script, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
      cwd: root,
      stdio: "inherit",
      env: process.env,
    });
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`exit ${code}`))
    );
  });
}

const command = process.argv[2];

if (command === "start") {
  const pg = await createCluster();
  const stop = async () => {
    console.log("\n[db] stopping...");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  console.log("[db] press Ctrl+C to stop");
} else if (command === "migrate") {
  const pg = await createCluster();
  try {
    await runNodeBin(join(root, "node_modules", "prisma", "build", "index.js"), [
      "migrate",
      "dev",
      ...process.argv.slice(3),
    ]);
  } finally {
    await pg.stop();
  }
} else if (command !== undefined) {
  console.error(`Unknown command: ${command}`);
  process.exit(1);
}
