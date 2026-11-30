import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectibleTicketCard } from '@/components/CollectibleTicketCard';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';

export default function TiketSayaScreen() {
  const insets = useSafeAreaInsets();
  const { tickets } = useSonata();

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
          <Text style={styles.kicker}>DOMPET E-TIKET</Text>
          <Text style={styles.title}>Tiket Saya</Text>
          <Text style={styles.subtitle}>
            {tickets.length > 0
              ? `${tickets.length} pas konser tersimpan. Ketuk kartu untuk melihat info gate.`
              : 'Koleksi e-tiket konsermu akan tersimpan rapi di sini.'}
          </Text>
        </View>

        {tickets.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyStub}>
              <View style={styles.stubNotchLeft} />
              <View style={styles.stubNotchRight} />
              <View style={styles.stubIconCircle}>
                <Ionicons name="ticket-outline" size={34} color={Colors.gold} />
              </View>
              <Text style={styles.emptyTitle}>Dompet Tiket Masih Kosong</Text>
              <Text style={styles.emptyDesc}>
                Belum ada konser di kantongmu. Jelajahi kurasi konser 2026 dan amankan kursi
                terbaikmu sekarang.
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
    marginBottom: 20,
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
  list: {
    gap: 4,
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
