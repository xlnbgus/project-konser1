import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppImage } from '@/components/AppImage';
import { PendingTransactionBanner } from '@/components/PendingTransactionBanner';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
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
  const { concerts, getRemainingQuota, isWishlisted, toggleWishlist } = useSonata();
  const [selectedMonth, setSelectedMonth] = useState<number>(0);

  const monthCounts = useMemo(() => {
    const counts: Record<number, number> = { 0: concerts.length };
    for (const c of concerts) {
      const m = getMonthIndex(c.date);
      counts[m] = (counts[m] ?? 0) + 1;
    }
    return counts;
  }, [concerts]);

  const chronological = useMemo(() => {
    return [...concerts]
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((c) => selectedMonth === 0 || getMonthIndex(c.date) === selectedMonth);
  }, [concerts, selectedMonth]);

  const openMaps = (addressOrVenue: string, city: string) => {
    Haptics.selectionAsync().catch(() => {});
    const q = encodeURIComponent(`${addressOrVenue}, ${city}, Indonesia`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`).catch(() => {});
  };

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

        <PendingTransactionBanner />

        {/* Month Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.monthRow}>
          {AGENDA_MONTHS.map((m) => {
            const active = selectedMonth === m.key;
            const count = monthCounts[m.key] ?? 0;
            return (
              <Pressable
                key={m.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedMonth(m.key);
                }}
                style={[styles.monthPill, active && styles.monthPillActive]}>
                <Text style={[styles.monthText, active && styles.monthTextActive]}>
                  {m.label} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Timeline */}
        <View style={styles.timeline}>
          {chronological.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={28} color={Colors.textSubtle} />
              <Text style={styles.emptyText}>Belum ada konser di bulan ini.</Text>
            </View>
          ) : (
            chronological.map((concert, idx) => {
              const [, , dayStr] = concert.date.split('-');
              const monthShort = formatDateShort(concert.date).split(' ')[1];
              const countdown = getCountdownLabel(concert.date);
              const isLast = idx === chronological.length - 1;
              const quota = getRemainingQuota(concert.id);
              const liked = isWishlisted(concert.id);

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
                      <View style={styles.cardTopLeft}>
                        <View style={styles.genreTag}>
                          <Text style={styles.genreTagText}>{concert.genre}</Text>
                        </View>
                        <View
                          style={[
                            styles.countdownPill,
                            countdown.isUrgent && styles.countdownPillUrgent,
                            countdown.isPast && styles.countdownPillPast,
                          ]}>
                          <Text
                            style={[
                              styles.countdown,
                              countdown.isUrgent && { color: Colors.warning },
                              countdown.isPast && { color: Colors.textSubtle },
                            ]}>
                            {countdown.label}
                          </Text>
                        </View>
                      </View>

                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          Haptics.selectionAsync().catch(() => {});
                          toggleWishlist(concert.id);
                        }}
                        hitSlop={8}>
                        <Ionicons
                          name={liked ? 'heart' : 'heart-outline'}
                          size={18}
                          color={liked ? Colors.danger : Colors.textSubtle}
                        />
                      </Pressable>
                    </View>

                    <View style={styles.cardMain}>
                      <AppImage
                        source={concert.image}
                        webUri={concert.webImage}
                        fallbackLabel={concert.shortTitle}
                        style={styles.thumb}
                        resizeMode="cover"
                      />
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
                          <Text style={styles.metaText}>
                            {concert.time} • Sisa {quota} tiket
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.cardFooter}>
                      <Text style={styles.price}>Mulai {formatRupiah(concert.basePrice)}</Text>
                      <View style={styles.footerActions}>
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            openMaps(concert.fullAddress || concert.venue, concert.city);
                          }}
                          style={styles.mapChip}
                          hitSlop={6}>
                          <Ionicons name="navigate-outline" size={12} color={Colors.navy} />
                          <Text style={styles.mapChipText}>Peta</Text>
                        </Pressable>
                        <View style={styles.cta}>
                          <Text style={styles.ctaText}>Pesan</Text>
                          <Ionicons name="chevron-forward" size={14} color={Colors.navy} />
                        </View>
                      </View>
                    </View>
                  </Pressable>
                </View>
              );
            })
          )}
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
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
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
  cardTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  countdownPill: {
    backgroundColor: Colors.goldMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countdownPillUrgent: {
    backgroundColor: Colors.warningBg,
  },
  countdownPillPast: {
    backgroundColor: Colors.cream,
  },
  countdown: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 10.5,
    color: Colors.navy,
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
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mapChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  mapChipText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.navy,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ctaText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.navy,
  },
});
