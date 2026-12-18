function normalizePrice(rawPrice) {
  if (!rawPrice) return 0;
  const digits = String(rawPrice).replace(/[^0-9]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

function normalizeSlot(raw) {
  const today = new Date().toISOString().split("T")[0];
  return {
    id: `${raw.venueName}-${raw.date || today}-${raw.time}`.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    venueName: raw.venueName.trim(),
    area: (raw.area || "Karachi").trim(),
    sport: (raw.sport || "Padel").trim(),
    date: raw.date || today,
    startTime: raw.time || "Check Site",
    pricePkr: normalizePrice(raw.price),
    isAvailable: raw.available !== false,
    membersOnly: Boolean(raw.membersOnly),
    bookingUrl: raw.bookingUrl,
    sourceTier: raw.sourceTier,
    lastSyncedAt: new Date().toISOString()
  };
}

module.exports = { normalizeSlot };
