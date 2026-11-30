import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import { CONCERTS, PROMOS } from '@/data/concerts';
import { formatDateShort, formatRupiah } from '@/utils/format';

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const {
    user,
    tickets,
    wishlist,
    activePromos,
    isPromoActive,
    togglePromo,
    toggleWishlist,
    resetDemoData,
  } = useSonata();

  const wishlistedConcerts = CONCERTS.filter((c) => wishlist.includes(c.id));
  const totalTicketQty = tickets.reduce((sum, t) => sum + t.quantity, 0);

  const handleReset = () => {
    Alert.alert(
      'Reset Data Uji Coba?',
      'Semua tiket yang dibeli, wishlist, dan promo aktif akan dikembalikan ke kondisi awal.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetDemoData();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: 120,
          paddingHorizontal: 20,
        }}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarWrap}>
              <Image
                source={require('../../../assets/images/sonata-logo.png')}
                style={styles.avatarLogo}
                resizeMode="cover"
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.memberBadge}>
                <Text style={styles.memberBadgeText}>{user.tier.toUpperCase()}</Text>
              </View>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{totalTicketQty}</Text>
              <Text style={styles.statLabel}>Tiket Aktif</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{wishlistedConcerts.length}</Text>
              <Text style={styles.statLabel}>Wishlist</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{activePromos.length}</Text>
              <Text style={styles.statLabel}>Promo Aktif</Text>
            </View>
          </View>
        </View>

        {/* Wishlist Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Konser Wishlist</Text>
          <Text style={styles.sectionCaption}>{wishlistedConcerts.length} tersimpan</Text>
        </View>

        {wishlistedConcerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="heart-outline" size={22} color={Colors.textSubtle} />
            <Text style={styles.emptyText}>
              Belum ada konser di wishlist. Ketuk ikon hati pada konser favoritmu!
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {wishlistedConcerts.map((concert) => (
              <Pressable
                key={concert.id}
                onPress={() => router.push(`/concert/${concert.id}`)}
                style={styles.wishItem}>
                <Image source={concert.image} style={styles.wishThumb} resizeMode="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.wishTitle} numberOfLines={1}>
                    {concert.title}
                  </Text>
                  <Text style={styles.wishMeta}>
                    {formatDateShort(concert.date)} • {concert.city}
                  </Text>
                  <Text style={styles.wishPrice}>Mulai {formatRupiah(concert.basePrice)}</Text>
                </View>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    Haptics.selectionAsync().catch(() => {});
                    toggleWishlist(concert.id);
                  }}
                  hitSlop={8}>
                  <Ionicons name="heart" size={20} color={Colors.danger} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}

        {/* Promos Section */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Promo Pembeli</Text>
          <Text style={styles.sectionCaption}>Terpasang di checkout</Text>
        </View>

        <View style={styles.listGap}>
          {PROMOS.map((promo) => {
            const active = isPromoActive(promo.id);
            return (
              <View key={promo.id} style={styles.promoItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.promoTitle}>
                    {promo.title} — {promo.benefit}
                  </Text>
                  <Text style={styles.promoSub}>{promo.description}</Text>
                </View>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    togglePromo(promo.id);
                  }}
                  style={[styles.promoToggle, active && styles.promoToggleActive]}>
                  <Text style={[styles.promoToggleText, active && { color: Colors.navy }]}>
                    {active ? 'Aktif ✓' : 'Aktifkan'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        {/* Reset Demo State */}
        <Pressable onPress={handleReset} style={styles.resetBtn}>
          <Ionicons name="refresh-outline" size={16} color={Colors.textMuted} />
          <Text style={styles.resetText}>Reset Data Uji Coba (0 Tiket & Kuota 100%)</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  profileCard: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.lg,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.gold,
    gap: 18,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: Colors.navyDeep,
    borderWidth: 1.5,
    borderColor: Colors.gold,
  },
  avatarLogo: {
    width: 60,
    height: 60,
    transform: [{ scale: 1.85 }, { translateY: 3 }],
  },
  memberBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(200, 169, 126, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
  },
  memberBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1,
    color: Colors.gold,
  },
  userName: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.white,
  },
  userEmail: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.goldLight,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.gold,
  },
  statLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.cream,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(200, 169, 126, 0.25)',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.navy,
  },
  sectionCaption: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.textSubtle,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    flex: 1,
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  listGap: {
    gap: 10,
  },
  wishItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wishThumb: {
    width: 58,
    height: 58,
    borderRadius: 10,
  },
  wishTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 15,
    color: Colors.navy,
  },
  wishMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  wishPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
    marginTop: 3,
  },
  promoItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promoTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  promoSub: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  promoToggle: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  promoToggleActive: {
    backgroundColor: Colors.gold,
  },
  promoToggleText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.white,
  },
  resetBtn: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  resetText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
});
