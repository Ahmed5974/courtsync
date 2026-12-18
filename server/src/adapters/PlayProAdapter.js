const { chromium } = require("playwright");
const { PLAYPRO_VENUES } = require("../data/venues");

class PlayProAdapter {
  constructor() {
    this.name = "PlayProAdapter";
  }

  getDateStr(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split("T")[0];
  }

  async fetchSlots() {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const results = [];

    try {
      for (const venue of PLAYPRO_VENUES) {
        try {
          await page.goto(venue.url, { waitUntil: "domcontentloaded", timeout: 12000 });
          await page.waitForTimeout(2000);

          const extracted = await page.evaluate(() => {
            const text = document.body.innerText || "";
            // Match both single times ("8:00 PM") and ranges ("4:30 PM - 5:30 PM")
            const rangeMatches = text.match(/\b(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)\s?-\s?(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)\b/gi) || [];
            const singleMatches = text.match(/\b(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)\b/gi) || [];
            const times = rangeMatches.length > 0 ? rangeMatches : singleMatches;
            const priceMatch = text.match(/PKR\s?[\d,]+|Rs\.?\s?[\d,]+/i);

            return {
              times: [...new Set(times)].slice(0, 8),
              price: priceMatch ? priceMatch[0] : "0"
            };
          });

          const slotTimes = extracted.times.length > 0 ? extracted.times : ["View Live Grid"];

          // Map extracted schedule across Today (0), Tomorrow (1), and Day After (2)
          for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
            const date = this.getDateStr(dayOffset);
            for (const time of slotTimes) {
              results.push({
                venueName: venue.name,
                area: venue.area,
                sport: "Padel",
                date,
                time,
                price: extracted.price,
                available: true,
                membersOnly: venue.membersOnly,
                bookingUrl: venue.url,
                sourceTier: "PlayPro (Public)"
              });
            }
          }
        } catch (err) {
          console.warn(`[PlayProAdapter] Skipped ${venue.name}: ${err.message}`);
        }
      }
    } finally {
      await browser.close();
    }

    return results;
  }
}

module.exports = PlayProAdapter;