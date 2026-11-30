import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { CONCERTS } from '@/data/concerts';
import { formatDateShort, formatRupiah, getCountdownLabel, getMonthIndex } from '@/utils/format';

const AGENDA_MONTHS = [
  { key: 0, label: 'Semua' },
  { key: 8, label: 'Agustus' },
  { key: 9, label: 'September' },
  { key: 10, label: 'Oktober' },
  { key: 11, label: 'November' },
  { key: 12, label: 'Desember' },
];

export default function JadwalScreen() {
  const insets = useSafeAreaInsets();
  const [selectedMonth, setSelectedMonth] = useState<number>(0);

  const chronological = useMemo(() => {
    return [...CONCERTS]
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((c) => selectedMonth === 0 || getMonthIndex(c.date) === selectedMonth);
  }, [selectedMonth]);

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: 118,
        }}>
        <View style={styles.header}>
          <Text style={styles.kicker}>AGENDA MUSIK 2026</Text>
          <Text style={styles.title}>Jadwal Konser</Text>
          <Text style={styles.subtitle}>
            Rencanakan malam musikmu secara kronologis dari Agustus hingga Desember 2026.
          </Text>
        </View>

        {/* Month Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.monthRow}>
          {AGENDA_MONTHS.map((m) => {
            const active = selectedMonth === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedMonth(m.key);
                }}
                style={[styles.monthPill, active && styles.monthPillActive]}>
                <Text style={[styles.monthText, active && styles.monthTextActive]}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Timeline */}
        <View style={styles.timeline}>
          {chronological.map((concert, idx) => {
            const [, , dayStr] = concert.date.split('-');
            const monthShort = formatDateShort(concert.date).split(' ')[1];
            const countdown = getCountdownLabel(concert.date);
            const isLast = idx === chronological.length - 1;

            return (
              <View key={concert.id} style={styles.timelineItem}>
                {/* Left Date Rail */}
                <View style={styles.dateRail}>
                  <View style={styles.dateBox}>
                    <Text style={styles.dateDay}>{dayStr}</Text>
                    <Text style={styles.dateMonth}>{monthShort.toUpperCase()}</Text>
                  </View>
                  {!isLast && <View style={styles.railLine} />}
                </View>

                {/* Concert Card */}
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/concert/${concert.id}`);
                  }}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
                  <View style={styles.cardTop}>
                    <View style={styles.genreTag}>
                      <Text style={styles.genreTagText}>{concert.genre}</Text>
                    </View>
                    <Text style={styles.countdown}>{countdown.label}</Text>
                  </View>

                  <View style={styles.cardMain}>
                    <Image source={concert.image} style={styles.thumb} resizeMode="cover" />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {concert.title}
                      </Text>
                      <View style={styles.metaLine}>
                        <Ionicons name="location-outline" size={13} color={Colors.textMuted} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {concert.venue}, {concert.city}
                        </Text>
                      </View>
                      <View style={styles.metaLine}>
                        <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
                        <Text style={styles.metaText}>{concert.time}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={styles.price}>Mulai {formatRupiah(concert.basePrice)}</Text>
                    <View style={styles.cta}>
                      <Text style={styles.ctaText}>Detail</Text>
                      <Ionicons name="chevron-forward" size={14} color={Colors.navy} />
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  kicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.gold,
    marginBottom: 4,
  },
  title: {
    fontFamily: FontFamily.serifBold,
    fontSize: 28,
    color: Colors.navy,
  },
  subtitle: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    marginTop: 4,
  },
  monthRow: {
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 22,
  },
  monthPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  monthPillActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  monthText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.navy,
  },
  monthTextActive: {
    color: Colors.gold,
  },
  timeline: {
    paddingHorizontal: 20,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  dateRail: {
    width: 50,
    alignItems: 'center',
  },
  dateBox: {
    width: 48,
    height: 54,
    borderRadius: 14,
    backgroundColor: Colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  dateDay: {
    fontFamily: FontFamily.serifBold,
    fontSize: 18,
    color: Colors.white,
    lineHeight: 20,
  },
  dateMonth: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Colors.gold,
    letterSpacing: 0.8,
  },
  railLine: {
    flex: 1,
    width: 1.5,
    backgroundColor: Colors.border,
    marginVertical: 6,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  genreTag: {
    backgroundColor: Colors.cream,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  genreTagText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Colors.navy,
  },
  countdown: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.gold,
  },
  cardMain: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  cardTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 16,
    color: Colors.navy,
    lineHeight: 21,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  price: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Colors.navy,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ctaText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
});
