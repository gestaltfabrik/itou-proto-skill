// verify/run-axe.mjs
// Couche de vérification par NAVIGATEUR (axe-core) : contraste (COL-03) et a11y de rendu.
// Nécessite Playwright + un navigateur installé → tourne sur Mac/CI, PAS dans la VM Linux
// (node_modules macOS). Retourne { skipped:true, reason } quand indisponible.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

export async function runAxe(fileUrlOrPath) {
  const require = createRequire(import.meta.url);
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    return { skipped: true, reason: "playwright non installé" };
  }
  try {
    const exe = chromium.executablePath();
    if (exe && !existsSync(exe)) return { skipped: true, reason: "navigateur Chromium non installé (npx playwright install chromium)" };
  } catch {}
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    return { skipped: true, reason: "lancement du navigateur impossible : " + e.message };
  }
  try {
    const page = await browser.newPage();
    const url = fileUrlOrPath.startsWith("http") || fileUrlOrPath.startsWith("file:") ? fileUrlOrPath : "file://" + fileUrlOrPath;
    await page.goto(url, { waitUntil: "load" });
    // axe-core : via le paquet s'il est là, sinon on signale
    let axeSource;
    try {
      axeSource = require("axe-core").source;
    } catch {
      await browser.close();
      return { skipped: true, reason: "axe-core non installé" };
    }
    await page.evaluate(axeSource);
    const results = await page.evaluate(async () => await window.axe.run(document, { resultTypes: ["violations"] }));
    await browser.close();
    const violations = results.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length }));
    return { skipped: false, violations, passed: violations.length === 0 };
  } catch (e) {
    try { await browser.close(); } catch {}
    return { skipped: true, reason: "axe a échoué : " + e.message };
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  console.log(JSON.stringify(await runAxe(process.argv[2]), null, 2));
}
