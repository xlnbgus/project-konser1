import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { TicketTierKey } from '@/data/concerts';

interface MiniStageLayoutProps {
  selectedTier: TicketTierKey;
  onSelectTier: (tier: TicketTierKey) => void;
}

export function MiniStageLayout({ selectedTier, onSelectTier }: MiniStageLayoutProps) {
  const handlePress = (tier: TicketTierKey) => {
    Haptics.selectionAsync().catch(() => {});
    onSelectTier(tier);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.caption}>DENAH PANGGUNG INTERAKTIF</Text>
        <Text style={styles.hint}>Ketuk zona untuk memilih</Text>
      </View>

      {/* Main Stage */}
      <View style={styles.stageWrap}>
        <View style={styles.stageGlow} />
        <View style={styles.stageBar}>
          <Text style={styles.stageText}>PANGGUNG UTAMA</Text>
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
        <View style={styles.zoneInner}>
          <Text style={[styles.zoneTitle, selectedTier === 'vip' && styles.zoneTitleLight]}>
            VIP ROYAL
          </Text>
          <Text style={[styles.zoneSub, selectedTier === 'vip' && styles.zoneSubGold]}>
            Barisan Terdepan • Gate A
          </Text>
        </View>
      </Pressable>

      {/* Festival Pass Zone */}
      <Pressable
        onPress={() => handlePress('festival')}
        style={[
          styles.zoneBox,
          styles.festivalZone,
          selectedTier === 'festival' && styles.zoneDefaultActive,
        ]}>
        <View style={styles.zoneInner}>
          <Text style={[styles.zoneTitle, selectedTier === 'festival' && styles.zoneTitleLight]}>
            FESTIVAL PASS
          </Text>
          <Text style={[styles.zoneSub, selectedTier === 'festival' && styles.zoneSubGold]}>
            Standing Pit Tengah • Gate B
          </Text>
        </View>
      </Pressable>

      {/* Regular Tribune Zone */}
      <Pressable
        onPress={() => handlePress('regular')}
        style={[
          styles.zoneBox,
          styles.regularZone,
          selectedTier === 'regular' && styles.zoneDefaultActive,
        ]}>
        <View style={styles.zoneInner}>
          <Text style={[styles.zoneTitle, selectedTier === 'regular' && styles.zoneTitleLight]}>
            REGULAR TRIBUNE
          </Text>
          <Text style={[styles.zoneSub, selectedTier === 'regular' && styles.zoneSubGold]}>
            Area Tribun Luas • Gate C
          </Text>
        </View>
      </Pressable>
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
    opacity: 0.75,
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
    letterSpacing: 2,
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
  },
  vipZone: {
    width: '82%',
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
  zoneInner: {
    alignItems: 'center',
    gap: 2,
  },
  zoneTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    letterSpacing: 1,
    color: Colors.navy,
  },
  zoneTitleLight: {
    color: Colors.white,
  },
  zoneSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textMuted,
  },
  zoneSubGold: {
    color: Colors.goldLight,
  },
});
