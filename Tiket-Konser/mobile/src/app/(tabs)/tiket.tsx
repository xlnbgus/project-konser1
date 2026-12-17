import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectibleTicketCard } from '@/components/CollectibleTicketCard';
import { PendingTransactionBanner } from '@/components/PendingTransactionBanner';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import { formatDateTimeShort, formatRupiah } from '@/utils/format';

export default function TiketSayaScreen() {
  const insets = useSafeAreaInsets();
  const { tickets, transactions, refreshMyTickets } = useSonata();
  const [segment, setSegment] = useState<'tickets' | 'transactions'>('tickets');

  useFocusEffect(
    useCallback(() => {
      refreshMyTickets().catch(() => {});
    }, [refreshMyTickets])
  );

  const statusMeta = (status: string) => {
    if (status === 'paid') {
      return { label: 'LUNAS', bg: Colors.successBg, color: Colors.success };
    }
    if (status === 'pending') {
      return { label: 'MENUNGGU BAYAR', bg: Colors.warningBg, color: Colors.warning };
    }
    if (status === 'cancelled') {
      return { label: 'DIBATALKAN', bg: Colors.dangerBg, color: Colors.danger };
    }
    return { label: 'KEDALUWARSA', bg: Colors.dangerBg, color: Colors.danger };
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: 120,
          paddingHorizontal: 20,
          flexGrow: 1,
        }}>
        <View style={styles.header}>
          <Text style={styles.kicker}>DOMPET E-TIKET & TRANSAKSI</Text>
          <Text style={styles.title}>Tiket Saya</Text>
          <Text style={styles.subtitle}>
            {tickets.length > 0
              ? `${tickets.length} pas konser aktif & ${transactions.length} riwayat transaksi.`
              : 'Koleksi e-tiket konser dan riwayat pembayaranmu tersimpan di sini.'}
          </Text>
        </View>

        <PendingTransactionBanner horizontalMargin={0} />

        {/* Segment Switcher */}
        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setSegment('tickets');
            }}
            style={[styles.segmentBtn, segment === 'tickets' && styles.segmentBtnActive]}>
            <Text
              style={[
                styles.segmentText,
                segment === 'tickets' && styles.segmentTextActive,
              ]}>
              E-Tiket ({tickets.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setSegment('transactions');
            }}
            style={[
              styles.segmentBtn,
              segment === 'transactions' && styles.segmentBtnActive,
            ]}>
            <Text
              style={[
                styles.segmentText,
                segment === 'transactions' && styles.segmentTextActive,
              ]}>
              Transaksi ({transactions.length})
            </Text>
          </Pressable>
        </View>

        {segment === 'tickets' ? (
          tickets.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyStub}>
                <View style={styles.stubNotchLeft} />
                <View style={styles.stubNotchRight} />
                <View style={styles.stubIconCircle}>
                  <Ionicons name="ticket-outline" size={34} color={Colors.gold} />
                </View>
                <Text style={styles.emptyTitle}>Dompet Tiket Masih Kosong</Text>
                <Text style={styles.emptyDesc}>
                  Belum ada konser di kantongmu. Jelajahi kurasi konser 2026 dan selesaikan
                  transaksi untuk menerbitkan e-tiketmu.
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.replace('/(tabs)');
                  }}
                  style={({ pressed }) => [styles.emptyBtn, pressed && { opacity: 0.9 }]}>
                  <Text style={styles.emptyBtnText}>Cari Konser Pertamamu</Text>
                  <Ionicons name="arrow-forward" size={16} color={Colors.navy} />
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.list}>
              {tickets.map((ticket) => (
                <CollectibleTicketCard key={ticket.id} ticket={ticket} />
              ))}
            </View>
          )
        ) : transactions.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyStub}>
              <View style={styles.stubIconCircle}>
                <Ionicons name="receipt-outline" size={32} color={Colors.gold} />
              </View>
              <Text style={styles.emptyTitle}>Belum Ada Riwayat Transaksi</Text>
              <Text style={styles.emptyDesc}>
                Semua pesanan tiket, status pembayaran, dan struk digitalmu akan muncul di sini.
              </Text>
              <Pressable
                onPress={() => router.replace('/(tabs)')}
                style={({ pressed }) => [styles.emptyBtn, pressed && { opacity: 0.9 }]}>
                <Text style={styles.emptyBtnText}>Jelajahi Konser</Text>
                <Ionicons name="arrow-forward" size={16} color={Colors.navy} />
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.txList}>
            {transactions.map((tx) => {
              const badge = statusMeta(tx.status);
              return (
                <Pressable
                  key={tx.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/transaction/${tx.id}`);
                  }}
                  style={({ pressed }) => [styles.txCard, pressed && { opacity: 0.92 }]}>
                  <View style={styles.txTopRow}>
                    <Text style={styles.txCode}>{tx.orderCode}</Text>
                    <View style={[styles.txBadge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.txBadgeText, { color: badge.color }]}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.concertTitle}
                  </Text>
                  <Text style={styles.txMeta}>
                    {tx.tierName} ({tx.quantity}×) • {tx.paymentLabel}
                  </Text>

                  <View style={styles.txBottom}>
                    <Text style={styles.txDate}>{formatDateTimeShort(tx.createdAt)}</Text>
                    <View style={styles.txPriceRow}>
                      <Text style={styles.txPrice}>{formatRupiah(tx.total)}</Text>
                      <Ionicons name="chevron-forward" size={15} color={Colors.navy} />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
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
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    marginBottom: 18,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Colors.navy,
  },
  segmentText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12.5,
    color: Colors.textMuted,
  },
  segmentTextActive: {
    fontFamily: FontFamily.sansBold,
    color: Colors.gold,
  },
  list: {
    gap: 4,
  },
  txList: {
    gap: 12,
  },
  txCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    gap: 5,
  },
  txTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  txCode: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.gold,
    letterSpacing: 0.6,
  },
  txBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  txBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  txTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 16.5,
    color: Colors.navy,
  },
  txMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
  },
  txBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  txDate: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textSubtle,
  },
  txPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  txPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  emptyStub: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 26,
    paddingVertical: 36,
    alignItems: 'center',
    position: 'relative',
  },
  stubNotchLeft: {
    position: 'absolute',
    left: -1,
    top: '50%',
    marginTop: -12,
    width: 12,
    height: 24,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: Colors.border,
  },
  stubNotchRight: {
    position: 'absolute',
    right: -1,
    top: '50%',
    marginTop: -12,
    width: 12,
    height: 24,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: Colors.border,
  },
  stubIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: Colors.gold,
  },
  emptyTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 21,
    color: Colors.navy,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyDesc: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 22,
  },
  emptyBtn: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
});
