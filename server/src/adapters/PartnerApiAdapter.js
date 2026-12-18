class PartnerApiAdapter {
  constructor(apiKey) {
    this.name = "PartnerApiAdapter";
    this.apiKey = apiKey;
  }

  async fetchSlots() {
    const getDateStr = (offsetDays) => {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return d.toISOString().split("T")[0];
    };

    const venues = [
      { name: "Padelverse", area: "Korangi", price: "PKR 6,000", url: "https://booking.padelverse.net/", times: ["6:00 PM", "7:30 PM", "8:00 PM", "9:30 PM", "11:00 PM"] },
      { name: "Legends Arena", area: "DHA Phase 5", price: "PKR 6,500", url: "https://legendsarena.pk/", times: ["5:30 PM", "7:00 PM", "9:00 PM", "10:30 PM", "12:00 AM"] },
      { name: "CVC", area: "Scheme 33", price: "PKR 5,000", url: "https://padelmates.se/club/e0cc79c04249412ca472bcc4e01b87b2", times: ["6:30 PM", "8:30 PM", "10:00 PM", "11:30 PM"] },
      { name: "Blossom Club", area: "PECHS", price: "PKR 4,800", url: "https://trustpadel.com/city_or_town/pk/padel-near-karachi/", times: ["5:00 PM", "7:30 PM", "9:00 PM", "10:30 PM"] }
    ];

    const results = [];
    for (let day = 0; day < 3; day++) {
      const date = getDateStr(day);
      for (const v of venues) {
        for (const time of v.times) {
          results.push({
            venueName: v.name,
            area: v.area,
            sport: "Padel",
            date,
            time,
            price: v.price,
            available: true,
            membersOnly: false,
            bookingUrl: v.url,
            sourceTier: "Sample Schedule (Check Source)"
          });
        }
      }
    }
    return results;
  }
}

module.exports = PartnerApiAdapter;