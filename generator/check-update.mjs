// generator/check-update.mjs
// Détection de mise à jour amont, par SHA des chemins surveillés, pas par date.
// Deux modes : local (compare le clone itou-theme au manifeste, hors-ligne) et
// remote (--remote : interroge l'API GitHub ; nécessite le réseau → poste/CI).
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";

export const WATCHED = ["src/stylesheets", "src/stories"];

export function localWatched(SRC, paths = WATCHED) {
  const out = {};
  for (const p of paths) {
    try { out[p] = execSync(`git log -1 --format=%H -- ${p}`, { cwd: SRC }).toString().trim() || null; }
    catch { out[p] = null; }
  }
  return out;
}
export function localVersion(SRC) {
  try { return JSON.parse(readFileSync(join(SRC, "package.json"), "utf8")).version; } catch { return null; }
}
export async function remoteWatched(owner, repo, paths = WATCHED, branch = "main") {
  const out = {};
  for (const p of paths) {
    const url = `https://api.github.com/repos/${owner}/${repo}/commits?path=${encodeURIComponent(p)}&sha=${branch}&per_page=1`;
    const r = await fetch(url, { headers: { Accept: "application/vnd.github+json", "User-Agent": "itou-proto-skill" } });
    if (!r.ok) throw new Error(`API GitHub ${r.status} sur ${p}`);
    const j = await r.json();
    out[p] = Array.isArray(j) && j[0] ? j[0].sha : null;
  }
  return out;
}
export function detect(manifest, watchedNow, versionNow) {
  const prev = manifest.watched || {};
  const changes = [];
  for (const p of Object.keys(watchedNow)) {
    if (watchedNow[p] && prev[p] !== watchedNow[p]) changes.push({ path: p, from: prev[p] || "(inconnu)", to: watchedNow[p] });
  }
  const versionChanged = !!(versionNow && manifest.pinnedVersion && versionNow !== manifest.pinnedVersion);
  return { changed: changes.length > 0 || versionChanged, changes, versionChanged, versionFrom: manifest.pinnedVersion, versionTo: versionNow };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const here = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(here, "..");
  const SRC = process.env.ITOU_SRC || resolve(repoRoot, "../itou-theme");
  const manifest = JSON.parse(readFileSync(resolve(repoRoot, "manifest.json"), "utf8"));
  const remote = process.argv.includes("--remote");
  const versionNow = localVersion(SRC);
  let watchedNow;
  try {
    watchedNow = remote ? await remoteWatched("gip-inclusion", "itou-theme") : localWatched(SRC);
    console.log("Mode :", remote ? "remote (API GitHub)" : "local (clone itou-theme)");
  } catch (e) {
    console.error("⚠ détection réseau impossible (" + e.message + "). À lancer depuis le poste/CI, ou utiliser le mode local.");
    process.exit(2);
  }
  const d = detect(manifest, watchedNow, versionNow);
  console.log(`épinglé : ${manifest.pinnedVersion} / ${(manifest.pinnedSha || "").slice(0, 7)}, dernier check : ${manifest.lastCheckedAt}`);
  if (!d.changed) { console.log("✓ À jour : aucune évolution des chemins surveillés."); process.exit(0); }
  console.log("⟳ Mise à jour disponible :");
  if (d.versionChanged) console.log(`   version ${d.versionFrom} → ${d.versionTo}`);
  for (const c of d.changes) console.log(`   ${c.path} : ${String(c.from).slice(0, 7)} → ${String(c.to).slice(0, 7)}`);
  process.exit(3);
}
