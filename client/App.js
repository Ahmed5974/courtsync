import React, { useEffect, useState, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
  SafeAreaView,
  StatusBar,
  RefreshControl,
} from "react-native";

const API_BASE = "https://courtsync-api.onrender.com";

const getDateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

const DATE_FILTERS = [
  { label: "All Dates", value: "All" },
  { label: "Today", value: getDateOffset(0) },
  { label: "Tomorrow", value: getDateOffset(1) },
  { label: "Day After", value: getDateOffset(2) },
];

const TIME_WINDOWS = ["All", "Evening (5–9 PM)", "Late Night (9 PM–1 AM)"];
const AREA_FILTERS = ["All", "DHA Phase 5", "Korangi", "Scheme 33", "Clifton", "PECHS", "Gulshan-e-Iqbal"];
const TIER_FILTERS = ["All", "PlayPro", "Partner API"];
const PRICE_FILTERS = [
  { label: "Any Price", max: 999999 },
  { label: "Under 5,500", max: 5500 },
  { label: "Under 7,000", max: 7000 },
];

const to24Hour = (timeStr) => {
  if (!timeStr) return null;
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s?(AM|PM)/i);
  if (!match) return null;
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return h + m / 60;
};

export default function App() {
  const [slots, setSlots] = useState([]);
  const [directory, setDirectory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState(getDateOffset(0));
  const [selectedTime, setSelectedTime] = useState("All");
  const [selectedArea, setSelectedArea] = useState("All");
  const [selectedTier, setSelectedTier] = useState("All");
  const [maxPrice, setMaxPrice] = useState(999999);

  const fetchSlots = async () => {
    try {
      setError(null);
      const res = await fetch(`${API_BASE}/api/slots`);
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data = await res.json();
      setSlots(data.slots || []);
      setDirectory(data.directory || []);
    } catch (err) {
      setError("Could not reach CourtSync server. It may be waking up—try refreshing in 30 seconds.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  // Filter + group slots by venue & date
  const groupedVenues = useMemo(() => {
    const filtered = slots.filter((slot) => {
      const matchesQuery = slot.venueName.toLowerCase().includes(query.toLowerCase());
      const matchesDate = selectedDate === "All" || slot.date === selectedDate;
      const matchesArea =
        selectedArea === "All" ||
        slot.area.toLowerCase().includes(selectedArea.toLowerCase());
      const matchesTier =
        selectedTier === "All" ||
        slot.sourceTier.toLowerCase().includes(selectedTier.toLowerCase());
      const matchesPrice = slot.pricePkr === 0 || slot.pricePkr <= maxPrice;

      let matchesTime = true;
      if (selectedTime !== "All") {
        const hr = to24Hour(slot.startTime);
        if (hr !== null) {
          if (selectedTime === "Evening (5–9 PM)") matchesTime = hr >= 17 && hr < 21;
          if (selectedTime === "Late Night (9 PM–1 AM)") matchesTime = hr >= 21 || hr < 2;
        }
      }

      return matchesQuery && matchesDate && matchesArea && matchesTier && matchesPrice && matchesTime;
    });

    const map = {};
    for (const s of filtered) {
      const key = `${s.venueName}__${s.date}`;
      if (!map[key]) {
        map[key] = {
          key,
          venueName: s.venueName,
          area: s.area,
          date: s.date,
          pricePkr: s.pricePkr,
          membersOnly: s.membersOnly,
          sourceTier: s.sourceTier,
          bookingUrl: s.bookingUrl,
          lastSyncedAt: s.lastSyncedAt,
          times: [],
        };
      }
      if (!map[key].times.includes(s.startTime)) {
        map[key].times.push(s.startTime);
      }
    }
    return Object.values(map);
  }, [slots, query, selectedDate, selectedTime, selectedArea, selectedTier, maxPrice]);

  const formatTimeAgo = (iso) => {
    if (!iso) return "";
    const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return "Just now";
    if (mins === 1) return "1 min ago";
    return `${mins} mins ago`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F2537" />

      <View style={styles.header}>
        <Text style={styles.kicker}>KARACHI PADEL AGGREGATOR</Text>
        <Text style={styles.title}>CourtSync</Text>
        <Text style={styles.subtitle}>
          {new Set(groupedVenues.map((v) => v.venueName)).size} venues • {slots.length} total slots synced
        </Text>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSlots();
            }}
          />
        }
      >
        <TextInput
          style={styles.searchInput}
          placeholder="Search venue (e.g. Creek Padel, Padelverse)..."
          placeholderTextColor="#7A8C9E"
          value={query}
          onChangeText={setQuery}
        />

        {/* Date Filter */}
        <Text style={styles.filterLabel}>Date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {DATE_FILTERS.map((d) => (
            <TouchableOpacity
              key={d.value}
              style={[styles.chip, selectedDate === d.value && styles.chipActive]}
              onPress={() => setSelectedDate(d.value)}
            >
              <Text style={[styles.chipText, selectedDate === d.value && styles.chipTextActive]}>
                {d.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Time Window Filter */}
        <Text style={styles.filterLabel}>Time Window</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {TIME_WINDOWS.map((tw) => (
            <TouchableOpacity
              key={tw}
              style={[styles.chip, selectedTime === tw && styles.chipActive]}
              onPress={() => setSelectedTime(tw)}
            >
              <Text style={[styles.chipText, selectedTime === tw && styles.chipTextActive]}>
                {tw}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Area Filter */}
        <Text style={styles.filterLabel}>Area</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {AREA_FILTERS.map((area) => (
            <TouchableOpacity
              key={area}
              style={[styles.chip, selectedArea === area && styles.chipActive]}
              onPress={() => setSelectedArea(area)}
            >
              <Text style={[styles.chipText, selectedArea === area && styles.chipTextActive]}>
                {area}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Source & Price Row */}
        <Text style={styles.filterLabel}>Source & Max Price</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {TIER_FILTERS.map((tier) => (
            <TouchableOpacity
              key={tier}
              style={[styles.chip, selectedTier === tier && styles.chipActive]}
              onPress={() => setSelectedTier(tier)}
            >
              <Text style={[styles.chipText, selectedTier === tier && styles.chipTextActive]}>
                {tier}
              </Text>
            </TouchableOpacity>
          ))}
          {PRICE_FILTERS.map((pf) => (
            <TouchableOpacity
              key={pf.label}
              style={[styles.chip, maxPrice === pf.max && styles.chipActive]}
              onPress={() => setMaxPrice(pf.max)}
            >
              <Text style={[styles.chipText, maxPrice === pf.max && styles.chipTextActive]}>
                {pf.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading && <ActivityIndicator size="large" color="#1C6E7D" style={{ marginTop: 30 }} />}
        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!loading && !error && (
          <>
            <Text style={styles.sectionTitle}>
              Matching Venues ({groupedVenues.length})
            </Text>

            {groupedVenues.length === 0 ? (
              <Text style={styles.emptyText}>No courts match your filters.</Text>
            ) : (
              groupedVenues.map((venue) => (
                <View key={venue.key} style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.venueName}>{venue.venueName}</Text>
                      <Text style={styles.venueMeta}>
                        {venue.area} • {venue.date}
                      </Text>
                    </View>
                    <View style={styles.priceBadge}>
                      <Text style={styles.priceText}>
                        {venue.pricePkr > 0
                          ? `PKR ${venue.pricePkr.toLocaleString()}`
                          : "Check Rate"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.badgesRow}>
                    <View style={styles.tierBadge}>
                      <Text style={styles.tierText}>{venue.sourceTier}</Text>
                    </View>
                    {venue.membersOnly && (
                      <View style={styles.memberBadge}>
                        <Text style={styles.memberText}>Members' Club Rules</Text>
                      </View>
                    )}
                  </View>

                  {/* Grouped Time Slot Pills */}
                  <View style={styles.timesGrid}>
                    {venue.times.map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={styles.timePill}
                        onPress={() => Linking.openURL(venue.bookingUrl)}
                      >
                        <Text style={styles.timePillText}>{t}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={styles.syncText}>
                      Synced {formatTimeAgo(venue.lastSyncedAt)}
                    </Text>
                    <TouchableOpacity
                      style={styles.bookBtn}
                      onPress={() => Linking.openURL(venue.bookingUrl)}
                    >
                      <Text style={styles.bookBtnText}>Book on Source →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}

            {directory.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
                  More Karachi Padel Venues (Directory)
                </Text>
                {directory.map((v, i) => (
                  <View key={i} style={styles.dirCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.dirName}>{v.name}</Text>
                      <Text style={styles.venueMeta}>{v.area} • {v.sourceTier}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.dirBtn}
                      onPress={() => Linking.openURL(v.bookingUrl)}
                    >
                      <Text style={styles.dirBtnText}>Open Link</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F2F5F8" },
  header: { backgroundColor: "#0F2537", padding: 20, paddingTop: 28 },
  kicker: { color: "#7EC8D9", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  title: { color: "#FFFFFF", fontSize: 28, fontWeight: "800", marginTop: 2 },
  subtitle: { color: "#C5D4E2", fontSize: 13, marginTop: 4 },
  body: { padding: 16, maxWidth: 850, width: "100%", alignSelf: "center" },
  searchInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#D6E0E8",
    marginBottom: 12,
  },
  filterLabel: { fontSize: 12, fontWeight: "700", color: "#4A5D6E", marginBottom: 6 },
  chipRow: { flexDirection: "row", marginBottom: 10 },
  chip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD6E2",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 6,
    marginRight: 8,
  },
  chipActive: { backgroundColor: "#1C6E7D", borderColor: "#1C6E7D" },
  chipText: { fontSize: 12, color: "#33475B", fontWeight: "600" },
  chipTextActive: { color: "#FFFFFF" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#0F2537", marginVertical: 10 },
  emptyText: { color: "#6B7C8D", textAlign: "center", marginVertical: 20 },
  errorBox: { backgroundColor: "#FDECEC", padding: 14, borderRadius: 10, marginTop: 12 },
  errorText: { color: "#B42318", fontSize: 13 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E1E8EE",
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  venueName: { fontSize: 16, fontWeight: "700", color: "#0F2537" },
  venueMeta: { fontSize: 12, color: "#6B7C8D", marginTop: 2 },
  priceBadge: { backgroundColor: "#E6F4F1", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  priceText: { color: "#0F5E53", fontWeight: "700", fontSize: 13 },
  badgesRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tierBadge: { backgroundColor: "#EEF2FF", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  tierText: { fontSize: 11, color: "#3730A3", fontWeight: "600" },
  memberBadge: { backgroundColor: "#FEF3C7", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  memberText: { fontSize: 11, color: "#92400E", fontWeight: "600" },
  timesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  timePill: {
    backgroundColor: "#F0F4F8",
    borderWidth: 1,
    borderColor: "#D6E0E8",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  timePillText: { fontSize: 12, color: "#0F2537", fontWeight: "700" },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F0F4F8",
  },
  syncText: { fontSize: 11, color: "#829AB1" },
  bookBtn: { backgroundColor: "#0F2537", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  bookBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  dirCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E1E8EE",
  },
  dirName: { fontSize: 14, fontWeight: "700", color: "#0F2537" },
  dirBtn: { borderWidth: 1, borderColor: "#1C6E7D", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  dirBtnText: { color: "#1C6E7D", fontSize: 12, fontWeight: "700" },
});