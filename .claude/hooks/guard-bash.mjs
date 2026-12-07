#!/usr/bin/env node
// PreToolUse hook za Bash: dodatna varovalka poleg permissions v settings.json.
// Blokira nevarne ukaze in dostop do skrivnosti tudi, ko bi jih prefiksna pravila zgrešila
// (npr. "cd x && rm -rf y" ali "cat backend/.env").
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const command = String(input.tool_input?.command ?? "");

const rules = [
  [/\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force|--force\s+--recursive)\b/, "rekurzivno brisanje (rm -rf)"],
  [/\bgit\s+push\b.*(\s--force\b|\s-f\b|\s--force-with-lease\b|\s\+\S)/, "git push --force"],
  [/\bgit\s+reset\s+--hard\b/, "git reset --hard"],
  [/\bgit\s+clean\s+-[a-zA-Z]*f/, "git clean -f"],
  [/\bgit\s+push\b.*\b(origin|upstream)\s+main\b/, "neposreden push na main (uporabi PR)"],
  [/\bprisma\s+migrate\s+reset\b|--force-reset\b|\bprisma\s+db\s+push\b.*--accept-data-loss/, "ukaz Prisma, ki briše podatke"],
  [/\bdocker\s+(compose\s+down\s+.*-v\b|volume\s+rm\b|system\s+prune\b)/, "brisanje Docker volumnov/podatkov"],
  [/(^|[\s"'\/=<])\.env(\.[\w.-]+)?(?![\w.-])/, "dostop do .env (skrivnosti)"],
  [/\.(pem|key)\b|id_rsa|id_ed25519/, "dostop do zasebnih ključev"],
  [/\b(printenv|env)\s*($|\|)|\bset\s*$/, "izpis okoljskih spremenljivk"],
];

for (const [pattern, reason] of rules) {
  if (pattern.test(command)) {
    console.error(`[guard] Ukaz blokiran: ${reason}. Če je res potreben, naj ga uporabnik izvede ročno ali izrecno potrdi.`);
    process.exit(2);
  }
}
process.exit(0);
