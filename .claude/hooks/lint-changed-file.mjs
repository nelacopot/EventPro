#!/usr/bin/env node
// PostToolUse hook: po urejanju datoteke v frontend/ ali backend/ zažene ESLint (--fix)
// samo za to datoteko. Preostale napake vrne agentu (exit 2), da jih popravi.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const absolute = path.resolve(projectDir, filePath);
const relative = path.relative(projectDir, absolute).split(path.sep).join("/");

const match = relative.match(/^(frontend|backend)\/(.+)$/);
if (!match || !/\.(ts|tsx|js|jsx|mjs)$/.test(relative)) process.exit(0);
if (/(^|\/)(node_modules|dist|coverage|generated)\//.test(match[2])) process.exit(0);

const packageDir = path.join(projectDir, match[1]);
const eslintBin = path.join(packageDir, "node_modules", "eslint", "bin", "eslint.js");
if (!existsSync(eslintBin)) {
  console.error(`[lint hook] ESLint ni nameščen v ${match[1]}/ (zaženi npm ci). Preskočeno.`);
  process.exit(0);
}

const result = spawnSync(process.execPath, [eslintBin, "--fix", match[2]], {
  cwd: packageDir,
  encoding: "utf8",
});

if (result.status === 0) process.exit(0);

console.error(`[lint hook] ESLint je našel napake v ${relative}:\n${result.stdout}${result.stderr}`);
process.exit(2);
