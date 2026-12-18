const express = require("express");
const cors = require("cors");
const cron = require("node-cron");
const PlayProAdapter = require("./adapters/PlayProAdapter");
const PartnerApiAdapter = require("./adapters/PartnerApiAdapter");
const { STATIC_DIRECTORY_VENUES } = require("./data/venues");
const { normalizeSlot } = require("./services/normalizer");

const app = express();
app.use(cors());
app.use(express.json());

let cachedSlots = [];
const syncLogs = [];

const adapters = [
  new PartnerApiAdapter(process.env.PARTNER_API_KEY || "courtsync-demo-key"),
  new PlayProAdapter()
];

async function runSync() {
  const freshSlots = [];
  for (const adapter of adapters) {
    try {
      const raw = await adapter.fetchSlots();
      const normalized = raw.map(normalizeSlot);
      freshSlots.push(...normalized);
      syncLogs.unshift({ adapter: adapter.name, status: "SUCCESS", records: normalized.length, ranAt: new Date().toISOString() });
    } catch (err) {
      syncLogs.unshift({ adapter: adapter.name, status: "FAILED", error: err.message, ranAt: new Date().toISOString() });
    }
  }
  if (freshSlots.length > 0) cachedSlots = freshSlots;
}

app.get("/api/slots", (req, res) => {
  const { area, q, tier } = req.query;
  let results = cachedSlots;
  if (area) results = results.filter(s => s.area.toLowerCase().includes(area.toLowerCase()));
  if (q) results = results.filter(s => s.venueName.toLowerCase().includes(q.toLowerCase()));
  if (tier) results = results.filter(s => s.sourceTier.toLowerCase().includes(tier.toLowerCase()));
  res.json({ count: results.length, slots: results, directory: STATIC_DIRECTORY_VENUES });
});

app.get("/api/partner-feed", async (req, res) => {
  const key = req.headers["x-api-key"];
  if (key !== (process.env.PARTNER_API_KEY || "courtsync-demo-key")) {
    return res.status(401).json({ error: "Unauthorized: Invalid X-API-Key" });
  }
  const partner = new PartnerApiAdapter(key);
  res.json({ slots: await partner.fetchSlots() });
});

app.post("/api/sync", async (req, res) => {
  await runSync();
  res.json({ message: "Sync finished", totalCached: cachedSlots.length, logs: syncLogs.slice(0, 10) });
});

app.get("/api/sync/logs", (req, res) => {
  res.json({ logs: syncLogs.slice(0, 20) });
});

cron.schedule("*/15 * * * *", () => {
  console.log("[CourtSync] Running scheduled sync...");
  runSync();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`CourtSync API running on port ${PORT}`);
  runSync()
    .then(() => {
      console.log(`[CourtSync] Initial sync done: ${cachedSlots.length} slots cached.`);
    })
    .catch((err) => {
      console.error("[CourtSync] Initial sync failed:", err);
    });
});
