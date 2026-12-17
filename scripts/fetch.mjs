// Récupère l'état des châteaux pour chaque ligue et garde un petit historique.
// Lancé par la GitHub Action (l'API GGG n'autorise pas les appels directs depuis le navigateur).
import { readFile, writeFile, mkdir } from "node:fs/promises";

const API = "https://web.poecdn.com/api/endgame-castles/";
const LEAGUES = {
  trade: "Conquerors of Wraeclast",
  hc: "HC Conquerors of Wraeclast",
  ssf: "SSF Conquerors of Wraeclast",
  hcssf: "HC SSF Conquerors of Wraeclast",
};
const MAX_HISTORY = 3000; // ~3 semaines à 10 min

await mkdir("data", { recursive: true });

for (const [slug, name] of Object.entries(LEAGUES)) {
  try {
    const res = await fetch(API + encodeURIComponent(name), {
      headers: { "User-Agent": "poe2-conquerors-fan-page (GitHub Actions)" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!Array.isArray(json.data)) throw new Error("format inattendu");
    await writeFile(`data/${slug}.json`, JSON.stringify(json));

    const histPath = `data/history-${slug}.json`;
    let hist = [];
    try { hist = JSON.parse(await readFile(histPath, "utf8")); } catch {}
    const t = json.meta?.last_update ?? new Date().toISOString();
    if (!hist.length || hist[hist.length - 1].t !== t) {
      const castles = {}, commanders = {};
      for (const c of json.data) {
        castles[c.faction] = (castles[c.faction] || 0) + 1;
        commanders[c.faction] = (commanders[c.faction] || 0) + (c.commanders || 0);
      }
      hist.push({ t, castles, commanders });
      if (hist.length > MAX_HISTORY) hist = hist.slice(-MAX_HISTORY);
      await writeFile(histPath, JSON.stringify(hist));
    }
    console.log(`${slug}: ${json.data.length} châteaux (maj ${t})`);
  } catch (e) {
    console.error(`${slug}: échec — ${e.message}`);
  }
}
