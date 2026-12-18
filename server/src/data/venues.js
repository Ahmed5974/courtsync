const PLAYPRO_VENUES = [
  { name: "Courtside", area: "Karachi", url: "https://playpro.pk/court-availability/courtside/", membersOnly: false },
  { name: "Space Padel Karachi", area: "Karachi", url: "https://playpro.pk/court-availability/space-padel/", membersOnly: false },
  { name: "Creek Padel", area: "DHA Phase 8", url: "https://playpro.pk/court-availability/creek-padel/", membersOnly: false },
  { name: "Padel Fix (DA Creek Club)", area: "DHA Phase 8", url: "https://playpro.pk/court-availability/padel-fix/", membersOnly: true },
  { name: "Padel Grid (DA Club)", area: "DHA Phase 2", url: "https://playpro.pk/court-availability/padel-grid/", membersOnly: true },
  { name: "Padelfield", area: "Karachi", url: "https://playpro.pk/court-availability/padelfield/", membersOnly: false },
  { name: "Padel X Pakistan", area: "Karachi", url: "https://playpro.pk/court-availability/padel-x-pakistan/", membersOnly: false },
  { name: "Jauhar Sports Arena", area: "Gulshan-e-Johar", url: "https://playpro.pk/court-availability/jauhar-sports-arena/", membersOnly: false }
];

const STATIC_DIRECTORY_VENUES = [
  { name: "Fireball Sports Arena", area: "Karachi", sport: "Padel", bookingUrl: "https://bookmyspot.pk/indoor/fireball-sports-arena-and-padel-court-gaming-zone-cafe", sourceTier: "Directory Deep-Link" },
  { name: "160-A Community Sports", area: "Karachi", sport: "Padel", bookingUrl: "https://bookmyspot.pk/indoor/160-a-community-sports", sourceTier: "Directory Deep-Link" },
  { name: "Padel Reserve", area: "Karachi", sport: "Padel", bookingUrl: "https://bookmyspot.pk/indoor/padel-reserve", sourceTier: "Directory Deep-Link" },
  { name: "Padel Station", area: "Karachi", sport: "Padel", bookingUrl: "https://www.courtpro.com/clubs/pakistan/karachi/padel-station", sourceTier: "Directory Deep-Link" },
  { name: "Titans Arena", area: "Karachi", sport: "Padel", bookingUrl: "https://bookmyspot.pk/indoor/titans-arena", sourceTier: "Directory Deep-Link" },
  { name: "ProPadel", area: "Karachi", sport: "Padel", bookingUrl: "https://bookmyspot.pk/indoor/propadel", sourceTier: "Directory Deep-Link" },
  { name: "Padel Flick", area: "Karachi", sport: "Padel", bookingUrl: "https://bookmyspot.pk/indoor/padel-flick", sourceTier: "Directory Deep-Link" }
];

module.exports = { PLAYPRO_VENUES, STATIC_DIRECTORY_VENUES };
