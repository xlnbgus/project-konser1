import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Animated,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppImage } from '@/components/AppImage';
import { MiniStageLayout } from '@/components/MiniStageLayout';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import { ARTISTS, TicketTierKey } from '@/data/concerts';
import { formatDateFull, formatRupiah } from '@/utils/format';

const HEADER_HEIGHT = 310;

export default function ConcertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const {
    concerts,
    calculatePricing,
    getRemainingQuota,
    isPromoActive,
    isWishlisted,
    toggleWishlist,
  } = useSonata();

  const concert = useMemo(
    () => concerts.find((c) => c.id === id) ?? concerts[0],
    [concerts, id]
  );

  const [selectedTierKey, setSelectedTierKey] = useState<TicketTierKey>('festival');
  const [scrollY] = useState(() => new Animated.Value(0));

  const selectedTier = useMemo(
    () => concert.tiers.find((t) => t.key === selectedTierKey) ?? concert.tiers[0],
    [concert.tiers, selectedTierKey]
  );

  const remainingQuota = getRemainingQuota(concert.id);
  const quotaPct = Math.max(0, Math.min(100, Math.round((remainingQuota / concert.initialQuota) * 100)));
  const isLowQuota = remainingQuota > 0 && remainingQuota <= 20;
  const liked = isWishlisted(concert.id);
  const hasEarlyBird = isPromoActive('early-bird');
  const previewPricing = calculatePricing(selectedTier.price, 1);

  const imageTranslateY = scrollY.interpolate({
    inputRange: [-100, 0, HEADER_HEIGHT],
    outputRange: [-40, 0, HEADER_HEIGHT * 0.45],
    extrapolate: 'clamp',
  });

  const imageScale = scrollY.interpolate({
    inputRange: [-120, 0],
    outputRange: [1.35, 1],
    extrapolate: 'clamp',
  });

  const stickyHeaderOpacity = scrollY.interpolate({
    inputRange: [170, 240],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const handleShare = async () => {
    Haptics.selectionAsync().catch(() => {});
    try {
      await Share.share({
        message: `${concert.title} • ${formatDateFull(concert.date)} di ${concert.venue}, ${concert.city}. Pesan tiket resminya di sonata!`,
      });
    } catch {
      // ignore cancel
    }
  };

  const handleOpenMaps = () => {
    Haptics.selectionAsync().catch(() => {});
    const query = encodeURIComponent(
      `${concert.fullAddress || `${concert.venue}, ${concert.city}`}, Indonesia`
    );
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(() => {});
  };

  const handleProceedCheckout = () => {
    if (remainingQuota <= 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push({
      pathname: '/checkout',
      params: { concertId: concert.id, tier: selectedTierKey },
    });
  };

  return (
    <View style={styles.screen}>
      {/* Smooth Fade-in Top Header Background */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stickyTopBg,
          {
            paddingTop: insets.top + 8,
            opacity: stickyHeaderOpacity,
          },
        ]}>
        <Text style={styles.stickyTopTitle} numberOfLines={1}>
          {concert.shortTitle}
        </Text>
      </Animated.View>

      {/* Fixed Floating Top Bar */}
      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.topIconBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.white} />
        </Pressable>

        <View style={styles.topRight}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              toggleWishlist(concert.id);
            }}
            style={styles.topIconBtn}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={20}
              color={liked ? Colors.gold : Colors.white}
            />
          </Pressable>
          <Pressable onPress={handleShare} style={styles.topIconBtn}>
            <Ionicons name="share-outline" size={20} color={Colors.white} />
          </Pressable>
        </View>
      </View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: Platform.OS !== 'web' }
        )}
        contentContainerStyle={{ paddingBottom: 136 }}>
        {/* Parallax Header Poster */}
        <View style={styles.posterContainer}>
          <Animated.View
            style={[
              styles.posterImage,
              {
                transform: [{ translateY: imageTranslateY }, { scale: imageScale }],
              },
            ]}>
            <AppImage
              source={concert.image}
              webUri={concert.webImage}
              fallbackLabel={concert.shortTitle}
              style={styles.posterImageFill}
              resizeMode="cover"
            />
          </Animated.View>
          <LinearGradient
            colors={['rgba(17,25,46,0.38)', 'rgba(17,25,46,0.12)', 'rgba(245,242,235,1)']}
            locations={[0, 0.55, 1]}
            style={styles.posterGradient}
          />
        </View>

        {/* Concert Header Info */}
        <View style={styles.body}>
          <View style={styles.badgeRow}>
            <View style={styles.genreBadge}>
              <Text style={styles.genreBadgeText}>{concert.genre.toUpperCase()}</Text>
            </View>
            <View
              style={[
                styles.quotaBadge,
                remainingQuota <= 0 && styles.quotaBadgeEmpty,
                isLowQuota && styles.quotaBadgeLow,
              ]}>
              <View
                style={[
                  styles.quotaDot,
                  remainingQuota <= 0 && { backgroundColor: Colors.danger },
                  isLowQuota && { backgroundColor: Colors.warning },
                ]}
              />
              <Text
                style={[
                  styles.quotaText,
                  remainingQuota <= 0 && { color: Colors.danger },
                  isLowQuota && { color: Colors.warning },
                ]}>
                {remainingQuota <= 0
                  ? 'Tiket Habis'
                  : `${remainingQuota} / ${concert.initialQuota} Kuota (${quotaPct}%)`}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{concert.title}</Text>
          <Text style={styles.subtitle}>{concert.subtitle}</Text>

          {/* Info Card */}
          <View style={styles.metaCard}>
            <View style={styles.metaRow}>
              <View style={styles.metaIcon}>
                <Ionicons name="calendar-outline" size={17} color={Colors.navy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Tanggal, Jam & Open Gate</Text>
                <Text style={styles.metaValue}>
                  {formatDateFull(concert.date)} • {concert.time} (Gate {concert.openGate})
                </Text>
              </View>
            </View>

            <View style={styles.metaDivider} />

            <Pressable onPress={handleOpenMaps} style={styles.metaRow}>
              <View style={styles.metaIcon}>
                <Ionicons name="location-outline" size={17} color={Colors.navy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Alamat Lengkap Venue (Ketuk untuk Peta)</Text>
                <Text style={styles.metaValue}>
                  {concert.venueName || concert.venue}
                </Text>
                <Text style={[styles.metaLabel, { marginTop: 2, color: Colors.textMuted }]}>
                  {concert.addressDetail ? `${concert.addressDetail}, ` : ''}
                  {[concert.city, concert.province].filter(Boolean).join(', ')}
                  {concert.postalCode ? ` • Kode Pos ${concert.postalCode}` : ''}
                </Text>
              </View>
              <View style={styles.mapsPill}>
                <Text style={styles.mapsPillText}>Maps</Text>
                <Ionicons name="open-outline" size={12} color={Colors.navy} />
              </View>
            </Pressable>

            <View style={styles.metaDivider} />

            <View style={styles.metaRow}>
              <View style={styles.metaIcon}>
                <Ionicons name="sparkles-outline" size={17} color={Colors.navy} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Promotor Resmi</Text>
                <Text style={styles.metaValue}>{concert.organizer}</Text>
              </View>
            </View>
          </View>

          {/* Lineup Artis */}
          {concert.artists.length > 0 && (
            <View style={{ marginBottom: 20 }}>
              <Text style={styles.sectionHeading}>Lineup Penampil</Text>
              <View style={styles.artistChipRow}>
                {concert.artists.map((artistName) => {
                  const matchedArtist = ARTISTS.find(
                    (a) =>
                      artistName.toLowerCase().includes(a.name.toLowerCase()) ||
                      a.name.toLowerCase().includes(artistName.toLowerCase())
                  );
                  return (
                    <View key={artistName} style={styles.artistChip}>
                      {matchedArtist ? (
                        <AppImage
                          source={matchedArtist.image}
                          webUri={matchedArtist.webImage}
                          fallbackLabel={matchedArtist.name}
                          style={styles.artistChipAvatar}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.artistChipIcon}>
                          <Ionicons name="mic-outline" size={13} color={Colors.gold} />
                        </View>
                      )}
                      <Text style={styles.artistChipName}>{artistName}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Description */}
          <Text style={styles.sectionHeading}>Tentang Konser</Text>
          <Text style={styles.description}>{concert.description}</Text>

          {/* Mini Stage Layout */}
          <View style={{ marginTop: 22 }}>
            <MiniStageLayout
              tiers={concert.tiers}
              selectedTier={selectedTierKey}
              onSelectTier={setSelectedTierKey}
            />
          </View>

          {/* Ticket Tiers */}
          <Text style={[styles.sectionHeading, { marginTop: 22 }]}>Pilih Kategori Tiket</Text>
          <View style={styles.tierList}>
            {concert.tiers.map((tier) => {
              const active = tier.key === selectedTierKey;
              const isVip = tier.key === 'vip';
              return (
                <Pressable
                  key={tier.key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSelectedTierKey(tier.key);
                  }}
                  style={[
                    styles.tierCard,
                    active && (isVip ? styles.tierCardVipActive : styles.tierCardActive),
                  ]}>
                  <View style={styles.tierTop}>
                    <View style={styles.tierNameRow}>
                      <Text
                        style={[
                          styles.tierName,
                          active && { color: Colors.white },
                        ]}>
                        {tier.name}
                      </Text>
                      {isVip && (
                        <View style={styles.vipTag}>
                          <Text style={styles.vipTagText}>EKSKLUSIF</Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.tierPrice,
                        active && { color: Colors.gold },
                      ]}>
                      {formatRupiah(tier.price)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.tierZone,
                      active && { color: Colors.goldLight },
                    ]}>
                    {tier.gate} • {tier.zone}
                  </Text>
                  <Text
                    style={[
                      styles.tierPerks,
                      active && { color: 'rgba(245,242,235,0.82)' },
                    ]}>
                    {tier.perks}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Guarantee Card */}
          <View style={styles.guaranteeCard}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.navy} />
            <View style={{ flex: 1 }}>
              <Text style={styles.guaranteeTitle}>Jaminan E-Tiket Resmi sonata</Text>
              <Text style={styles.guaranteeDesc}>
                E-Tiket resmi dikirim otomatis ke email pemesan dan langsung tersimpan di tab Tiket Saya.
              </Text>
            </View>
          </View>
        </View>
      </Animated.ScrollView>

      {/* Sticky Bottom Checkout Bar */}
      <View
        style={[
          styles.stickyBar,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.stickyLabel}>
            {selectedTier.name} {hasEarlyBird ? '• Early Bird -30%' : ''}
          </Text>
          <View style={styles.stickyPriceRow}>
            <Text style={styles.stickyPrice}>
              {formatRupiah(
                hasEarlyBird
                  ? selectedTier.price - previewPricing.earlyBirdDiscount
                  : selectedTier.price
              )}
            </Text>
            {hasEarlyBird && (
              <Text style={styles.stickyStrike}>{formatRupiah(selectedTier.price)}</Text>
            )}
          </View>
        </View>

        <Pressable
          onPress={handleProceedCheckout}
          disabled={remainingQuota <= 0}
          style={({ pressed }) => [
            styles.orderBtn,
            pressed && { opacity: 0.9 },
            remainingQuota <= 0 && { opacity: 0.5 },
          ]}>
          <Text style={styles.orderBtnText}>
            {remainingQuota <= 0 ? 'Habis' : 'Lanjut Transaksi'}
          </Text>
          <Ionicons name="arrow-forward" size={17} color={Colors.navy} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  stickyTopBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 98,
    backgroundColor: Colors.navy,
    zIndex: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 112,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(200, 169, 126, 0.28)',
  },
  stickyTopTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 16,
    color: Colors.cream,
    marginTop: 6,
  },
  topBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topRight: {
    flexDirection: 'row',
    gap: 10,
  },
  topIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(26, 37, 66, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(200, 169, 126, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterContainer: {
    height: HEADER_HEIGHT,
    overflow: 'hidden',
    backgroundColor: Colors.navy,
  },
  posterImage: {
    width: '100%',
    height: HEADER_HEIGHT + 40,
  },
  posterImageFill: {
    width: '100%',
    height: HEADER_HEIGHT + 40,
  },
  posterGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  body: {
    paddingHorizontal: 20,
    marginTop: -24,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  genreBadge: {
    backgroundColor: Colors.navy,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  genreBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.gold,
  },
  quotaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  quotaBadgeLow: {
    backgroundColor: Colors.warningBg,
  },
  quotaBadgeEmpty: {
    backgroundColor: Colors.dangerBg,
  },
  quotaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  quotaText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.success,
  },
  title: {
    fontFamily: FontFamily.serifBold,
    fontSize: 27,
    color: Colors.navy,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  metaCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textSubtle,
  },
  metaValue: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.navy,
    marginTop: 1,
  },
  mapsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  mapsPillText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.navy,
  },
  metaDivider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  artistChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  artistChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 12,
  },
  artistChipAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  artistChipIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistChipName: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  sectionHeading: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.navy,
    marginBottom: 8,
  },
  description: {
    fontFamily: FontFamily.sans,
    fontSize: 14,
    lineHeight: 22,
    color: Colors.textMuted,
  },
  tierList: {
    gap: 10,
  },
  tierCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: 15,
    gap: 4,
  },
  tierCardActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  tierCardVipActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.gold,
  },
  tierTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tierNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tierName: {
    fontFamily: FontFamily.serifBold,
    fontSize: 18,
    color: Colors.navy,
  },
  vipTag: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  vipTagText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: Colors.navy,
  },
  tierPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Colors.navy,
  },
  tierZone: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.gold,
  },
  tierPerks: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textMuted,
    marginTop: 2,
  },
  guaranteeCard: {
    marginTop: 18,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guaranteeTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Colors.navy,
  },
  guaranteeDesc: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
    marginTop: 2,
  },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowColor: '#0D1326',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
  },
  stickyLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.textMuted,
  },
  stickyPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  stickyPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
    color: Colors.navy,
  },
  stickyStrike: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textSubtle,
    textDecorationLine: 'line-through',
  },
  orderBtn: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
});
