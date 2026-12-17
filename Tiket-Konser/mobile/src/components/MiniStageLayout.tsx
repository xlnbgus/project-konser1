import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { TicketTier, TicketTierKey } from '@/data/concerts';
import { formatRupiah } from '@/utils/format';

interface MiniStageLayoutProps {
  tiers: TicketTier[];
  selectedTier: TicketTierKey;
  onSelectTier: (tier: TicketTierKey) => void;
}

export function MiniStageLayout({ tiers, selectedTier, onSelectTier }: MiniStageLayoutProps) {
  const handlePress = (tier: TicketTierKey) => {
    Haptics.selectionAsync().catch(() => {});
    onSelectTier(tier);
  };

  const getTierPrice = (key: TicketTierKey) =>
    tiers.find((t) => t.key === key)?.price ?? 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.caption}>DENAH PANGGUNG INTERAKTIF</Text>
        <Text style={styles.hint}>Ketuk zona untuk pilih</Text>
      </View>

      {/* Main Stage */}
      <View style={styles.stageWrap}>
        <View style={styles.stageGlow} />
        <View style={styles.stageBar}>
          <Text style={styles.stageText}>★ PANGGUNG UTAMA ★</Text>
        </View>
      </View>

      {/* VIP Zone */}
      <Pressable
        onPress={() => handlePress('vip')}
        style={[
          styles.zoneBox,
          styles.vipZone,
          selectedTier === 'vip' && styles.zoneVipActive,
        ]}>
        <View style={styles.zoneRow}>
          <View style={styles.zoneTitleWrap}>
            <Text style={[styles.zoneTitle, selectedTier === 'vip' && styles.zoneTitleLight]}>
              VIP ROYAL
            </Text>
            <View style={[styles.bestBadge, selectedTier === 'vip' && styles.bestBadgeActive]}>
              <Text style={styles.bestBadgeText}>BEST VIEW</Text>
            </View>
          </View>
          <Text style={[styles.zonePrice, selectedTier === 'vip' && styles.zonePriceActive]}>
            {formatRupiah(getTierPrice('vip'))}
          </Text>
        </View>
        <Text style={[styles.zoneSub, selectedTier === 'vip' && styles.zoneSubGold]}>
          Barisan Terdepan • Gate A
        </Text>
      </Pressable>

      {/* Festival Standing Split Pit */}
      <Pressable
        onPress={() => handlePress('festival')}
        style={[
          styles.zoneBox,
          styles.festivalZone,
          selectedTier === 'festival' && styles.zoneDefaultActive,
        ]}>
        <View style={styles.zoneRow}>
          <Text style={[styles.zoneTitle, selectedTier === 'festival' && styles.zoneTitleLight]}>
            FESTIVAL PASS (PIT A & B)
          </Text>
          <Text
            style={[styles.zonePrice, selectedTier === 'festival' && styles.zonePriceActive]}>
            {formatRupiah(getTierPrice('festival'))}
          </Text>
        </View>
        <Text style={[styles.zoneSub, selectedTier === 'festival' && styles.zoneSubGold]}>
          Standing Pit Tengah • Gate B
        </Text>
      </Pressable>

      {/* Regular Tribune Zone */}
      <Pressable
        onPress={() => handlePress('regular')}
        style={[
          styles.zoneBox,
          styles.regularZone,
          selectedTier === 'regular' && styles.zoneDefaultActive,
        ]}>
        <View style={styles.zoneRow}>
          <Text style={[styles.zoneTitle, selectedTier === 'regular' && styles.zoneTitleLight]}>
            REGULAR TRIBUNE
          </Text>
          <Text style={[styles.zonePrice, selectedTier === 'regular' && styles.zonePriceActive]}>
            {formatRupiah(getTierPrice('regular'))}
          </Text>
        </View>
        <Text style={[styles.zoneSub, selectedTier === 'regular' && styles.zoneSubGold]}>
          Area Tribun Bernomor • Gate C
        </Text>
      </Pressable>

      {/* FOH Console indicator */}
      <View style={styles.fohWrap}>
        <View style={styles.fohLine} />
        <Text style={styles.fohText}>FOH SOUND & LIGHTING CONSOLE</Text>
        <View style={styles.fohLine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  caption: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.textSubtle,
  },
  hint: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11,
    color: Colors.gold,
  },
  stageWrap: {
    alignItems: 'center',
    marginBottom: 4,
  },
  stageGlow: {
    width: '56%',
    height: 6,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: Colors.gold,
    opacity: 0.78,
  },
  stageBar: {
    width: '74%',
    paddingVertical: 8,
    backgroundColor: Colors.navy,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    alignItems: 'center',
  },
  stageText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.8,
    color: Colors.cream,
  },
  zoneBox: {
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.cream,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignSelf: 'center',
    gap: 3,
  },
  vipZone: {
    width: '84%',
  },
  festivalZone: {
    width: '92%',
  },
  regularZone: {
    width: '100%',
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  zoneVipActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.gold,
  },
  zoneDefaultActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  zoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  zoneTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  zoneTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    letterSpacing: 0.8,
    color: Colors.navy,
  },
  zoneTitleLight: {
    color: Colors.white,
  },
  bestBadge: {
    backgroundColor: Colors.goldMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  bestBadgeActive: {
    backgroundColor: Colors.gold,
  },
  bestBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 8.5,
    color: Colors.navy,
    letterSpacing: 0.6,
  },
  zonePrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    color: Colors.navy,
  },
  zonePriceActive: {
    color: Colors.gold,
  },
  zoneSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textMuted,
  },
  zoneSubGold: {
    color: Colors.goldLight,
  },
  fohWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    paddingHorizontal: 10,
  },
  fohLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  fohText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 8.5,
    letterSpacing: 1,
    color: Colors.textSubtle,
  },
});
