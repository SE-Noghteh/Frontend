
import { spawnSync } from "node:child_process";
import { readdirSync, rmSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";

const root = process.cwd();
const output = resolve(root, "dist");

for (const name of [
  "SENTRY_AUTH_TOKEN",
  "SENTRY_ORG",
  "SENTRY_PROJECT",
]) {
  if (!process.env[name]) {
    console.error(`Missing ${name}. Set it in the local shell or deployment secrets, not VITE_ variables.`);
    process.exit(1);
  }
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32" && command === "pnpm",
  });

  if (result.error || result.status !== 0) {
    throw new Error("Sentry build command failed: " + command);
  }
}

function removeMaps(directory) {
  if (!existsSync(directory)) return;

  for (const entry of readdirSync(directory, {
    withFileTypes: true,
  })) {
    const file = join(directory, entry.name);

    if (entry.isDirectory()) {
      removeMaps(file);
    } else if (entry.isFile() && entry.name.endsWith(".map")) {
      rmSync(file);
    }
  }
}

try {
  run("pnpm", ["exec", "vite", "build", "--sourcemap", "hidden"]);

  run("pnpm", [
    "dlx",
    "--package=@sentry/cli@4.9.0",
    "sentry",
    "sourcemap",
    "inject",
    "dist",
  ]);

  run("pnpm", [
    "dlx",
    "--package=@sentry/cli@4.9.0",
    "sentry",
    "sourcemap",
    "upload",
    "dist",
  ]);

  console.log("Source maps uploaded. Deploy this exact dist build.");
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Sentry build failed."
  );

  process.exitCode = 1;
} finally {
  removeMaps(output);
}
