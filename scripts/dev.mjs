// `npm run dev` — boots the embedded dev Postgres, then Next.js.
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createCluster } from "./db.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const pg = await createCluster();

const next = spawn(
  process.execPath,
  [join(root, "node_modules", "next", "dist", "bin", "next"), "dev"],
  { cwd: root, stdio: "inherit", env: process.env }
);

let shuttingDown = false;
async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  try {
    if (next.exitCode === null) next.kill();
    await pg.stop();
  } catch {
    // best effort
  }
  process.exit(code);
}

next.on("exit", (code) => shutdown(code ?? 0));
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
