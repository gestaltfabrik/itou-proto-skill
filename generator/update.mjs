// generator/update.mjs
// Mode UPDATE : détecte une évolution amont (SHA des chemins surveillés), met à jour
// lastCheckedAt, et SI évolution réelle → régénère le catalogue (build-catalog, qui
// réécrit le manifeste avec les nouveaux SHA/version et lastUpdatedAt).
// La validation reste un geste humain (merge de PR) : ce script régénère, il ne publie pas.
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { localWatched, localVersion, remoteWatched, detect } from "./check-update.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const SRC = process.env.ITOU_SRC || resolve(repoRoot, "../itou-theme");
const manifestPath = resolve(repoRoot, "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const remote = process.argv.includes("--remote");
const now = new Date().toISOString();

const versionNow = localVersion(SRC);
let watchedNow;
try {
  watchedNow = remote ? await remoteWatched("gip-inclusion", "itou-theme") : localWatched(SRC);
} catch (e) {
  console.error("⚠ détection réseau impossible (" + e.message + ") → lancer sur le poste/CI.");
  process.exit(2);
}

const d = detect(manifest, watchedNow, versionNow);

// On note toujours la date de dernier check
manifest.lastCheckedAt = now;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

if (!d.changed) {
  console.log("✓ À jour : rien à régénérer (lastCheckedAt mis à jour).");
  process.exit(0);
}

console.log("⟳ Évolution détectée → régénération du catalogue…");
if (d.versionChanged) console.log(`   version ${d.versionFrom} → ${d.versionTo}`);
for (const c of d.changes) console.log(`   ${c.path} : ${String(c.from).slice(0, 7)} → ${String(c.to).slice(0, 7)}`);
execSync("node generator/build-catalog.mjs", { cwd: repoRoot, stdio: "inherit" });
console.log("\n✓ Catalogue régénéré, manifeste mis à jour (lastUpdatedAt). En CI : ouvrir une PR pour validation humaine.");
