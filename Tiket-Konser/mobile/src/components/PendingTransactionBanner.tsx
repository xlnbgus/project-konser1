import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import { formatRupiah } from '@/utils/format';
import { formatRemainingTimer, getRemainingSeconds } from '@/utils/transaction';

interface PendingTransactionBannerProps {
  horizontalMargin?: number;
}

export function PendingTransactionBanner({ horizontalMargin = 20 }: PendingTransactionBannerProps) {
  const { pendingTransactions } = useSonata();
  const latestPending = pendingTransactions[0];
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!latestPending) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [latestPending]);

  const secondsLeft = latestPending
    ? getRemainingSeconds(latestPending.expiresAt, nowMs)
    : 0;

  if (!latestPending || secondsLeft <= 0) return null;

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        router.push(`/transaction/${latestPending.id}`);
      }}
      style={({ pressed }) => [
        styles.banner,
        { marginHorizontal: horizontalMargin },
        pressed && { opacity: 0.92 },
      ]}>
      <View style={styles.iconBox}>
        <Ionicons name="time-outline" size={18} color={Colors.navy} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.topRow}>
          <Text style={styles.kicker}>MENUNGGU PEMBAYARAN</Text>
          <Text style={styles.timer}>{formatRemainingTimer(secondsLeft)}</Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {latestPending.concertShortTitle} • {formatRupiah(latestPending.total)}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {pendingTransactions.length > 1
            ? `${pendingTransactions.length} transaksi aktif • Ketuk untuk selesaikan`
            : `${latestPending.paymentLabel} • Ketuk untuk lanjut bayar`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.gold} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gold,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  kicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1,
    color: Colors.gold,
  },
  timer: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.goldLight,
  },
  title: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Colors.white,
  },
  sub: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: 'rgba(245, 242, 235, 0.78)',
    marginTop: 1,
  },
});
