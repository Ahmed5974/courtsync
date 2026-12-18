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
      const matchesPrice = slot.pricePkr === 0 || slot.pricePkr <= maxPrice;

      let matchesTime = true;
      if (selectedTime !== "All") {
        const hr = to24Hour(slot.startTime);
        if (hr !== null) {
          if (selectedTime === "Evening (5–9 PM)") matchesTime = hr >= 17 && hr < 21;
          if (selectedTime === "Late Night (9 PM–1 AM)") matchesTime = hr >= 21 || hr < 2;
        }
      }

      return matchesQuery && matchesDate && matchesArea && matchesPrice && matchesTime;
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
  }, [slots, query, selectedDate, selectedTime, selectedArea, maxPrice]);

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