import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "dotenv";

/** Load the workspace environment for package-local dev and built server commands. */
const candidates = [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "../../.env"),
];
const workspaceEnv = candidates.find((candidate) => existsSync(candidate));
const isVitest = process.env.VITEST === "true";
if (workspaceEnv) config({ path: workspaceEnv, quiet: true, override: !isVitest });

// Keep development defaults from the workspace .env from leaking into Vitest
// workers. In particular, the legacy SSE simulator is intentionally test-only.
if (isVitest) process.env.NODE_ENV = "test";
